// Random daily NEPA + checkout scanner/bag/cash QA. Run preview first.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e.stack || e)));
const ev = (fn, arg) => page.evaluate(fn, arg);
await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); g.G.money += 300000; });

// Distribution over many seeded days.
const dist = await ev(() => {
  const g = window.__game, counts = {}, totals = {}, maxOff = {};
  let bad = 0, flickerMinGap = 999, flickerMaxEvents = 0, hints = 0;
  for (let seed = 1; seed <= 40; seed++) for (let day = 1; day <= 50; day++) {
    const p = g.generatePowerProfile(seed * 2654435761, day);
    counts[p.kind] = (counts[p.kind] || 0) + 1;
    totals[p.kind] = (totals[p.kind] || 0) + p.totalOff;
    maxOff[p.kind] = Math.max(maxOff[p.kind] || 0, p.totalOff);
    if (p.hint) hints++;
    if (p.events.some(e => e.start < 18 || e.end > 822 || e.end <= e.start)) bad++;
    if (p.kind === 'stable' && p.events.length) bad++;
    if (p.kind === 'flicker') {
      flickerMaxEvents = Math.max(flickerMaxEvents, p.events.length);
      for (let i = 1; i < p.events.length; i++) flickerMinGap = Math.min(flickerMinGap, p.events[i].start - p.events[i - 1].end);
    }
  }
  const avg = Object.fromEntries(Object.entries(totals).map(([k, v]) => [k, +(v / counts[k]).toFixed(1)]));
  return { counts, avg, maxOff, bad, flickerMinGap, flickerMaxEvents, hints };
});
console.log('NEPA DISTRIBUTION 2000 days', JSON.stringify(dist));
check('all NEPA patterns occur regularly', ['stable', 'short', 'long', 'flicker', 'multiple'].every(k => dist.counts[k] > 180), JSON.stringify(dist.counts));
check('NEPA profiles bounded/no permanent blackout', dist.bad === 0 && dist.maxOff.long <= 245 && dist.maxOff.flicker <= 285 && dist.flickerMinGap >= 5, JSON.stringify(dist));
check('NEPA hints sometimes present, not guaranteed', dist.hints > 700 && dist.hints < 1700, `hints=${dist.hints}/2000`);

// Setup shop/fridge/radio/gen at a custom location.
await ev(() => {
  const g = window.__game;
  g.buyFurniture('checkout'); g.setPlacement(0, 4.2, 0); g.confirmPlacement();
  g.buyFurniture('fridge'); g.setPlacement(-6, -6.6, 0); g.confirmPlacement();
  g.G.furniture.find(f => f.type === 'fridge').rows[0] = { product: 'milk', qty: 10 };
  g.buyAsset('radio');
  g.G.genOwned = true; g.G.genPlaced = true; g.G.genPos = { x: -7.2, z: 3.1, rot: 0.4 }; g.G.fuel = 5;
  g.setStoreOpen(true);
});
await page.waitForTimeout(1800);

// Each pattern transitions correctly.
const patterns = await ev(() => {
  const g = window.__game, out = {};
  const run = (kind, events, times) => {
    g.setPowerProfile(kind, events);
    out[kind] = times.map(t => { g.G.dayT = t; g.updatePowerSchedule(); return g.G.powerOut; });
  };
  run('stable', [], [0, 300, 800]);
  run('short', [{ start: 100, end: 140 }], [90, 110, 150]);
  run('long', [{ start: 100, end: 320 }], [90, 110, 300, 330]);
  run('multiple', [{ start: 100, end: 150 }, { start: 300, end: 370 }], [90, 110, 200, 320, 380]);
  run('flicker', [{ start: 100, end: 106 }, { start: 114, end: 122 }, { start: 132, end: 137 }], [90, 102, 110, 118, 127, 134, 140]);
  return out;
});
console.log('PATTERNS', JSON.stringify(patterns));
check('stable day has no outage', JSON.stringify(patterns.stable) === '[false,false,false]');
check('short outage returns', JSON.stringify(patterns.short) === '[false,true,false]');
check('long outage returns', JSON.stringify(patterns.long) === '[false,true,true,false]');
check('multiple outages return between cuts', JSON.stringify(patterns.multiple) === '[false,true,false,true,false]');
check('flicker toggles on/off repeatedly', JSON.stringify(patterns.flicker) === '[false,true,false,true,false,true,false]');

// Evening flicker + fridge + radio + generator cover + fuel empty.
await ev(() => {
  const g = window.__game;
  g.setPowerProfile('flicker', [{ start: 600, end: 760 }]);
  g.G.dayT = 610; g.G.genOn = false; g.G.fridgeWarmT = 0; g.updatePowerSchedule(); g.teleport(0, 6.2, 0);
});
await page.waitForTimeout(3500);
let power = await ev(() => ({ state: window.__game.state(), radio: window.__game.radioInfo() }));
console.log('OUTAGE NO GEN', JSON.stringify(power));
check('evening outage dark + fridge warming + radio off', power.state.powerOut && power.state.dark && power.state.fridgeWarmT > 0 && !power.radio.playing, JSON.stringify(power));
await ev(() => { const g = window.__game; g.teleport(-7.2, 4.75, 0); g.tryGenerator(); });
await page.waitForFunction(() => window.__game.genState().on, null, { timeout: 10000 });
await page.waitForTimeout(2500);
power = await ev(() => ({ state: window.__game.state(), radio: window.__game.radioInfo(), fuel: window.__game.G.fuel }));
console.log('OUTAGE GEN ON', JSON.stringify(power));
check('custom-location generator covers outage/radio/fridge', power.state.genOn && !power.state.dark && power.radio.playing, JSON.stringify(power));
await ev(() => { const g = window.__game; g.G.dayT = 770; g.updatePowerSchedule(); });
await page.waitForTimeout(500);
power = await ev(() => window.__game.state());
check('NEPA return does not kill running generator', !power.powerOut && power.genOn, JSON.stringify(power));
await ev(() => { const g = window.__game; g.setPowerProfile('long', [{ start: 780, end: 820 }]); g.G.dayT = 790; g.G.fuel = 0.004; g.updatePowerSchedule(); });
await page.waitForFunction(() => !window.__game.genState().on, null, { timeout: 15000 });
power = await ev(() => window.__game.state());
check('fuel empty stops generator during outage', power.powerOut && !power.genOn && power.dark, JSON.stringify(power));

// Continuity during flicker: same seed/profile/state after reload.
await ev(() => {
  const g = window.__game;
  g.G.dayT = 610; g.setPowerProfile('flicker', [{ start: 600, end: 608 }, { start: 616, end: 624 }, { start: 634, end: 640 }]);
  g.G.dayT = 618; g.updatePowerSchedule(); g.teleport(0, 6.2, 0); g.saveGame();
});
const beforeReload = await ev(() => ({ profile: window.__game.powerProfile(), powerOut: window.__game.G.powerOut, dayT: window.__game.G.dayT }));
await page.goto('http://localhost:4174/?lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => window.__game.start());
await page.waitForTimeout(700);
const afterReload = await ev(() => ({ profile: window.__game.powerProfile(), powerOut: window.__game.G.powerOut, dayT: window.__game.G.dayT }));
console.log('FLICKER CONTINUITY', JSON.stringify({ beforeReload, afterReload }));
check('flicker profile/state survive reload without reroll', afterReload.powerOut && afterReload.profile.kind === 'flicker' && JSON.stringify(afterReload.profile.events) === JSON.stringify(beforeReload.profile.events));

// Checkout face visibility + carrier bag + ₦10 cash.
await ev(() => {
  const g = window.__game;
  g.setPowerProfile('stable', []); g.G.dayT = 240; g.G.genOn = false; g.updatePowerSchedule();
  g.setCustSpeed(8); g.forcePay('cash'); g.setPrice('noodles', 507); // rounds to ₦510
  g.spawnCustomer(['noodles', 'garri', 'bread', 'milk', 'apple', 'plantain']);
});
await page.waitForTimeout(500);
await ev(() => {
  const g = window.__game, c = g.G.customers[g.G.customers.length - 1], q = g.queuePos(0);
  c.pos.x = q.x; c.pos.z = q.z; c.state = 'queue'; c.queueSlot = 0; c.vel.x = 0; c.vel.z = 0;
  g.giveBasketItems(['noodles', 'garri', 'bread', 'milk', 'apple', 'plantain']);
  const s = g.servePos(); g.teleport(s.x, s.z, Math.PI); g.player.pitch = -0.08; g.enterCheckoutLock();
});
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'scan', null, { timeout: 60000 });
await ev(() => { const g = window.__game; const c = g.G.customers[g.G.customers.length - 1]; g.player.yaw = Math.atan2(c.pos.x - g.player.pos.x, -(c.pos.z - g.player.pos.z)); g.player.pitch = -0.02; });
await page.waitForTimeout(700);
const visual = await ev(() => window.__game.checkoutVisual());
check('tall scanner arch removed, low scanner + counter bag present', visual.scannerArch === false && visual.counterBag, JSON.stringify(visual));
await page.screenshot({ path: 'screenshots/checkout-face-portrait.png' });
await ev(() => { const g = window.__game; let guard = 0; while (g.state().checkout?.phase === 'scan' && guard++ < 12) g.scanItem(g.state().checkout.scannedFlags.findIndex(f => !f)); });
await page.waitForTimeout(600);
const pay = await ev(() => ({
  checkout: window.__game.state().checkout,
  denoms: [...document.querySelectorAll('#pay-denoms .denom')].map(b => +b.dataset.value),
  text: document.getElementById('pay').innerText,
  price: window.__game.state().prices.noodles,
}));
console.log('PAY', JSON.stringify(pay));
check('cash denominations start at ₦10, no coins/low notes', JSON.stringify(pay.denoms) === '[1000,500,200,100,50,20,10]' && !/COIN|₦5 NOTE|₦2 NOTE|₦1 NOTE/.test(pay.text), JSON.stringify(pay.denoms));
check('prices/cash total rounded to ₦10', pay.price === 510 && pay.checkout.cashTotal % 10 === 0, JSON.stringify(pay));
await page.screenshot({ path: 'screenshots/checkout-cash-notes-portrait.png' });
await ev(() => {
  const g = window.__game, c = g.state().checkout; let owed = c.received - c.cashTotal;
  for (const d of [1000, 500, 200, 100, 50, 20, 10]) while (owed >= d) { g.giveDenom(d); owed -= d; }
  g.giveDenom(5); g.giveDenom(2); g.giveDenom(1); // must be ignored
  g.confirmPayment();
});
await ev(() => window.__game.setCustSpeed(0.12));
await page.waitForFunction(() => !window.__game.state().checkout, null, { timeout: 30000 });
await page.waitForTimeout(500);
let cust = await ev(() => window.__game.customerStates());
console.log('BAG CUSTOMER', JSON.stringify(cust));
check('customer leaves with sized packed carrier bag', cust.some(c => c.bagVisible && c.bagSize === 'large' && c.bagItems.length === 6), JSON.stringify(cust));
await ev(() => {
  const g = window.__game, c = g.G.customers.find(v => v.bagMesh?.visible);
  g.exitCheckoutLock(); c.pos.x = 0; c.pos.z = 6.9; c.obj.rotation.y = 0; c.state = 'leaving'; c.path = [{ x: 0, z: 12 }];
  g.teleport(2.7, 6.9, -Math.PI / 2); g.player.pitch = -0.16;
});
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/carrier-bag-portrait.png' });
await page.setViewportSize({ width: 844, height: 390 });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/carrier-bag-landscape.png' });
cust = await ev(() => window.__game.customerStates());
check('carrier bag still visible landscape', cust.some(c => c.bagVisible && c.bagSize === 'large'), JSON.stringify(cust));
check('zero console/page errors', errors.length === 0, errors.join(' | '));
await browser.close();
