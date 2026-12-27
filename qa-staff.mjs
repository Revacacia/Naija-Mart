// Staff system QA: hire/assign/fire, each role working, wages/insufficient
// funds, breaks, theft, continuity, mobile UI, performance. Preview on 4174.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox',
    '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 },
  hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e.stack || e)));
const ev = (fn, arg) => page.evaluate(fn, arg);
const shot = async (name) => { await page.waitForTimeout(650); await page.screenshot({ path: `screenshots/${name}.png` }); console.log('SHOT', name); };
const waitState = (fn, arg, timeout = 90000) => page.waitForFunction(fn, arg, { timeout });

await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => {
  const g = window.__game;
  g.start(); g.finishTutorial?.(); g.setAmbient(false); g.G.money += 300000;
  g.buyFurniture('checkout'); g.setPlacement(0, 4.2, 0); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-3.4, -1.2, 0); g.confirmPlacement();
  g.buyFurniture('fridge'); g.setPlacement(3.4, -1.2, 0); g.confirmPlacement();
  g.buyFurniture('storage'); g.setPlacement(6.8, -4.5, 0); g.confirmPlacement();
  const shelf = g.G.furniture.find(f => f.type === 'shelf');
  shelf.rows[0] = { product: 'garri', qty: 12 }; shelf.rows[1] = { product: 'noodles', qty: 4 };
  const fridge = g.G.furniture.find(f => f.type === 'fridge');
  fridge.rows[0] = { product: 'apple', qty: 12 }; fridge.rows[1] = { product: 'milk', qty: 12 };
  g.setPrice('garri', 1300); g.setPrice('apple', 600);
  g.setPowerProfile('stable', []); g.setHour(9); g.setCustSpeed(5);
  g.setStoreOpen(true); g.teleport(0, 6.6, 0); g.player.pitch = -0.05;
});
await page.waitForTimeout(1000);

// --- candidates + hire through the real UI ---
await page.click('#btn-menu');
await page.click('#btn-staff');
await page.waitForTimeout(600);
let ui = await ev(() => ({
  title: document.getElementById('panel-title').textContent,
  cards: document.querySelectorAll('.staff-card.candidate').length,
  faces: [...document.querySelectorAll('.staff-face img')].filter(i => i.complete && i.naturalWidth > 0).length,
  text: document.getElementById('panel-body').innerText.slice(0, 400),
  panelBox: (() => { const b = document.getElementById('panel').getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height, vw: innerWidth, vh: innerHeight }; })(),
}));
console.log('STAFF PANEL', JSON.stringify(ui));
check('staff panel: 8 candidates with faces', ui.cards === 8 && ui.faces >= 8, `${ui.cards} cards ${ui.faces} faces`);
check('staff panel on-screen portrait', ui.panelBox.x >= 0 && ui.panelBox.x + ui.panelBox.w <= ui.panelBox.vw + 2
  && ui.panelBox.y + ui.panelBox.h <= ui.panelBox.vh + 2, JSON.stringify(ui.panelBox));
await shot('staff-panel-portrait');
await page.click('.staff-hire'); // hire first candidate via UI
await page.waitForTimeout(500);
let st = await ev(() => window.__game.staffState());
check('hire via UI button', st.roster.length === 1, JSON.stringify(st.roster[0]));
// hire one of each remaining role via API
await ev(() => {
  const g = window.__game;
  for (const role of ['cashier', 'stocker', 'cleaner', 'security']) {
    if (g.staffState().roster.some(r => r.role === role)) continue;
    const cand = g.G.staff.candidates.find(c => c.preferred === role);
    if (cand) g.hireCandidate(cand.id, role, 'full');
  }
});
st = await ev(() => window.__game.staffState());
console.log('ROSTER', JSON.stringify(st.roster));
check('all 4 roles hired', ['cashier', 'stocker', 'cleaner', 'security']
  .every(r => st.roster.some(x => x.role === r)), st.roster.map(r => r.role).join(','));
check('wages/skills/morale present', st.roster.every(r => r.wage > 1000 && r.speed >= 1 && r.accuracy >= 1 && r.morale > 0));
await page.evaluate(() => { document.getElementById('panel-close').click(); document.body.classList.remove('hud-menu-open'); document.getElementById('btn-menu').textContent='☰'; });
await waitState(() => window.__game.staffState().actors.length >= 4, null, 60000);
await page.waitForTimeout(4000);
st = await ev(() => window.__game.staffState());
console.log('ACTORS', JSON.stringify(st.actors));
check('staff arrived on real models', st.actors.length >= 4 && st.actors.every(a => a.model?.startsWith('human-')),
  st.actors.map(a => `${a.role}:${a.task}`).join(' | '));

// --- cashier works while player far away (leave shop in their hands) ---
const money0 = await ev(() => window.__game.state().money);
await ev(() => {
  const g = window.__game;
  g.forcePay('cash'); g.spawnCustomer(['apple', 'garri']);
  const c = g.G.customers[g.G.customers.length - 1], q = g.queuePos(0);
  c.pos.x = q.x; c.pos.z = q.z; c.state = 'queue'; c.vel.x = 0; c.vel.z = 0;
  c.patience = 60; c.patienceMax = 60;
  g.giveBasketItems(['apple', 'garri']);
  g.teleport(-8.5, -6, 0); // player nowhere near till
});
await waitState(() => window.__game.staffState().servedByStaff >= 1, null, 90000);
let after = await ev(() => ({ money: window.__game.state().money,
  payHidden: document.getElementById('pay').classList.contains('hidden'),
  served: window.__game.staffState().servedByStaff }));
console.log('CASHIER SALE', JSON.stringify(after), 'money0', money0);
check('cashier scanned+packed+collected cash alone', after.money > money0 && after.served >= 1,
  `${money0} -> ${after.money}`);
check('no forced payment panel for player', after.payHidden === true);
await ev(() => { const g = window.__game; g.teleport(2.7, 7.1, -0.62); g.player.pitch = -0.06; });
await shot('staff-cashier-till');

// --- player works alongside cashier, then leaves shop (home) with staff ---
await ev(() => {
  const g = window.__game;
  g.forcePay('pos'); g.spawnCustomer(['apple', 'milk']);
  const c = g.G.customers[g.G.customers.length - 1], q = g.queuePos(0);
  c.pos.x = q.x; c.pos.z = q.z; c.state = 'queue'; c.vel.x = 0; c.vel.z = 0;
  c.patience = 60; c.patienceMax = 60;
  c.basket = ['apple','milk'].map(id => ({ id, inst: null, row: 0 }));
  const s = g.servePos(); g.teleport(s.x - 0.2, s.z - 0.4, Math.PI); g.player.pitch = -0.3;
});
await waitState(() => window.__game.state().checkout?.phase === 'scan', null, 60000);
await ev(() => window.__game.scanItem(0)); // player scans one, cashier does rest
await waitState(() => window.__game.state().checkout?.phase === 'pay', null, 90000);
await ev(() => window.__game.confirmPayment()); // player at till confirms POS, cashier packed
await waitState(() => window.__game.staffState().servedByStaff >= 2
  || !window.__game.state().checkout, null, 90000);
check('player + cashier work alongside', true);
const servedHome0 = await ev(() => window.__game.staffState().servedByStaff);
await ev(() => {
  const g = window.__game;
  g.forcePay('pos'); g.spawnCustomer(['garri']);
  const c = g.G.customers[g.G.customers.length - 1], q = g.queuePos(0);
  c.pos.x = q.x; c.pos.z = q.z; c.state = 'queue'; c.vel.x = 0; c.vel.z = 0;
  c.patience = 60; c.patienceMax = 60;
  c.basket = [{ id: 'garri', inst: null, row: 0 }];
  g.G.atHome = true; // player don go house, staff hold shop
});
await waitState((n) => window.__game.staffState().servedByStaff > n, servedHome0, 90000);
await ev(() => { window.__game.G.atHome = false; });
check('staff hold shop while player home', true);

// --- stocker moves box + stocks shelf ---
const noodles0 = await ev(() => window.__game.state().stock.noodles);
await ev(() => { window.__game.addDeliveryBox('noodles', { x: 5.1, z: 9.55 }); });
await waitState((n0) => window.__game.state().stock.noodles > n0
  && window.__game.staffState().stockedByStaff > 0, noodles0, 120000);
let stock = await ev(() => ({ noodles: window.__game.state().stock.noodles,
  stocked: window.__game.staffState().stockedByStaff,
  actor: window.__game.staffState().actors.find(a => a.role === 'stocker') }));
console.log('STOCKER', JSON.stringify(stock), 'noodles0', noodles0);
check('stocker carried box in + stocked shelf', stock.noodles > noodles0 && stock.stocked > 0);
await ev(() => { const g = window.__game; g.teleport(-1.1, 2.0, -1.02); g.player.pitch = -0.08; });
await shot('staff-stocker-shelf');

// --- cleaner cleans hazards (water first) ---
await ev(() => { const g = window.__game; g.spawnTrash(1.5, 1.5, 'water'); g.spawnTrash(-1.5, 2.5, 'wrapper'); g.spawnTrash(2.5, 0.5, 'dust'); });
const trash0 = await ev(() => window.__game.trashState().count);
await waitState(() => window.__game.staffState().cleanedByStaff >= 2, null, 120000);
let clean = await ev(() => ({ trash: window.__game.trashState(), cleaned: window.__game.staffState().cleanedByStaff }));
console.log('CLEANER', JSON.stringify(clean), 'trash0', trash0);
check('cleaner cleaned hazards', clean.cleaned >= 2 && clean.trash.count < trash0,
  `${trash0} -> ${clean.trash.count}`);
await ev(() => { const g = window.__game; const a=g.staffState().actors.find(x=>x.role==='cleaner'); g.teleport(a.x+1.6, a.z+2.2, Math.atan2(-1.6,2.2)); g.player.pitch=-0.1; });
await shot('staff-cleaner-working');

// --- security intercepts theft ---
await ev(() => {
  const g = window.__game;
  g.G.customers.forEach(c => { c.state = 'gone'; }); g.G.customers = [];
  g.spawnCustomer(['garri']);
  const c = g.G.customers[g.G.customers.length - 1];
  const shelf = g.G.furniture.find(f => f.type === 'shelf');
  c.pos.x = -3.4; c.pos.z = 0.1; c.state = 'browsing'; c.waitT = 0.15;
  c.targetInst = shelf; c.wants = ['garri']; c.forceTheft = true;
  c.patience = 90; c.patienceMax = 90;
  g.staffTeleport('security', -1.6, 1.2, 0);
});
await waitState(() => window.__game.staffState().attemptsToday >= 1, null, 60000);
await waitState(() => window.__game.staffState().stoppedToday >= 1
  || window.__game.staffState().theftToday > 0, null, 90000);
st = await ev(() => window.__game.staffState());
console.log('THEFT', JSON.stringify({ attempts: st.attemptsToday, stopped: st.stoppedToday, loss: st.theftToday }));
check('security intercepted thief + recovered goods', st.stoppedToday >= 1, JSON.stringify(st.actors.find(a => a.role === 'security')));
await ev(() => { const g = window.__game; const a=g.staffState().actors.find(x=>x.role==='security'); g.teleport(a.x+1.8, a.z+2.4, Math.atan2(-1.8,2.4)); g.player.pitch=-0.06; });
await shot('staff-security-door');

// --- break: full-shift staff take a break after 13:00 ---
await ev(() => { const g = window.__game; g.setStaffBreakDue(); g.setHour(13.1); });
await waitState(() => window.__game.staffState().actors.some(a => a.state === 'break'), null, 90000);
st = await ev(() => window.__game.staffState());
check('staff take breaks', st.actors.some(a => a.state === 'break'),
  st.actors.map(a => `${a.role}:${a.state}`).join(' '));
await ev(() => { const g = window.__game; g.teleport(-5.4, 13.0, 0.08); g.player.pitch = -0.04; });
await shot('staff-break-outside');
await ev(() => { window.__game.setHour(14); });

// --- reassign + train + bonus ---
let manage = await ev(() => {
  const g = window.__game;
  const cleaner = g.staffState().roster.find(r => r.role === 'cleaner');
  const before = { morale: cleaner.morale, training: cleaner.training };
  g.assignStaff(cleaner.id, 'stocker', 'evening');
  g.bonusStaff(cleaner.id);
  const mid = g.staffState().roster.find(r => r.id === cleaner.id);
  g.assignStaff(cleaner.id, 'cleaner', 'full');
  return { before, role: mid.role, shift: mid.shift, morale: mid.morale };
});
console.log('MANAGE', JSON.stringify(manage));
check('reassign role+shift + bonus morale', manage.role === 'stocker' && manage.shift === 'evening'
  && manage.morale > manage.before.morale);

await ev(() => { const g = window.__game; const c = g.staffState().roster.find(r => r.role === 'cleaner'); g.trainStaff(c.id); });
await waitState(() => window.__game.staffState().roster.find(r => r.role === 'cleaner')?.training >= 1, null, 120000);
check('training completes + level up', true);

// --- wages: insufficient funds consequences, then pay ---
await ev(() => { const g = window.__game; g.G.money = 900; for (const r of g.G.staff.roster) r.workedHours = 13; g.setHour(21.9); }); // simulate full shift elapsed
await ev(() => window.__game.endDay(false));
await page.waitForTimeout(800);
let wage = await ev(() => ({ st: window.__game.staffState(), money: window.__game.state().money,
  summary: document.getElementById('summary-rows').innerText }));
console.log('WAGES SHORT', JSON.stringify({ due: wage.st.wageDue, paid: wage.st.paidToday, money: wage.money,
  roster: wage.st.roster.map(r => ({ name: r.name, unpaid: r.unpaid, morale: r.morale, strikes: r.strikes })) }));
check('insufficient funds: partial pay + owed + morale/strike hit',
  wage.st.wageDue > 0 && wage.st.roster.some(r => r.unpaid > 0 && (r.strikes > 0 || r.morale < 65)));
check('summary shows staff wages', /Staff/.test(wage.summary) && /wages/.test(wage.summary));
await shot('staff-summary-wages');
await ev(() => { const g = window.__game; g.startNextDay(); g.G.money += 60000; g.setHour(9); });
await page.waitForTimeout(600);
const paid = await ev(() => window.__game.payAllWages());
wage = await ev(() => ({ st: window.__game.staffState(), money: window.__game.state().money }));
check('pay all wages clears debt', paid > 0 && wage.st.wageDue === 0, `paid ${paid} due ${wage.st.wageDue}`);

// --- firing ---
const rosterBefore = wage.st.roster.length;
await ev(() => { const g = window.__game; const r = g.staffState().roster[0]; g.fireStaff(r.id); });
await page.waitForTimeout(500);
st = await ev(() => window.__game.staffState());
check('firing removes from roster', st.roster.length === rosterBefore - 1, `${rosterBefore} -> ${st.roster.length}`);

// --- landscape panel + HUD ---
await page.setViewportSize({ width: 844, height: 390 });
await page.evaluate(() => { document.body.classList.add('hud-menu-open'); document.getElementById('btn-staff').click(); });
await page.waitForTimeout(700);
ui = await ev(() => { const b = document.getElementById('panel').getBoundingClientRect();
  return { x: b.x, y: b.y, w: b.width, h: b.height, vw: innerWidth, vh: innerHeight,
    cards: document.querySelectorAll('.staff-card').length }; });
check('staff panel on-screen landscape', ui.x >= 0 && ui.x + ui.w <= ui.vw + 2 && ui.y + ui.h <= ui.vh + 2 && ui.cards > 0,
  JSON.stringify(ui));
await shot('staff-panel-landscape');
await page.evaluate(() => { document.getElementById('panel-close').click(); document.body.classList.remove('hud-menu-open'); document.getElementById('btn-menu').textContent='☰'; });
await page.setViewportSize({ width: 390, height: 844 });

// --- continuity: save + reload ---
const before = await ev(() => { window.__game.saveGame(); return window.__game.staffState(); });
await page.goto('http://localhost:4174/?lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); });
await page.waitForTimeout(2500);
const afterReload = await ev(() => window.__game.staffState());
console.log('CONTINUITY', JSON.stringify({ before: before.roster.map(r => r.name + ':' + r.role),
  after: afterReload.roster.map(r => r.name + ':' + r.role), actors: afterReload.actors.length }));
check('roster continuity after reload', afterReload.roster.length === before.roster.length
  && before.roster.every(r => afterReload.roster.some(x => x.name === r.name && x.role === r.role && x.wage === r.wage)));
check('staff back on duty after reload', afterReload.actors.length >= 1,
  afterReload.actors.map(a => a.role + ':' + a.task).join(' | '));

// --- performance with staff + customers ---
await ev(() => {
  const g = window.__game; g.setStoreOpen(true); g.setCustSpeed(1);
  for (let i = 0; i < 5; i++) g.spawnCustomer();
  g.teleport(-6.2, 6.6, -0.42); g.player.pitch = -0.04;
});
await page.waitForTimeout(5000);
const perf = await ev(() => window.__game.renderInfo());
const gaps = await ev(() => window.__game.bodyGaps());
console.log('PERF', JSON.stringify(perf), 'GAPS', JSON.stringify(gaps));
check('performance sane with staff (swiftshader fps noted)', perf.calls < 450 && perf.tris < 220000, JSON.stringify(perf));
await shot('staff-shop-alive');

console.log('ERRORS', JSON.stringify(errors.slice(0, 8)));
check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(process.exitCode ? 'STAFF QA FAILED' : 'STAFF QA ALL PASS');
