// Category licences + staff models/uniforms/fire-on-strike QA.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox',
    '--autoplay-policy=no-user-gesture-required'] });
let pass = 0, fail = 0;
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); ok ? pass++ : fail++; if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await ctx.newPage(); const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e.stack || e)));
const ev = (fn, arg) => page.evaluate(fn, arg);
const shot = async (name) => { await page.waitForTimeout(650); await page.screenshot({ path: `screenshots/${name}.png` }); console.log('SHOT', name); };

await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => {
  const g = window.__game;
  g.start(); g.finishTutorial?.(); g.setAmbient(false); g.G.money += 300000;
  g.buyFurniture('checkout'); g.setPlacement(0, 4.2, 0); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-3.4, -1.2, 0); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(3.4, -1.2, 0); g.confirmPlacement();
  g.setPowerProfile('stable', []); g.setHour(10); g.setCustSpeed(6);
  g.G.shopLock = 'unlocked'; g.setStoreOpen(true); g.teleport(0, 6.6, 0); g.player.pitch = -0.05;
});
await page.waitForTimeout(1000);

// Locked before licence: order + shelving + sellable all blocked.
let r = await ev(() => {
  const g = window.__game;
  return { state: g.licenceState(), order: g.orderStock('backpack'),
    canStock: g.canStock('shelf', 'backpack'), sellable: g.productSellable({ lic: 'bags' }),
    pending: g.G.pendingOrders.length };
});
console.log('LOCKED', JSON.stringify(r.state.cats.bags), r.order, r.canStock, r.sellable);
check('bags locked before licence', r.state.cats.bags.status === 'locked' && r.order === false
  && r.canStock === false && r.sellable === false && r.pending === 0);

// Buy bags + toys licences through API (panel buttons call same fn).
r = await ev(() => {
  const g = window.__game; const m0 = g.G.money;
  const a = g.buyLicence('bags'), b = g.buyLicence('toys');
  return { a, b, spent: m0 - g.G.money, state: g.licenceState(),
    canStock: g.canStock('shelf', 'backpack') };
});
console.log('BOUGHT', JSON.stringify(r.state.cats.bags), JSON.stringify(r.state.cats.toys), 'spent', r.spent);
check('buy bags+toys licences, expiry + inspection scheduled',
  r.a && r.b && r.spent === 30000 /* 34k licences - 4k milestone rewards */ && r.state.cats.bags.status === 'active'
  && r.state.cats.bags.expiresDay === 7 && r.state.nextInspectionDay > 1 && r.canStock);

// Order backpack + teddy, fast-forward delivery, stock shelves.
r = await ev(() => {
  const g = window.__game;
  const a = g.orderStock('backpack'), b = g.orderStock('teddy');
  g.fastForwardDelivery();
  return { a, b, pending: g.G.pendingOrders.length };
});
check('order unlocked products', r.a && r.b && r.pending >= 2, JSON.stringify(r));
await page.waitForFunction(() => window.__game.G.boxes.some(b => b.productId === 'backpack')
  && window.__game.G.boxes.some(b => b.productId === 'teddy'), null, { timeout: 120000 }).catch(() => {});
r = await ev(() => {
  const g = window.__game;
  const boxes = g.G.boxes.map(b => ({ id: b.productId, qty: b.qty }));
  const addedA = g.stockProduct('shelf', 'backpack', 4);
  const addedB = g.stockProduct('shelf', 'teddy', 6);
  return { boxes, addedA, addedB, stock: g.state().stock };
});
console.log('STOCKED', JSON.stringify(r));
check('delivery boxes arrived + shelved', r.addedA === 4 && r.addedB === 6
  && r.stock.backpack === 4 && r.stock.teddy === 6);

// Real models stream in lazily; hangtag/packaging mesh present.
await page.waitForFunction(() => window.__game.productMeshInfo('backpack').real
  && window.__game.productMeshInfo('teddy').real, null, { timeout: 120000 }).catch(() => {});
r = await ev(() => ({ backpack: window.__game.productMeshInfo('backpack'),
  teddy: window.__game.productMeshInfo('teddy'), blocks: window.__game.productMeshInfo('blocks'),
  earbuds: window.__game.productMeshInfo('earbuds') }));
console.log('PRODUCT MESHES', JSON.stringify(r));
check('real bag/toy models + packaged blocks', r.backpack.real && r.teddy.real
  && r.backpack.meshes >= 3 && r.blocks.meshes >= 6, JSON.stringify(r));
await ev(() => { const g = window.__game; g.teleport(-3.4, 1.6, 0); g.player.pitch = -0.08; });
await shot('licence-bags-toys-shelf-portrait');

// Customer wants + buys a backpack through checkout (staff-free: give
// basket at queue, player confirms POS).
await ev(() => {
  const g = window.__game; g.forcePay('pos');
  g.spawnCustomer(['backpack']);
  const c = g.G.customers[g.G.customers.length - 1], q = g.queuePos(0);
  c.pos.x = q.x; c.pos.z = q.z; c.state = 'queue'; c.vel.x = 0; c.vel.z = 0;
  c.patience = 90; c.patienceMax = 90;
  g.giveBasketItems(['backpack']);
  const s = g.servePos(); g.teleport(s.x, s.z, Math.PI); g.player.pitch = -0.25;
});
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'scan', null, { timeout: 90000 }).catch(() => {});
await ev(() => { const g = window.__game; for (let i = 0; i < 3; i++) g.scanItem(i); });
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'pay', null, { timeout: 90000 }).catch(() => {});
const moneyBeforeSale = await ev(() => window.__game.G.money);
await ev(() => window.__game.confirmPayment());
await page.waitForTimeout(2500);
r = await ev(() => ({ money: window.__game.G.money, checkout: window.__game.state().checkout,
  served: window.__game.state().servedToday }));
console.log('SALE', JSON.stringify(r), 'before', moneyBeforeSale);
check('customer bought licensed backpack', r.money > moneyBeforeSale, `${moneyBeforeSale} -> ${r.money}`);

// Grace: expiry passed by 1 day -> sell old stock, no order/shelving.
r = await ev(() => {
  const g = window.__game;
  g.G.licences.cats.bags.expiresDay = g.G.day - 1;
  return { status: g.licenceStatus('bags'), order: g.orderStock('tote'),
    canStock: g.canStock('shelf', 'tote'), sellable: g.productSellable({ lic: 'bags' }) };
});
check('grace period rules', r.status === 'grace' && r.order === false && !r.canStock && r.sellable, JSON.stringify(r));

// Expired + displayed stock: inspection warning, then fine/suspension.
r = await ev(() => {
  const g = window.__game;
  g.G.licences.cats.bags.expiresDay = g.G.day - 5;
  const first = g.runLicenceInspection(true);
  const second = g.runLicenceInspection(true);
  return { status: g.licenceStatus('bags'), first, second, state: g.licenceState() };
});
console.log('INSPECTION', JSON.stringify(r));
check('inspection warning then fine+suspension', r.first.problems.length >= 1
  && r.state.finesOwed > 0 && ['suspended', 'expired'].includes(r.status));
// Renew + pay fine clears back to active (no softlock).
r = await ev(() => {
  const g = window.__game;
  const paid = g.payLicenceFines(); const renewed = g.buyLicence('bags');
  return { paid, renewed, status: g.licenceStatus('bags'), fines: g.licenceState().finesOwed };
});
check('renew + pay fine restores licence', r.renewed && r.status === 'active' && r.fines === 0, JSON.stringify(r));

// Staff: hire all roles, distinct staff models + role uniforms.
await ev(() => {
  const g = window.__game;
  for (const role of ['cashier', 'stocker', 'cleaner', 'security']) {
    const cand = g.G.staff.candidates.find(c => c.preferred === role);
    if (cand) g.hireCandidate(cand.id, role, 'full');
  }
  for (const rec of g.G.staff.roster) { rec.absentDay = 0; rec.absenceCheckedDay = g.G.day; }
});
await page.waitForFunction(() => window.__game.staffUniformInfo().length >= 4, null, { timeout: 120000 }).catch(() => {});
await page.waitForTimeout(2500);
r = await ev(() => window.__game.staffUniformInfo());
console.log('STAFF UNIFORMS', JSON.stringify(r));
check('staff use staff-only real models', r.length >= 4
  && r.every(a => a.model.startsWith('human-staff-')), JSON.stringify(r.map(a => a.model)));
check('role uniforms detailed (apron/vest/cap/badge parts)',
  r.every(a => a.uniformMeshes >= 12 && a.outfit === 'staff-' + a.role),
  JSON.stringify(r.map(a => [a.role, a.uniformMeshes])));
await ev(() => { const g = window.__game; g.staffTeleport('cashier', -1.1, -2.2, Math.PI);
  g.staffTeleport('security', 1.1, -2.2, Math.PI); g.teleport(0, 1.6, 0); g.player.pitch = -0.05; });
await shot('staff-uniforms-portrait');

// Fire blocked during protest, allowed after settlement.
r = await ev(() => {
  const g = window.__game; const st = g.G.staff;
  for (const rec of st.roster) { rec.unpaid = 2000; rec.strikes = 2; }
  g.checkStaffProtest(true);
  const target = st.roster[0];
  const firedDuring = g.fireStaff(target.id);
  const stillThere = st.roster.some(x => x.id === target.id);
  return { protest: g.staffProtestState(), firedDuring, stillThere, targetId: target.id, roster: st.roster.length };
});
console.log('FIRE ON STRIKE', JSON.stringify(r));
check('cannot fire while protesting', r.protest.active && r.firedDuring === false && r.stillThere);
r = await ev((targetId) => {
  const g = window.__game;
  g.payAllWages();
  const protestAfter = g.staffProtestState();
  const firedAfter = g.fireStaff(targetId);
  return { protestAfter, firedAfter, roster: g.G.staff.roster.length };
}, r.targetId);
console.log('FIRE AFTER PAY', JSON.stringify(r));
check('fire works after wages settled', !r.protestAfter.active && r.firedAfter === true && r.roster === 3);

check('no page errors', errors.length === 0, errors.slice(0, 4).join(' | '));
console.log(`\nLICENCE+STAFF QA: ${pass} pass, ${fail} fail`);
await browser.close();
