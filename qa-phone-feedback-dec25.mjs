// Phone-feedback build QA: forgiving checkout touch, exact cash UI,
// compact HUD, louder radio, congestion, home posture/FX, landlord recovery,
// Mama T seller, continuity. Preview: npm run preview
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox',
    '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const check = (n, ok, x = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`);
  if (!ok) process.exitCode = 1;
};
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 },
  hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e.stack || e)));
const ev = (fn, arg) => page.evaluate(fn, arg);
const shot = async (name) => {
  await page.waitForTimeout(650);
  await page.screenshot({ path: `screenshots/${name}.png` });
  console.log('SHOT', name);
};
const cdp = await ctx.newCDPSession(page);
async function touchTap(x, y, holdMs = 80) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  await page.waitForTimeout(holdMs);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(420);
}
async function tapSelector(sel) {
  const box = await page.locator(sel).boundingBox();
  if (!box) throw new Error(`no box ${sel}`);
  await touchTap(box.x + box.width / 2, box.y + box.height / 2);
}
async function hudAudit(label) {
  const r = await ev(() => {
    const ids = ['hud-left', 'money-chip', 'fuel-chip', 'home-status', 'hud-actions',
      'joystick', 'btn-interact', 'btn-sprint', 'prompt', 'radio-chip',
      'checkout-alert', 'carrying', 'toasts'];
    const boxes = {}, texts = {};
    for (const id of ids) {
      const el = document.getElementById(id); if (!el) continue;
      const b = el.getBoundingClientRect(), cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || b.width === 0) continue;
      boxes[id] = { x: +b.x.toFixed(0), y: +b.y.toFixed(0), w: +b.width.toFixed(0), h: +b.height.toFixed(0) };
      texts[id] = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    }
    const overlaps = [];
    const keys = Object.keys(boxes).filter(k => k !== 'toasts');
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
      const a = boxes[keys[i]], b = boxes[keys[j]];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 4 && oy > 4) overlaps.push(`${keys[i]}~${keys[j]} ${ox}x${oy}`);
    }
    const off = Object.entries(boxes).filter(([, b]) =>
      b.x < -2 || b.y < -2 || b.x + b.w > innerWidth + 2 || b.y + b.h > innerHeight + 2).map(([k]) => k);
    const visibleActions = [...document.querySelectorAll('#hud-actions button')]
      .filter(b => getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().width)
      .map(b => b.textContent.trim());
    return { vw: innerWidth, vh: innerHeight, boxes, texts, overlaps, off, visibleActions };
  });
  console.log(`HUD ${label}`, JSON.stringify(r));
  return r;
}

await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => {
  const g = window.__game;
  g.start(); g.finishTutorial?.(); g.setAmbient(false); g.G.money += 300000;
  g.buyFurniture('checkout'); g.setPlacement(0, 4.2, 0); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-3.4, -1.2, 0); g.confirmPlacement();
  g.buyFurniture('fridge'); g.setPlacement(3.4, -1.2, 0); g.confirmPlacement();
  const shelf = g.G.furniture.find(f => f.type === 'shelf');
  shelf.rows[0] = { product: 'garri', qty: 12 }; shelf.rows[1] = { product: 'noodles', qty: 12 };
  const fridge = g.G.furniture.find(f => f.type === 'fridge');
  fridge.rows[0] = { product: 'apple', qty: 12 }; fridge.rows[1] = { product: 'milk', qty: 12 };
  g.setPrice('garri', 1300); g.setPrice('apple', 600);
  g.buyAsset('radio');
  g.setPowerProfile('stable', []); g.G.dayT = 300;
  g.setStoreOpen(true); g.teleport(0, 6.4, 0); g.player.pitch = -0.08;
});
await page.waitForTimeout(1800);
let hud = await hudAudit('portrait-compact');
check('portrait HUD compact/on-screen/no overlap', hud.off.length === 0 && hud.overlaps.length === 0,
  `${hud.off.join(',')} ${hud.overlaps.join(',')}`);
check('secondary actions collapsed behind menu', hud.visibleActions.length <= 4, hud.visibleActions.join('|'));
await shot('feedback-hud-portrait');
await tapSelector('#btn-menu');
hud = await hudAudit('portrait-menu-open');
check('menu reveals secondary actions on-screen', hud.visibleActions.length >= 7 && hud.off.length === 0,
  hud.visibleActions.join('|'));
await shot('feedback-hud-menu-portrait');
await tapSelector('#btn-menu');

// Radio loudness + touch volume control.
await ev(() => { const g = window.__game; g.teleport(6, 1.6, Math.PI / 2); });
await page.waitForFunction(() => window.__game.radioInfo().playing, null, { timeout: 30000 });
let radio = await ev(() => window.__game.radioInfo());
console.log('RADIO LEVELS', JSON.stringify(radio));
check('radio normalized/loud with ducking', radio.userVolume === 0.85 && radio.spatialGain > 0.55
  && radio.normalizationGain >= 0.95 && radio.duck <= 0.7, JSON.stringify(radio));
await tapSelector('#radio-vol');
radio = await ev(() => window.__game.radioInfo());
check('radio volume touch cycles to 100%', radio.userVolume === 1, JSON.stringify(radio));
await shot('feedback-radio-volume-portrait');

// Exact cash checkout: apple ₦600 + garri ₦1,300 = ₦1,900, received ₦2,000.
await ev(() => {
  const g = window.__game;
  g.setCustSpeed(8); g.forcePay('cash');
  g.spawnCustomer(['apple', 'garri']);
  const c = g.G.customers[g.G.customers.length - 1], q = g.queuePos(0);
  c.pos.x = q.x; c.pos.z = q.z; c.state = 'queue'; c.vel.x = 0; c.vel.z = 0;
  c.patience = 28; c.patienceMax = 28;
  g.giveBasketItems(['apple', 'garri']);
  const s = g.servePos(); g.teleport(s.x - 0.25, s.z - 1.25, Math.PI + 0.28); g.player.pitch = -0.34;
});
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'scan', null, { timeout: 60000 });
await page.waitForTimeout(700);
let co = await ev(() => ({ checkout: window.__game.state().checkout, prompt: window.__game.prompt(),
  target: window.__game.interactTargetInfo(), points: window.__game.checkoutTapPoints(),
  patience: window.__game.customerStates()[0]?.patience }));
console.log('CHECKOUT SCAN START', JSON.stringify(co));
check('next item highlighted with hand/tap prompt', co.checkout.highlightVisible
  && /Tap .*terminal/.test(co.prompt), co.prompt);
await shot('feedback-checkout-scan-portrait');
const patience0 = co.patience;
// Real touch slightly off the product: generous pad must still scan.
const itemPt = co.points.items[co.checkout.nextIndex];
await touchTap(itemPt.x + 38, itemPt.y + 28);
co = await ev(() => ({ checkout: window.__game.state().checkout, prompt: window.__game.prompt(),
  patience: window.__game.customerStates()[0]?.patience }));
console.log('AFTER PRODUCT TOUCH', JSON.stringify(co));
check('real product touch scans (forgiving pad)', co.checkout.scanned === 1, JSON.stringify(co.checkout));
// Real terminal touch scans the next/highlighted item.
const points = await ev(() => window.__game.checkoutTapPoints());
await touchTap(points.pos.x, points.pos.y);
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'pay', null, { timeout: 15000 });
co = await ev(() => ({ checkout: window.__game.state().checkout,
  patience: window.__game.customerStates()[0]?.patience,
  payText: document.getElementById('pay-card').innerText }));
console.log('EXACT CASH', JSON.stringify(co), 'patience0', patience0);
check('terminal touch scans to exact cash total', co.checkout.total === 1900 && co.checkout.received === 2000,
  JSON.stringify(co.checkout));
check('patience fair while actively scanning', co.patience > patience0 - 2, `${patience0} -> ${co.patience}`);
check('cash labels all visible', /TOTAL/.test(co.payText) && /RECEIVED/.test(co.payText)
  && /CHANGE DUE/.test(co.payText) && /CHANGE GIVEN/.test(co.payText) && /REMAINING/.test(co.payText), co.payText);
check('cash guidance exact ₦100', /Tap ₦100 note/.test(co.payText) && /notes ₦10–₦1,000 only/.test(co.payText), co.payText);
await shot('feedback-cash-1900-portrait');
await page.setViewportSize({ width: 844, height: 390 });
await page.waitForTimeout(800);
const cashGeom = await ev(() => {
  const card = document.getElementById('pay-card').getBoundingClientRect();
  const rows = document.getElementById('pay-rows').getBoundingClientRect();
  const denoms = document.getElementById('pay-denoms').getBoundingClientRect();
  const actions = document.getElementById('pay-actions').getBoundingClientRect();
  return { card: { x: card.x, y: card.y, w: card.width, h: card.height },
    rowsBottom: rows.bottom, denomsTop: denoms.top, denomsBottom: denoms.bottom,
    actionsTop: actions.top, vh: innerHeight, scrollH: document.getElementById('pay-card').scrollHeight,
    clientH: document.getElementById('pay-card').clientHeight };
});
console.log('CASH LANDSCAPE GEOMETRY', JSON.stringify(cashGeom));
check('landscape cash totals above denoms, no overlap/scroll',
  cashGeom.rowsBottom <= cashGeom.denomsTop + 2 && cashGeom.denomsBottom <= cashGeom.actionsTop + 2
  && cashGeom.card.y >= -2 && cashGeom.card.y + cashGeom.card.h <= cashGeom.vh + 2
  && cashGeom.scrollH <= cashGeom.clientH + 2, JSON.stringify(cashGeom));
await shot('feedback-cash-1900-landscape');
await tapSelector('.denom[data-value="100"]');
co = await ev(() => ({ checkout: window.__game.state().checkout,
  payText: document.getElementById('pay-card').innerText }));
check('selected change tally exact', co.checkout.giving === 100
  && /Selected: ₦100 ×1/.test(co.payText) && /Exact change/.test(co.payText), co.payText);
await shot('feedback-cash-exact-landscape');
const moneyBeforeSale = await ev(() => window.__game.state().money);
await tapSelector('#pay-ok');
await page.waitForFunction(() => !window.__game.state().checkout, null, { timeout: 15000 });
check('cash sale completes by touch', await ev((m) => window.__game.state().money === m + 1900, moneyBeforeSale));

// Landscape HUD busy scene.
await ev(() => { const g = window.__game; g.teleport(0, 6.4, 0); g.player.pitch = -0.08; });
await page.waitForTimeout(800);
hud = await hudAudit('landscape-compact');
check('landscape HUD compact/on-screen/no overlap', hud.off.length === 0 && hud.overlaps.length === 0,
  `${hud.off.join(',')} ${hud.overlaps.join(',')}`);
await shot('feedback-hud-landscape');
await page.setViewportSize({ width: 390, height: 844 });

// POS sale via hand button (focus/proximity + hand all scan).
await ev(() => {
  const g = window.__game;
  g.G.customers.forEach(c => { c.state = 'gone'; }); g.G.customers = [];
  g.forcePay('pos'); g.spawnCustomer(['noodles']);
  const c = g.G.customers[g.G.customers.length - 1], q = g.queuePos(0);
  c.pos.x = q.x; c.pos.z = q.z; c.state = 'queue'; c.vel.x = 0; c.vel.z = 0;
  g.giveBasketItems(['noodles']);
  const s = g.servePos(); g.teleport(s.x - 0.25, s.z - 1.25, Math.PI + 0.28); g.player.pitch = -0.34;
});
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'scan', null, { timeout: 60000 });
await tapSelector('#btn-interact');
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'pay', null, { timeout: 15000 });
co = await ev(() => window.__game.state().checkout);
check('hand button scans to POS', co.method === 'pos' && co.scanned === 1, JSON.stringify(co));
await tapSelector('#pay-ok');
await page.waitForFunction(() => !window.__game.state().checkout, null, { timeout: 15000 });

// Congestion: six customers converge on same shelf, then must separate/move.
await ev(() => {
  const g = window.__game;
  g.G.customers.forEach(c => { c.state = 'gone'; }); g.G.customers = [];
  g.setCustSpeed(1);
  for (let i = 0; i < 6; i++) g.spawnCustomer(['garri']);
  g.G.customers.forEach((c, i) => {
    c.pos.x = -1.6 + (i % 3) * 0.55; c.pos.z = 1.4 + Math.floor(i / 3) * 0.55;
    c.state = 'toShelf'; c.targetInst = g.G.furniture.find(f => f.type === 'shelf');
    c.path = [{ x: -3.4 + ((i % 3) - 1) * 0.58, z: 0.05 }];
    c.vel.x = 0; c.vel.z = 0; c.patience = 90; c.patienceMax = 90;
  });
  g.teleport(1.8, 3.4, -0.5); g.player.pitch = -0.18;
});
await page.waitForTimeout(1200);
await shot('feedback-congestion-start-portrait');
await page.waitForTimeout(6500);
let congestion = await ev(() => {
  const cs = window.__game.customerStates();
  let minD = Infinity;
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++)
    minD = Math.min(minD, Math.hypot(cs[i].x - cs[j].x, cs[i].z - cs[j].z));
  return { cs, minD: +minD.toFixed(2),
    moved: cs.filter(c => ['browsing', 'toQueue', 'queue'].includes(c.state) || Math.abs(c.x + 3.4) < 1.7).length };
});
console.log('CONGESTION', JSON.stringify(congestion));
check('customers separate and progress, no permanent aisle block',
  congestion.minD >= 0.5 && congestion.moved >= 4, JSON.stringify(congestion));
await shot('feedback-congestion-separated-portrait');
await ev(() => { const g = window.__game; g.G.customers.forEach(c => { c.state = 'gone'; }); g.G.customers = []; });

// Home: sit/stand, shower, cook/eat, wardrobe, sleep/wake.
await ev(() => { const g = window.__game; g.G.atHome = true; g.placeHomeSpawn(); g.G.home.energy = 55; });
await page.waitForTimeout(900);
let home = await ev(() => ({ state: window.__game.homeState(), prompt: window.__game.prompt() }));
console.log('HOME START', JSON.stringify(home));
check('clean dry bed + home stats', home.state.bedDry && home.state.bedClean && Math.round(home.state.energy) === 55);
await shot('feedback-home-portrait');
// Sofa local (2.8,-2.8) stand spot, look south to sofa.
await ev(() => { const g = window.__game; g.teleport(-25.2, -12.8, Math.PI); g.player.pitch = -0.18; });
await page.waitForTimeout(500);
home = await ev(() => ({ prompt: window.__game.prompt(), target: window.__game.interactTargetInfo() }));
console.log('SOFA PROMPT', JSON.stringify(home));
check('parlour sofa sit prompt hand-first', /Sit/.test(home.prompt) && /Tap hand/.test(home.prompt), home.prompt);
await tapSelector('#btn-interact');
await page.waitForTimeout(1100);
home = await ev(() => ({ state: window.__game.homeState(), prompt: window.__game.prompt(), player: window.__game.state().player }));
console.log('SEATED', JSON.stringify(home));
check('sitting posture/camera/energy', home.state.posture === 'sitting' && home.state.eyeY < 1.42
  && home.state.energy > 55 && /stand/i.test(home.prompt), JSON.stringify(home));
await shot('feedback-sitting-portrait');
await tapSelector('#btn-interact');
await page.waitForTimeout(900);
home = await ev(() => window.__game.homeState());
check('stand from sofa', home.posture === null, JSON.stringify(home));
// Shower local target (-3.95,4.35), stand east looking west.
await ev(() => { const g = window.__game; g.G.home.freshness = 35;
  g.teleport(-30.55, -6.15, -2.0); g.player.pitch = -0.05; });
await page.waitForTimeout(500);
home = await ev(() => ({ prompt: window.__game.prompt(), target: window.__game.interactTargetInfo() }));
console.log('SHOWER PROMPT', JSON.stringify(home));
check('shower prompt hand/tap not E only', /Tap hand/.test(home.prompt) && /Shower/.test(home.prompt), home.prompt);
await tapSelector('#btn-interact');
await page.waitForTimeout(500);
await ev(() => { const g = window.__game; g.teleport(-31.75, -6.65, Math.PI); g.player.pitch = -0.05; });
await page.waitForTimeout(500);
home = await ev(() => window.__game.homeState());
console.log('SHOWER FX', JSON.stringify(home));
check('visible shower water/steam + freshness', home.showerFx > 50 && home.steamFx > 0 && home.freshness > 75,
  JSON.stringify(home));
await shot('feedback-shower-portrait');
// Kitchen local (2.55,4.35), stand south looking north.
await ev(() => { const g = window.__game; g.G.home.hunger = 30;
  g.teleport(-25.45, -6.15, Math.PI); g.player.pitch = -0.22; });
await page.waitForTimeout(500);
home = await ev(() => ({ prompt: window.__game.prompt(), target: window.__game.interactTargetInfo() }));
console.log('KITCHEN PROMPT', JSON.stringify(home));
check('kitchen cook prompt hand-first', /Cook/.test(home.prompt) && /Tap hand/.test(home.prompt), home.prompt);
await tapSelector('#btn-interact');
await page.waitForTimeout(1300);
home = await ev(() => window.__game.homeState());
console.log('COOKING', JSON.stringify(home));
check('visible cooking pot steam/action', home.action?.type === 'cook' && home.steamFx > 0, JSON.stringify(home));
await shot('feedback-cooking-portrait');
await page.waitForFunction(() => window.__game.homeState().action?.phase === 'eating', null, { timeout: 70000 });
await page.waitForTimeout(500);
home = await ev(() => window.__game.homeState());
check('eating plate visible', home.eatPlateVisible, JSON.stringify(home));
await shot('feedback-eating-portrait');
await page.waitForFunction(() => !window.__game.homeState().action, null, { timeout: 70000 });
home = await ev(() => window.__game.homeState());
check('cook/eat hunger effect', home.hunger >= 70 && home.cookedMeals >= 1, JSON.stringify(home));
// Wardrobe local (-5.02,-1.9), stand east looking west.
await ev(() => { const g = window.__game; g.teleport(-31.35, -11.55, -Math.PI / 2); g.player.pitch = -0.08; });
await page.waitForTimeout(500);
home = await ev(() => ({ prompt: window.__game.prompt(), target: window.__game.interactTargetInfo() }));
console.log('WARDROBE PROMPT', JSON.stringify(home));
check('wardrobe open prompt', /wardrobe/i.test(home.prompt), home.prompt);
await tapSelector('#btn-interact');
await page.waitForTimeout(1100);
home = await ev(() => ({ state: window.__game.homeState(),
  panel: document.getElementById('wardrobe-panel').innerText,
  visible: !document.getElementById('wardrobe-panel').classList.contains('hidden') }));
console.log('WARDROBE OPEN', JSON.stringify(home));
check('wardrobe doors/clothes/outfit choices', home.state.wardrobeOpen && home.state.wardrobeDoor > 0.7
  && home.state.wardrobeClothes >= 5 && home.visible && /Choose outfit/.test(home.panel), JSON.stringify(home));
await shot('feedback-wardrobe-portrait');
await tapSelector('#wardrobe-options button:nth-child(3)');
home = await ev(() => window.__game.homeState());
check('outfit choice applies', home.home.outfit === 2, JSON.stringify(home));
await tapSelector('#wardrobe-close');
// Bed local stand (-2.15,-2.85), look west/north-west to bed.
await ev(() => { const g = window.__game; g.G.home.energy = 42;
  g.teleport(-30.15, -12.85, -1.35); g.player.pitch = -0.18; });
await page.waitForTimeout(500);
home = await ev(() => ({ prompt: window.__game.prompt(), target: window.__game.interactTargetInfo() }));
console.log('BED PROMPT', JSON.stringify(home));
check('clean dry bed sleep prompt', /Sleep/.test(home.prompt) && /clean, dry/.test(home.prompt), home.prompt);
const dayBeforeSleep = await ev(() => window.__game.state().day);
await tapSelector('#btn-interact');
await page.waitForTimeout(1400);
home = await ev(() => ({ state: window.__game.homeState(), prompt: window.__game.prompt() }));
console.log('LYING', JSON.stringify(home));
check('lying posture/camera/energy', home.state.posture === 'lying' && home.state.eyeY < 1.2
  && home.state.energy > 42 && /wake/i.test(home.prompt), JSON.stringify(home));
await shot('feedback-sleeping-portrait');
await page.waitForFunction(() => !document.getElementById('summary').classList.contains('hidden'),
  null, { timeout: 70000 });
home = await ev(() => ({ state: window.__game.homeState(), day: window.__game.state().day,
  summary: document.getElementById('summary').innerText }));
console.log('SLEEP SUMMARY', JSON.stringify(home));
check('sleep wakes into day summary, energy restored', home.state.posture === null
  && home.state.energy === 100 && /Body/.test(home.summary), JSON.stringify(home));
await shot('feedback-sleep-summary-portrait');
await tapSelector('#btn-nextday');
await page.waitForTimeout(900);
check('next day starts after sleep', await ev((d) => window.__game.state().day === d + 1, dayBeforeSleep));

// Landlord privacy + ₦0 / arrears ₦13,350 recovery.
await ev(() => {
  const g = window.__game;
  g.G.atHome = true; g.placeHomeSpawn();
  g.G.money = 0; g.G.landlordLocked = true; g.G.open = false; g.G.shopLock = 'locked';
  g.G.rent.owed = 9000; g.G.rent.nextDay = g.G.day - 1; g.G.rent.plan = null;
  g.G.rent.recoveryUntilDay = 0; g.G.rent.lastReceipt = '';
  g.G.loan = { principal: 20000, owed: 13350, dueDay: g.G.day + 1, schedule: [
    { day: g.G.day - 2, amount: 5750, paid: 0 },
    { day: g.G.day - 1, amount: 7600, paid: 0 },
    { day: g.G.day + 2, amount: 0, paid: 0 }], graceUntilDay: 0, lastReceipt: '' };
  g.spawnLandlord?.();
});
await page.waitForTimeout(1200);
let landlord = await ev(() => ({ state: window.__game.landlordState(), atHome: window.__game.G.atHome,
  player: window.__game.state().player }));
console.log('LANDLORD AT HOME', JSON.stringify(landlord));
check('landlord waits at shop, never enters house', landlord.state && landlord.state.z > 9
  && landlord.state.state === 'waitingShop', JSON.stringify(landlord));
await shot('feedback-landlord-privacy-home-portrait');
await ev(() => { const g = window.__game; g.G.atHome = false; g.teleport(0.8, 10.6, 0); g.openRentPanel(); });
await page.waitForTimeout(700);
let rent = await ev(() => ({ rent: window.__game.rentState(), loan: window.__game.loanState(),
  panel: document.getElementById('loan').innerText }));
console.log('RECOVERY PANEL', JSON.stringify(rent));
check('softlock panel separates rent/arrears and offers plan', /Rent owed: ₦9,000/.test(rent.panel)
  && /Loan arrears separate: ₦13,350/.test(rent.panel) && /Negotiate installment plan/.test(rent.panel), rent.panel);
await shot('feedback-landlord-recovery-portrait');
await page.locator('#loan-actions button', { hasText: 'Negotiate installment plan' }).click();
await page.waitForTimeout(700);
rent = await ev(() => ({ rent: window.__game.rentState(), locked: window.__game.G.landlordLocked,
  panel: document.getElementById('loan').innerText }));
console.log('RENT PLAN', JSON.stringify(rent));
check('₦0 negotiation reopens shop with installments/receipt', !rent.locked && rent.rent.plan
  && rent.rent.recoveryUntilDay >= rent.rent.plan.installments[0].day
  && /Receipt:/.test(rent.panel), JSON.stringify(rent));
await shot('feedback-rent-plan-portrait');
// Earn, partial rent, receipt/balance.
await ev(() => { const g = window.__game; g.G.money = 2500; g.openRentPanel(); });
await page.locator('#loan-actions button', { hasText: 'Pay ₦1,000 part' }).click();
await page.waitForTimeout(500);
rent = await ev(() => ({ rent: window.__game.rentState(), money: window.__game.state().money,
  panel: document.getElementById('loan').innerText }));
console.log('PARTIAL RENT', JSON.stringify(rent));
check('partial rent visibly reduces balance with receipt', rent.money === 1500
  && /paid ₦1,000/.test(rent.panel) && rent.rent.owed === 9500, JSON.stringify(rent));
// Loan partial + restructure.
await ev(() => { const g = window.__game; g.G.money = 1000; g.openLoanPanel(); });
await page.waitForTimeout(500);
let loan = await ev(() => ({ loan: window.__game.loanState(), panel: document.getElementById('loan').innerText }));
console.log('LOAN PANEL', JSON.stringify(loan));
check('loan arrears visible with part/restructure', loan.loan.arrears === 13350
  && /Pay ₦500 part/.test(loan.panel) && /Restructure arrears/.test(loan.panel), loan.panel);
await page.locator('#loan-actions button', { hasText: 'Pay ₦500 part' }).click();
await page.waitForTimeout(500);
loan = await ev(() => ({ loan: window.__game.loanState(), money: window.__game.state().money,
  panel: document.getElementById('loan').innerText }));
console.log('PARTIAL LOAN', JSON.stringify(loan));
check('partial loan visibly reduces arrears/balance with receipt', loan.money === 500
  && loan.loan.arrears === 12850 && loan.loan.owed === 12850 && /Receipt:/.test(loan.panel), JSON.stringify(loan));
await page.locator('#loan-actions button', { hasText: 'Restructure arrears' }).click();
await page.waitForTimeout(500);
loan = await ev(() => ({ loan: window.__game.loanState(), collectors: window.__game.state().collectors,
  panel: document.getElementById('loan').innerText }));
console.log('LOAN RESTRUCTURE', JSON.stringify(loan));
check('arrears restructure gives collector grace', loan.loan.graceUntilDay >= loan.loan.schedule[0].day
  && loan.loan.collectorArrears === 0 && /collectors go wait/.test(loan.panel), JSON.stringify(loan));
await shot('feedback-loan-recovery-portrait');
// Decide later: landlord leaves, return scheduled, not endless follow/block.
await ev(() => window.__game.openRentPanel());
await page.waitForTimeout(400);
await page.locator('#loan-actions button', { hasText: 'DECIDE LATER' }).click();
await page.waitForTimeout(700);
landlord = await ev(() => window.__game.landlordState());
console.log('LANDLORD LEAVES', JSON.stringify(landlord));
check('landlord leaves after decide later with return interval',
  (!landlord || landlord.state === 'leaving') && (landlord?.returnAt || 0) > 0, JSON.stringify(landlord));

// Mama T seller present/greet/talk/prices.
await ev(() => { const g = window.__game; g.cityCompleteNext('shop'); g.G.money += 50000; });
await page.waitForTimeout(1600);
let comp = await ev(() => window.__game.competitorState());
console.log('MAMA T STATE', JSON.stringify(comp));
check('Mama T herself at counter', comp.owner && comp.ownerName === 'Mama T' && comp.ownerAtCounter, JSON.stringify(comp));
await ev((owner) => { const g = window.__game;
  g.teleport(owner.x, owner.z + 2.6, 0); g.player.pitch = -0.12; }, comp.ownerPos);
await page.waitForTimeout(900);
comp = await ev(() => ({ state: window.__game.competitorState(), prompt: window.__game.prompt(),
  target: window.__game.interactTargetInfo() }));
console.log('MAMA T PROMPT', JSON.stringify(comp));
check('Mama T greeting/prompt', comp.state.greeted && /Mama T/.test(comp.prompt), JSON.stringify(comp));
await shot('feedback-mama-t-portrait');
await tapSelector('#btn-interact');
await page.waitForTimeout(700);
comp = await ev(() => ({ state: window.__game.competitorState(),
  panel: document.getElementById('panel').innerText,
  visible: !document.getElementById('panel').classList.contains('hidden') }));
console.log('MAMA T TALK', JSON.stringify(comp));
check('Mama T talk opens prices', comp.state.talkCount >= 1 && comp.visible && /Mama T:/.test(comp.panel), JSON.stringify(comp));
await shot('feedback-mama-t-prices-portrait');
await page.click('#panel-close').catch(() => {});

// Continuity: posture-safe save, radio volume, rent/loan/home survive reload.
await ev(() => {
  const g = window.__game;
  g.G.money = 43210; g.G.atHome = true; g.placeHomeSpawn();
  g.G.home.energy = 77; g.G.home.hunger = 66; g.G.home.freshness = 88; g.G.home.outfit = 2;
  g.setRadioVolume(1.25);
  g.beginHomePosture('sofa');
});
await page.waitForTimeout(1000);
await ev(() => window.__game.saveGame());
await page.goto('http://localhost:4174/?lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => window.__game.start());
await page.waitForTimeout(1000);
const cont = await ev(() => ({ state: window.__game.state(), home: window.__game.homeState(),
  radio: window.__game.radioInfo(), rent: window.__game.rentState(), loan: window.__game.loanState() }));
console.log('CONTINUITY', JSON.stringify(cont));
check('continuity home/radio/rent/loan, reload stands safely', cont.home.atHome
  && cont.home.posture === null && Math.round(cont.home.energy) === 77 && cont.home.home.outfit === 2
  && cont.radio.userVolume === 1.25 && cont.rent.plan && cont.loan?.arrears === 12850,
  JSON.stringify(cont));
await shot('feedback-continuity-home-portrait');

console.log('CONSOLE ERRORS', JSON.stringify(errors));
check('zero console/page errors', errors.length === 0, errors.join(' | '));
await browser.close();
