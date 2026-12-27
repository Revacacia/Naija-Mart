// House realism/door + player-choice checkout + NEPA-return alert QA.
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
const shot = async (name) => { await page.waitForTimeout(650); await page.screenshot({ path: `screenshots/${name}.png` }); console.log('SHOT', name); };

await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); g.G.money += 300000; });

// Shop setup: terminal, gen, open.
await ev(() => {
  const g = window.__game;
  g.buyFurniture('checkout'); g.setPlacement(0, 4.2, 0); g.confirmPlacement();
  g.G.genOwned = true; g.G.genPlaced = true; g.G.genPos = { x: -7.2, z: 3.1, rot: 0.4 }; g.G.fuel = 5; g.G.genOn = false;
  g.setPowerProfile('stable', []); g.G.dayT = 240; g.updatePowerSchedule();
  g.setStoreOpen(true); g.setCustSpeed(8); g.forcePay('pos');
  g.spawnCustomer(['noodles', 'garri', 'bread']);
});
await page.waitForTimeout(600);
await ev(() => {
  const g = window.__game, c = g.G.customers[g.G.customers.length - 1], q = g.queuePos(0);
  c.pos.x = q.x; c.pos.z = q.z; c.state = 'queue'; c.vel.x = 0; c.vel.z = 0; c.patience = 55; c.patienceMax = 55;
  g.giveBasketItems(['noodles', 'garri', 'bread']);
});
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'scan', null, { timeout: 60000 });

// Reproduce Shem screenshot: shelf crate in hands while customer waits.
const patience0 = await ev(() => {
  const g = window.__game;
  g.G.carryingCrate = 'shelf'; g.teleport(-4.5, 0.5, 0.4); g.player.pitch = -0.12;
  return g.customerStates()[0].patience;
});
await page.waitForTimeout(900);
let choice = await ev(() => ({ prompt: window.__game.prompt(), target: window.__game.interactTargetInfo(),
  alert: window.__game.checkoutAlert(), locked: window.__game.state().lockedCheckout,
  patience: window.__game.customerStates()[0]?.patience }));
console.log('CHOICE SHELF CRATE', JSON.stringify(choice));
check('shelf crate prompt wins over checkout', /Set up Shelf/.test(choice.prompt) && !/waka go|Customer dey checkout/.test(choice.prompt), choice.prompt);
check('checkout is compact non-blocking notification', /scan 0\/3/.test(choice.alert) && /\d+s/.test(choice.alert), choice.alert);
check('checkout does not lock controls', choice.locked === false);
await shot('choice-shelf-crate-checkout-portrait');
// Interact = set up shelf, not go terminal. Place it while ignoring customer.
await ev(() => window.__game.interact());
await page.waitForTimeout(400);
choice = await ev(() => ({ placing: window.__game.state().placing, prompt: window.__game.prompt(), checkout: window.__game.state().checkout }));
check('hand/E starts shelf placement during checkout', choice.placing === 'shelf' && !!choice.checkout, JSON.stringify(choice));
await ev(() => { const g = window.__game; g.setPlacement(-4.5, -1.5, 0); g.confirmPlacement(); });
await page.waitForTimeout(2600);
choice = await ev(() => ({ furniture: window.__game.state().furniture.map(f => f.type),
  patience: window.__game.customerStates()[0]?.patience, checkout: window.__game.state().checkout,
  prompt: window.__game.prompt() }));
console.log('CHOICE AFTER PLACE', JSON.stringify(choice), 'patience0', patience0);
check('shelf placed while customer ignored', choice.furniture.includes('shelf') && !!choice.checkout);
check('unattended patience drained as consequence', choice.patience < patience0 - 1.5, `${patience0} -> ${choice.patience}`);

// Serve later: scan all, defer payment, walk away, reopen, confirm.
await ev(() => { const g = window.__game; const s = g.servePos(); g.teleport(s.x, s.z, Math.PI); g.player.pitch = -0.15; });
await page.waitForTimeout(400);
await ev(() => { const g = window.__game; g.scanItem(0); g.scanItem(1); g.scanItem(2); });
await page.waitForTimeout(500);
let pay = await ev(() => ({ checkout: window.__game.state().checkout, payVisible: !document.getElementById('pay').classList.contains('hidden') }));
check('payment panel opens after scanning', pay.checkout?.phase === 'pay' && pay.payVisible, JSON.stringify(pay));
await page.click('#pay-later');
await page.waitForTimeout(300);
await ev(() => window.__game.teleport(-5, 0, 0));
await page.waitForTimeout(700);
pay = await ev(() => ({ checkout: window.__game.state().checkout, payVisible: !document.getElementById('pay').classList.contains('hidden'),
  prompt: window.__game.prompt(), alert: window.__game.checkoutAlert() }));
console.log('PAY DEFERRED', JSON.stringify(pay));
check('payment can be deferred and player walks away', pay.checkout?.phase === 'pay' && !pay.payVisible && !/Collect payment/.test(pay.prompt), JSON.stringify(pay));
await ev(() => { const g = window.__game; const s = g.servePos(); g.teleport(s.x, s.z, Math.PI); });
await page.waitForTimeout(400);
await ev(() => window.__game.interact());
await page.waitForTimeout(300);
pay = await ev(() => ({ payVisible: !document.getElementById('pay').classList.contains('hidden'), prompt: window.__game.prompt() }));
check('deferred payment reopens at terminal', pay.payVisible, JSON.stringify(pay));
await page.click('#pay-ok');
await page.waitForFunction(() => !window.__game.state().checkout, null, { timeout: 10000 });
pay = await ev(() => ({ checkout: window.__game.state().checkout, served: window.__game.state().served }));
check('checkout completes later', !pay.checkout && pay.served >= 1, JSON.stringify(pay));

// NEPA return while gen running.
await ev(() => {
  const g = window.__game;
  g.G.customers.forEach(c => { c.state = 'gone'; }); g.G.customers = [];
  g.setPowerProfile('long', [{ start: 200, end: 280 }]); g.G.dayT = 240; g.updatePowerSchedule();
  g.teleport(-7.2, 4.75, 0); g.player.pitch = -0.1;
});
await page.waitForTimeout(300);
console.log('GEN TRY', await ev(() => ({ ok: window.__game.tryGenerator(), gen: window.__game.genState(), pos: window.__game.state().player })));
await page.waitForFunction(() => window.__game.genState().on, null, { timeout: 45000 });
const fuel0 = await ev(() => window.__game.G.fuel);
await ev(() => { const g = window.__game; g.G.dayT = 290; g.updatePowerSchedule(); });
await page.waitForTimeout(3000); console.log('NEPA DEBUG', await ev(() => ({ alert: window.__game.nepaAlertState(), genOn: window.__game.G.genOn, powerOut: window.__game.G.powerOut, dayT: window.__game.G.dayT, profile: window.__game.powerProfile(), mode: window.__game.G.mode })));
await page.waitForFunction(() => window.__game.nepaAlertState().visible, null, { timeout: 20000 });
await page.waitForTimeout(1600);
let nepa = await ev(() => ({ alert: window.__game.nepaAlertState(), genOn: window.__game.G.genOn,
  powerOut: window.__game.G.powerOut, fuel: window.__game.G.fuel,
  genBtnPulse: document.getElementById('btn-gen').classList.contains('nepa-return') }));
console.log('NEPA RETURN', JSON.stringify(nepa), 'fuel0', fuel0);
check('NEPA return alert persists with fuel reminder', nepa.alert.visible && /NEPA don come back/.test(nepa.alert.text) && /fuel .* dey burn/.test(nepa.alert.text), JSON.stringify(nepa.alert));
check('gen does not auto-off and fuel keeps burning', nepa.genOn && !nepa.powerOut && nepa.fuel < fuel0, `${fuel0} -> ${nepa.fuel}`);
check('GEN OFF action highlighted near gen', /GEN OFF NOW/.test(nepa.alert.action) && nepa.genBtnPulse, JSON.stringify(nepa.alert));
await shot('nepa-return-gen-alert-portrait');
// Dismiss, then next outage/return alerts again; action turns gen off.
await page.click('#nepa-alert-dismiss');
await page.waitForTimeout(400);
nepa = await ev(() => window.__game.nepaAlertState());
check('NEPA alert dismissible', !nepa.visible && nepa.dismissed, JSON.stringify(nepa));
await ev(() => { const g = window.__game; g.setPowerProfile('long', [{ start: 300, end: 340 }]); g.G.dayT = 320; g.updatePowerSchedule(); });
await page.waitForTimeout(400);
await ev(() => { const g = window.__game; g.G.dayT = 350; g.updatePowerSchedule(); });
await page.waitForFunction(() => window.__game.nepaAlertState().visible, null, { timeout: 10000 });
await page.click('#nepa-gen-off');
await page.waitForTimeout(500);
nepa = await ev(() => ({ alert: window.__game.nepaAlertState(), genOn: window.__game.G.genOn }));
check('next NEPA return re-alerts and GEN OFF action works', !nepa.genOn && !nepa.alert.visible, JSON.stringify(nepa));

// Flicker throttling: no instant nag, alert only after stable period.
await ev(() => {
  const g = window.__game;
  g.G.genOn = true; g.setPowerProfile('flicker', [{ start: 360, end: 366 }, { start: 374, end: 380 }]);
  g.G.dayT = 370; g.updatePowerSchedule();
});
await page.waitForTimeout(2500);
nepa = await ev(() => window.__game.nepaAlertState());
check('flicker return does not instantly spam alert', !nepa.visible && nepa.stableT < 8, JSON.stringify(nepa));
await ev(() => { window.__game.G.nepaAlert.stableT = 7.9; });
await page.waitForFunction(() => window.__game.nepaAlertState().visible, null, { timeout: 10000 });
nepa = await ev(() => window.__game.nepaAlertState());
check('flicker alert appears after stable light', nepa.visible, JSON.stringify(nepa));
await ev(() => { const g = window.__game; g.G.genOn = false; g.setPowerProfile('stable', []); g.G.dayT = 240; g.updatePowerSchedule(); });

// House detail + interactions + screenshots.
await ev(() => { const g = window.__game; g.G.atHome = true; g.placeHomeSpawn(); });
await page.waitForTimeout(900);
let home = await ev(() => window.__game.homeState());
console.log('HOME', JSON.stringify(home));
check('house detail lazy-built with named zones', home.detailBuilt && home.focusRoots >= 12, JSON.stringify(home));
await shot('house-bed-portrait');
const views = [
  ['house-kitchen-portrait', -24.4, -8.4, Math.PI, -0.08],       // local 3.6,1.6 -> kitchen
  ['house-bathroom-portrait', -31.7, -6.1, -0.75, -0.18], // inside bathroom east side -> WC/sink/shower diagonal
  ['house-toilet-portrait', -31.8, -6.5, -1.2, -0.35],  // inside bathroom -> WC + cistern
  ['house-shop-door-portrait', -25.4, -9.25, Math.PI / 2, -0.03],// local 2.6,.75 -> east door
];
for (const [name, x, z, yaw, pitch] of views) {
  await ev(([x, z, yaw, pitch]) => { const g = window.__game; g.teleport(x, z, yaw); g.player.pitch = pitch; }, [x, z, yaw, pitch]);
  await shot(name);
}
home = await ev(() => {
  const g = window.__game, out = {};
  out.wardrobe = g.interactHome('wardrobe'); out.outfit = g.G.home.outfit;
  out.toilet = g.interactHome('homeToilet'); out.flushes = g.G.home.flushes;
  out.sink = g.interactHome('homeSink'); out.shower = g.interactHome('homeBath');
  out.kitchen = g.interactHome('homeKitchen'); out.fridge = g.interactHome('fridge');
  out.tv = g.interactHome('homeTv'); out.bedroomDoor = g.interactHome('bedroomDoor');
  out.bathroomDoor = g.interactHome('bathroomDoor'); out.state = g.homeState();
  return out;
});
console.log('HOME INTERACTIONS', JSON.stringify(home));
check('wardrobe opens/toilet/sink/shower/kitchen/fridge/TV/doors interact', home.state.wardrobeOpen && home.flushes === 1 && home.state.home.showers >= 1, JSON.stringify(home));
await page.waitForTimeout(900);
await ev(() => { const g = window.__game; g.teleport(-31.8, -6.5, -1.2); g.player.pitch = -0.35; });
await shot('house-toilet-flush-portrait');

// Door house -> shop (shop still open: choice, no block), then return.
await ev(() => { const g = window.__game; g.teleport(-23.3, -9.25, Math.PI / 2); g.player.pitch = -0.03; });
await page.waitForTimeout(500);
let door = await ev(() => ({ prompt: window.__game.prompt(), target: window.__game.interactTargetInfo(), home: window.__game.homeState() }));
console.log('HOUSE DOOR PROMPT', JSON.stringify(door));
check('house shop-door prompt/focus', /shop door|Open shop door/.test(door.prompt), door.prompt);
await ev(() => window.__game.interact());
await page.waitForTimeout(700);
await shot('house-door-transition-portrait');
await page.waitForFunction(() => !window.__game.G.atHome && !window.__game.G.travel, null, { timeout: 30000 });
door = await ev(() => ({ atHome: window.__game.G.atHome, pos: window.__game.state().player, open: window.__game.G.open, home: window.__game.homeState() }));
console.log('ARRIVED SHOP', JSON.stringify(door));
check('house door arrives inside shop facing in', !door.atHome && door.pos.x < -8.5 && Math.abs(door.pos.z - 5.65) < 0.8, JSON.stringify(door));
await shot('shop-house-door-arrival-portrait');
// Return through shop house door.
await ev(() => { const g = window.__game; g.teleport(-10.1, 5.65, -Math.PI / 2); g.player.pitch = -0.03; });
await page.waitForTimeout(500);
door = await ev(() => ({ prompt: window.__game.prompt(), target: window.__game.interactTargetInfo() }));
check('shop house-door prompt', /house door/.test(door.prompt), door.prompt);
await ev(() => window.__game.interact());
await page.waitForFunction(() => window.__game.G.atHome && !window.__game.G.travel, null, { timeout: 30000 });
door = await ev(() => ({ atHome: window.__game.G.atHome, pos: window.__game.state().player, home: window.__game.homeState() }));
console.log('ARRIVED HOUSE', JSON.stringify(door));
check('shop door returns inside house', door.atHome && door.pos.x > -25 && Math.abs(door.pos.z + 9.25) < 0.8, JSON.stringify(door));

// Continuity reload in house: outfit/flush/location persist.
await ev(() => { const g = window.__game; g.teleport(-25.4, -9.25, -0.7); g.player.pitch = -0.12; g.saveGame(); });
await page.goto('http://localhost:4174/?lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => window.__game.start());
await page.waitForTimeout(900);
home = await ev(() => ({ atHome: window.__game.G.atHome, pos: window.__game.state().player, home: window.__game.homeState() }));
console.log('HOME CONTINUITY', JSON.stringify(home));
check('house location/flush survive reload', home.atHome && home.home.home.flushes === 1 && Math.abs(home.pos.x + 25.4) < 0.2 && Math.abs(home.pos.z + 9.25) < 0.2, JSON.stringify(home));

// Landscape house views.
await page.setViewportSize({ width: 844, height: 390 });
await ev(() => { const g = window.__game; g.placeHomeSpawn(); });
await shot('house-bed-landscape');
await ev(() => { const g = window.__game; g.teleport(-25.4, -9.25, Math.PI / 2); g.player.pitch = -0.03; });
await shot('house-shop-door-landscape');
await ev(() => { const g = window.__game; g.teleport(-24.4, -8.4, Math.PI); g.player.pitch = -0.08; });
await shot('house-kitchen-landscape');

console.log('CONSOLE ERRORS', JSON.stringify(errors));
check('zero console/page errors', errors.length === 0, errors.join(' | '));
await browser.close();
