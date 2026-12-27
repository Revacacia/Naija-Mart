// QA: empty-start progression loop + screenshots. Run preview first: npm run preview
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const errors = [];
const results = [];
const check = (name, ok, extra = '') => { const line = `${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`; results.push(line); console.log(line); if (!ok) process.exitCode = 1; };

const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 540000 });
await page.waitForTimeout(1000);
await page.screenshot({ path: 'screenshots/title-desktop.png' });

await page.evaluate(() => { window.__game.start(); window.__game.setCustSpeed(20); window.__game.setAmbient(false); });
await page.waitForTimeout(600);
let st = await page.evaluate(() => window.__game.state());
check('starts EMPTY store, closed, ₦60k, NO generator (not free)', st.furniture.length === 0 && !st.open && st.money === 60000 && st.genOwned === false && st.fuel === 0, JSON.stringify(st.furniture));
// terminal is the FIRST buy: shelf is locked before it
const locked = await page.evaluate(() => window.__game.buyFurniture('shelf'));
st = await page.evaluate(() => window.__game.state());
check('shelf locked before terminal (terminal first)', locked === false && st.furniture.length === 0 && !st.placing && st.money === 60000);
await page.evaluate(() => window.__game.teleport(0, 6.4, 0));
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/empty-store.png' });

// exterior reference check
await page.evaluate(() => { const g = window.__game; g.teleport(6.5, 15.5, -0.72); g.player.pitch = 0.1; });
await page.waitForTimeout(900);
await page.screenshot({ path: 'screenshots/exterior-street.png' });
await page.evaluate(() => { window.__game.player.pitch = -0.04; window.__game.teleport(0, 6.2, 0); });

// objective 1-2: buy + FREE-place the checkout terminal, rotated anyhow
await page.evaluate(() => window.__game.buyFurniture('checkout'));
st = await page.evaluate(() => window.__game.state());
check('buy terminal enters placement ghost', st.placing === 'checkout' && st.money === 48000);
// collision-only validation: door + wall + overlap rejected, free spot ok
const validity = await page.evaluate(() => {
  const g = window.__game;
  return {
    door: g.setPlacement(0.8, 7.2, 0),
    wall: g.setPlacement(10.4, 0, 0),
    free: g.setPlacement(5.4, 4.6, -0.5),
  };
});
check('placement collision-only (door/wall blocked, free rotated spot ok)',
  validity.door === false && validity.wall === false && validity.free === true, JSON.stringify(validity));
await page.evaluate(() => { const g = window.__game; const sp = { x: 5.4, z: 4.6 }; g.teleport(sp.x - 3.4, sp.z + 3.2, 0.85); });
await page.waitForTimeout(500);
await page.screenshot({ path: 'screenshots/placing-terminal.png' });
await page.evaluate(() => window.__game.confirmPlacement());
st = await page.evaluate(() => window.__game.state());
check('terminal placed free + rotated', st.furniture.length === 1 && st.furniture[0].type === 'checkout' && Math.abs(st.furniture[0].rot + 0.5) < 0.01, JSON.stringify(st.furniture));
// overlap with placed terminal rejected for the shelf
await page.evaluate(() => window.__game.buyFurniture('shelf'));
const overlap = await page.evaluate(() => window.__game.setPlacement(5.4, 4.6, 0.2));
check('overlap with terminal rejected', overlap === false);
const shelfOk = await page.evaluate(() => window.__game.setPlacement(-5, -2.5, 0.35));
check('shelf free rotated spot ok', shelfOk === true);
await page.waitForTimeout(400);
await page.screenshot({ path: 'screenshots/placing-shelf.png' });
await page.evaluate(() => window.__game.confirmPlacement());
st = await page.evaluate(() => window.__game.state());
check('shelf placed anywhere rotated', st.furniture.length === 2 && st.money === 40000, JSON.stringify(st.furniture));

// objective 3-4: order noodles, delivery, carry, stock
await page.evaluate(() => { window.__game.orderStock('noodles'); window.__game.fastForwardDelivery(); });
await page.waitForFunction(() => { const s = window.__game.state(); return s.boxes.includes('noodles') && !s.delivery.carrying && s.delivery.delivered >= 1; }, null, { timeout: 270000 });
const outside = await page.evaluate(() => { const g = window.__game; return { box: g.boxPos('noodles'), gen: g.genPos(), pad: g.stockAreaPos() }; });
check('delivery OUTSIDE + gen spot outside (z>8.2, no storage yet)',
  outside.box.z > 8.2 && outside.gen.z > 8.2 && outside.pad.z > 8.2, JSON.stringify(outside));
await page.evaluate(() => { const g = window.__game; g.teleport(7.8, 14.6, 0); g.player.pitch = -0.1; });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/outside-stock.png' });
await page.evaluate(() => { window.__game.player.pitch = -0.04; });
await page.evaluate(() => {
  const g = window.__game; const b = g.boxPos('noodles');
  g.teleport(b.x, b.z + 1.3, 3.14); g.interact();
});
st = await page.evaluate(() => window.__game.state());
check('pick up noodles box (both hands)', st.carrying === 'noodles' && st.carryQty === 10, JSON.stringify(st.boxDetails));
// drop carried box anywhere (free spot/angle), pick it back up
await page.evaluate(() => { const g = window.__game; g.teleport(0, 5.4, 0.6); g.dropCarried(); });
st = await page.evaluate(() => window.__game.state());
check('drop carried box (qty preserved, dropped flag)', !st.carrying && st.boxDetails.some(b => b.id === 'noodles' && b.qty === 10 && b.dropped), JSON.stringify(st.boxDetails));
await page.waitForTimeout(500);
await page.screenshot({ path: 'screenshots/dropped-box.png' });
await page.evaluate(() => window.__game.interact());
st = await page.evaluate(() => window.__game.state());
check('pick dropped box back up', st.carrying === 'noodles' && st.carryQty === 10);
// free carry: turning makes box lag/tilt, not snapped alignment
await page.evaluate(() => { window.__game.player.yaw += 1.1; });
await page.waitForTimeout(350);
const sway = await page.evaluate(() => window.__game.carrySway());
check('free carry orientation (lag/tilt, no snap)', Math.abs(sway.yaw) > 0.03 || Math.abs(sway.tiltZ) > 0.02, JSON.stringify(sway));
await page.screenshot({ path: 'screenshots/carrying-free.png' });
await page.evaluate(() => { const g = window.__game; const f = g.frontOf('shelf'); g.teleport(f.x + 1.3, f.z + 0.9, -0.35); });
await page.waitForTimeout(500);
await page.screenshot({ path: 'screenshots/carrying-box.png' });
await page.evaluate(() => { const g = window.__game; const f = g.frontOf('shelf'); g.teleport(f.x, f.z, 0); g.interact(); });
st = await page.evaluate(() => window.__game.state());
check('stock shelf row1 +10 noodles (10/row)', st.stock.noodles === 10 && JSON.stringify(st.furniture.find(f=>f.type==='shelf').rows[0]) === JSON.stringify({product:'noodles',qty:10}), JSON.stringify(st.furniture));

// objective 5: set price
await page.evaluate(() => window.__game.setPrice('noodles', 550));

// more furniture: fridge + produce free-placed, stock milk + plantain
await page.evaluate(() => {
  const g = window.__game;
  g.buyFurniture('fridge'); g.setPlacement(-6, -6.6, 0); g.confirmPlacement();
  g.buyFurniture('produce'); g.setPlacement(3.2, 0.8, -0.3); g.confirmPlacement();
  g.orderStock('milk'); g.orderStock('plantain');
  g.fastForwardDelivery();
});
await page.waitForFunction(() => { window.__game.fastForwardDelivery(); const s=window.__game.state(); return s.delivery.delivered >= 2 && !s.delivery.carrying; }, null, { timeout: 540000 });
for (const id of ['milk', 'plantain']) {
  await page.evaluate((pid) => {
    const g = window.__game; const b = g.boxPos(pid);
    g.teleport(b.x, b.z + 1.3, 3.14); g.interact();
    const f = g.instFront(pid);
    // empty furniture has no product yet: find front via furniture list fallback
    g.teleport(f ? f.x : 0, f ? f.z + 0.4 : 0, 0);
  }, id);
  // if instFront null (unassigned), teleport to known slot front
  await page.evaluate((pid) => {
    const g = window.__game;
    if (!g.instFront(pid)) {
      const f = g.frontOf(pid === 'milk' ? 'fridge' : 'produce');
      g.teleport(f.x, f.z, 0);
    }
    g.interact();
  }, id);
}
st = await page.evaluate(() => window.__game.state());
check('terminal+shelf+fridge+produce placed, milk/plantain stocked',
  st.furniture.length === 4 && st.stock.milk === 10 && st.stock.plantain === 10, JSON.stringify(st.furniture));

// objective 8: open store
await page.evaluate(() => { window.__game.setStoreOpen(true); window.__game.teleport(0, 5.4, 0); });
st = await page.evaluate(() => window.__game.state());
check('store open, objective advanced', st.open && st.objective >= 8, 'objective=' + st.objective);

// customer buys noodles+milk, queues; scan per item; CASH give-change
const moneyBefore = st.money;
await page.evaluate(() => { window.__game.forcePay('cash'); window.__game.spawnCustomer(['noodles', 'milk']); });
await page.waitForFunction(() => window.__game.state().queue >= 1, null, { timeout: 540000 });
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'placing', null, { timeout: 180000 });
st = await page.evaluate(() => window.__game.state());
check('customer themselves placing purchases on conveyor', st.checkout.phase === 'placing' && st.checkout.items === 2, JSON.stringify(st.checkout));
await page.evaluate(() => window.__game.teleport(4.6, 5.6, 0.95));
await page.waitForTimeout(600);
await page.screenshot({ path: 'screenshots/customer-placing-conveyor.png' });
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'scan' && window.__game.state().checkout.placed === 2, null, { timeout: 180000 });
st = await page.evaluate(() => window.__game.state());
check('all purchases placed on conveyor before scanning', st.checkout.placed === 2 && st.checkout.placedFlags.every(Boolean), JSON.stringify(st.checkout));
const posLocal = await page.evaluate(() => window.__game.posLocal());
check('POS terminal OFF conveyor (belt x -1.86..-0.31)', posLocal.x > -0.31 && posLocal.x < 0.1, JSON.stringify(posLocal));
await page.screenshot({ path: 'screenshots/checkout-queue.png' });
await page.evaluate(() => {
  const g = window.__game; const p = g.servePos(); const co = g.state().furniture.find(f => f.type === 'checkout');
  const fx = Math.sin(co.rot), fz = Math.cos(co.rot);
  g.teleport(p.x, p.z, Math.atan2(fx, -fz)); g.player.pitch = -0.18;
});
await page.waitForTimeout(600);
await page.screenshot({ path: 'screenshots/terminal-first-person.png' });
await page.evaluate(() => { window.__game.player.pitch = -0.04; });
const compPt = await page.evaluate(() => window.__game.computerScreen());
await page.mouse.click(compPt.x, compPt.y);
await page.waitForTimeout(700);
st = await page.evaluate(() => window.__game.state());
check('tap computer locks checkout, products ready to tap-scan', st.lockedCheckout === true && st.checkout?.phase === 'scan' && st.checkout.items === 2 && st.checkout.placed === 2, JSON.stringify(st.checkout));
await page.screenshot({ path: 'screenshots/checkout-locked.png' });
// tap SECOND bought item first (any order), exit lock, re-lock, tap first
let itemPt = await page.evaluate(() => window.__game.conveyorScreen(1));
await page.mouse.click(itemPt.x, itemPt.y);
await page.waitForTimeout(400);
st = await page.evaluate(() => window.__game.state());
check('tap bought item scans that exact item', st.checkout?.scanned === 1 && st.checkout.scannedFlags[1] === true && st.checkout.scannedFlags[0] === false, JSON.stringify(st.checkout));
await page.click('#btn-exit-lock');
st = await page.evaluate(() => window.__game.state());
check('exit lock unlocks', st.lockedCheckout === false);
const compPt2 = await page.evaluate(() => window.__game.computerScreen());
await page.mouse.click(compPt2.x, compPt2.y);
await page.waitForTimeout(700);
itemPt = await page.evaluate(() => window.__game.conveyorScreen(0));
await page.mouse.click(itemPt.x, itemPt.y);
await page.waitForTimeout(400);
st = await page.evaluate(() => window.__game.state());
check('scanned both, cash payment panel', st.checkout?.phase === 'pay' && st.checkout.method === 'cash', JSON.stringify(st.checkout));
await page.waitForTimeout(500);
await page.screenshot({ path: 'screenshots/give-change.png' });
// wrong change rejected
const owed = st.checkout.received - st.checkout.total;
await page.evaluate(() => { window.__game.giveDenom(50); window.__game.confirmPayment(); });
await page.waitForTimeout(400);
st = await page.evaluate(() => window.__game.state());
check('wrong change rejected, panel stays', st.checkout?.phase === 'pay');
// exact change succeeds (clear then build owed from denoms)
await page.evaluate((owedAmt) => {
  const g = window.__game;
  document.getElementById('pay-clear').click();
  let left = owedAmt;
  for (const d of [1000, 500, 200, 100, 50]) while (left >= d) { g.giveDenom(d); left -= d; }
  g.confirmPayment();
}, owed);
await page.waitForTimeout(600);
st = await page.evaluate(() => window.__game.state());
check('exact change succeeds, money up, served, lock exited', !st.checkout && !st.lockedCheckout && st.served >= 1 && st.money > moneyBefore,
  `money ${moneyBefore}->${st.money} owed=${owed}`);

// POS path
await page.evaluate(() => { window.__game.forcePay('pos'); window.__game.spawnCustomer(['plantain']); });
await page.waitForFunction(() => window.__game.state().queue >= 1, null, { timeout: 540000 });
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'scan', null, { timeout: 180000 });
await page.evaluate(() => { const g = window.__game; const p = g.servePos(); g.teleport(p.x, p.z, 0); g.interact(); });
st = await page.evaluate(() => window.__game.state());
check('POS checkout: customer placed items, scan/pay phase', ['scan','pay'].includes(st.checkout?.phase) && st.checkout.placed === st.checkout.items, JSON.stringify(st.checkout));
// scan every item (basket size must not be assumed) until payment phase
for (let i = 0; i < 10 && st.checkout?.phase === 'scan'; i++) {
  await page.evaluate(() => window.__game.interact());
  st = await page.evaluate(() => window.__game.state());
}
check('POS payment phase', st.checkout?.phase === 'pay' && st.checkout?.method === 'pos', JSON.stringify(st.checkout));
await page.evaluate(() => window.__game.confirmPayment());
await page.waitForFunction(() => !window.__game.state().checkout, null, { timeout: 90000 });
st = await page.evaluate(() => window.__game.state());
check('POS payment completes', st.served >= 2);

// overpriced refusal
const lostBefore = st.lost;
await page.evaluate(() => { window.__game.setPrice('plantain', 2000); window.__game.spawnCustomer(['plantain']); });
await page.waitForFunction((n) => window.__game.state().lost > n, lostBefore, { timeout: 540000 });
check('overpriced product refused', true);
await page.evaluate(() => window.__game.setPrice('plantain', 500));

// aisle view with stocked shelves
await page.evaluate(() => { window.__game.spawnCustomer(['noodles']); window.__game.teleport(1.5, 5.4, -0.25); });
await page.waitForTimeout(1800);
await page.screenshot({ path: 'screenshots/gameplay-aisle.png' });

// generator + fuel are NOT free: buy both, money deducted
const genBuy = await page.evaluate(() => {
  const g = window.__game;
  const before = g.state().money;
  const noFuelYet = g.buyFuel(); // no gen yet -> refused
  g.G.money += 30000; // QA top-up so the economy path can run
  const boughtGen = g.buyGenerator();
  const afterGen = g.state();
  const boughtFuel = g.buyFuel();
  const afterFuel = g.state();
  return { before, noFuelYet, boughtGen, boughtFuel,
    genCost: before + 30000 - afterGen.money, fuelCost: afterGen.money - afterFuel.money,
    fuel: afterFuel.fuel, genOwned: afterFuel.genOwned };
});
check('gen + fuel bought with money (not free)', genBuy.noFuelYet === false && genBuy.boughtGen && genBuy.boughtFuel
  && genBuy.genCost === 15000 && genBuy.fuelCost === 4000 && genBuy.fuel === 5 && genBuy.genOwned,
  JSON.stringify(genBuy));

// NEPA daylight (gen optional) -> fridge warming -> evening dark (gen needed)
await page.evaluate(() => { const g = window.__game; g.setHour(13); g.triggerNepa(); g.teleport(0, 4.5, 0); });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/nepa-daylight.png' });
st = await page.evaluate(() => window.__game.state());
check('daytime NEPA: power out but NOT dark (daylight, gen optional)',
  st.powerOut === true && st.dark === false && st.genOn === false, JSON.stringify({hour:st.hour,powerOut:st.powerOut,dark:st.dark}));
const milkBefore = st.stock.milk;
await page.evaluate(() => { window.__game.G.fridgeWarmT = 79.5; });
await page.waitForFunction((n) => window.__game.state().stock.milk < n, milkBefore, { timeout: 90000 });
check('fridge spoils a little if outage drags (gen pressure, not forced)', true, `milk ${milkBefore}->` + (await page.evaluate(() => window.__game.state().stock.milk)));
await page.evaluate(() => { const g = window.__game; const gen = g.genPos(); g.teleport(gen.x, gen.z + 2.2, 0); g.player.pitch = -0.12; });
await page.waitForTimeout(600);
await page.screenshot({ path: 'screenshots/generator-outside.png' });
await page.evaluate(() => { const g = window.__game; const gen = g.genPos(); g.player.pitch = -0.04; g.teleport(gen.x, gen.z + 1.6, 0); g.interact(); });
await page.waitForFunction(() => window.__game.state().genOn, null, { timeout: 90000 });
check('outside generator starts in daytime (fridge safe)', true);
// evening: same outage now = dark shop, gen needed
await page.evaluate(() => { const g = window.__game; g.setHour(19); g.triggerNepa(); g.teleport(0, 4.5, 0); });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/nepa-dark.png' });
st = await page.evaluate(() => window.__game.state());
check('evening NEPA: dark shop', st.powerOut === true && st.dark === true, JSON.stringify({hour:st.hour,dark:st.dark}));
await page.evaluate(() => { const g = window.__game; const gen = g.genPos(); g.teleport(gen.x, gen.z + 1.6, 0); g.interact(); });
await page.waitForFunction(() => window.__game.state().genOn && !window.__game.state().dark, null, { timeout: 90000 });
check('outside generator restores evening light', true);
// fuel burns while running; empty tank stops the gen; refuel costs money
const fuelBefore = (await page.evaluate(() => window.__game.state())).fuel;
await page.waitForTimeout(2500);
const fuelAfter = (await page.evaluate(() => window.__game.state())).fuel;
check('fuel burns while gen runs', fuelAfter < fuelBefore, `${fuelBefore}->${fuelAfter}`);
await page.evaluate(() => { window.__game.G.fuel = 0.01; });
await page.waitForFunction(() => !window.__game.state().genOn && window.__game.state().dark, null, { timeout: 90000 });
check('empty tank stops gen, dark returns', true);
const refuel = await page.evaluate(() => {
  const g = window.__game; const m0 = g.state().money;
  const ok = g.buyFuel();
  return { ok, cost: m0 - g.state().money, fuel: g.state().fuel };
});
check('refuel buys 5L for ₦4,000', refuel.ok && refuel.cost === 4000 && refuel.fuel === 5, JSON.stringify(refuel));
await page.evaluate(() => { const g = window.__game; const gen = g.genPos(); g.teleport(gen.x, gen.z + 1.6, 0); g.interact(); });
await page.waitForFunction(() => window.__game.state().genOn && !window.__game.state().dark, null, { timeout: 90000 });
check('gen restarts after refuel', true);

// multi-product shelf rows (10/row), finished row reuse, rearrange
await page.evaluate(() => { const g = window.__game; g.G.money += 40000; g.orderStock('garri'); g.orderStock('sausage'); g.fastForwardDelivery(); });
await page.waitForFunction(() => { const s = window.__game.state(); return s.boxes.includes('garri') && s.boxes.includes('sausage') && !s.delivery.carrying; }, null, { timeout: 270000 });
for (const pid of ['garri', 'sausage']) {
  await page.evaluate((id) => {
    const g = window.__game; const b = g.boxPos(id);
    g.teleport(b.x, b.z + 1.3, 3.14); g.interact();
    const f = g.frontOf('shelf'); g.teleport(f.x, f.z, 0); g.interact();
  }, pid);
}
st = await page.evaluate(() => window.__game.state());
const shelfRows = st.furniture.find(f => f.type === 'shelf').rows;
check('multiple products one shelf, row by row 10 each',
  shelfRows[0].product === 'noodles' && shelfRows[1].product === 'garri' && shelfRows[1].qty === 10 &&
  shelfRows[2].product === 'sausage' && shelfRows[2].qty === 10, JSON.stringify(shelfRows));
await page.evaluate(() => { const g = window.__game; g.teleport(-5, 0.6, 0); g.player.pitch = -0.08; });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/shelf-rows.png' });
// finish garri row -> row frees -> rice uses that row
await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 10; i++) g.takeFromInst('shelf', 'garri'); g.orderStock('rice'); g.fastForwardDelivery(); });
await page.waitForFunction(() => { const s = window.__game.state(); return s.boxes.includes('rice') && !s.delivery.carrying; }, null, { timeout: 270000 });
await page.evaluate(() => {
  const g = window.__game; const b = g.boxPos('rice');
  g.teleport(b.x, b.z + 1.3, 3.14); g.interact();
  const f = g.frontOf('shelf'); g.teleport(f.x, f.z, 0); g.interact();
});
st = await page.evaluate(() => window.__game.state());
const rowsAfter = st.furniture.find(f => f.type === 'shelf').rows;
check('finished product row reused by another product (rice x4)',
  rowsAfter[1].product === 'rice' && rowsAfter[1].qty === 4 && st.stock.garri === 0, JSON.stringify(rowsAfter));
// rearrange shelf after placing, stock preserved; cancel fridge move
const furnCount = st.furniture.length;
const rearr = await page.evaluate(() => {
  const g = window.__game;
  const started = g.startRearrange('shelf');
  const valid = g.setPlacement(-5, 2.6, -0.2);
  g.confirmPlacement();
  const after = g.state();
  const shelf = after.furniture.find(f => f.type === 'shelf');
  const cancelStarted = g.startRearrange('fridge');
  g.setPlacement(-2, -6.6, 0);
  g.cancelPlacement(false);
  const fridge = g.state().furniture.find(f => f.type === 'fridge');
  return { started, valid, shelf, count: after.furniture.length, cancelStarted, fridge };
});
check('rearrange shelf move/rotate, stock rows preserved',
  rearr.started && rearr.valid && rearr.count === furnCount && Math.abs(rearr.shelf.z - 2.6) < 0.01 &&
  rearr.shelf.rows[1].product === 'rice' && rearr.shelf.rows[2].qty === 10, JSON.stringify(rearr));
check('cancel rearrange returns furniture untouched',
  rearr.cancelStarted && Math.abs(rearr.fridge.x + 6) < 0.01 && Math.abs(rearr.fridge.z + 6.6) < 0.01, JSON.stringify(rearr.fridge));
await page.evaluate(() => { const g = window.__game; g.teleport(-5, 5.6, 0); g.player.pitch = -0.08; });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/shelf-rearranged.png' });
await page.evaluate(() => { window.__game.player.pitch = -0.04; });

// long-press / hold shelf -> move menu (desktop mouse), drag cancels hold
await page.evaluate(() => { const g = window.__game; g.teleport(-5, 5.6, 0); g.player.pitch = -0.08; });
await page.waitForTimeout(600);
let shelfPt = await page.evaluate(() => window.__game.furnitureScreen('shelf'));
await page.mouse.move(shelfPt.x, shelfPt.y);
await page.mouse.down();
await page.waitForTimeout(300);
await page.screenshot({ path: 'screenshots/long-press-hold.png' });
await page.waitForTimeout(500);
st = await page.evaluate(() => window.__game.state());
const menuVisible = await page.evaluate(() => !document.getElementById('furniture-menu').classList.contains('hidden'));
check('long-press hold shelf opens move menu', st.furnitureMenu === 'shelf' && menuVisible, JSON.stringify({ pt: shelfPt, menu: st.furnitureMenu }));
await page.screenshot({ path: 'screenshots/long-press-move-menu.png' });
await page.mouse.up();
await page.click('#furniture-menu-move');
st = await page.evaluate(() => window.__game.state());
check('move menu starts rearrange (stock preserved)', st.placing === 'shelf' && st.placingMoving === true && st.furniture.find(f=>f.type==='shelf').rows[1].product === 'rice', JSON.stringify(st.placing));
await page.click('#place-cancel');
st = await page.evaluate(() => window.__game.state());
check('cancel long-press rearrange returns shelf untouched', !st.placing && Math.abs(st.furniture.find(f=>f.type==='shelf').z - 2.6) < 0.01);
// dragging to look must cancel a hold (no menu)
shelfPt = await page.evaluate(() => window.__game.furnitureScreen('shelf'));
await page.evaluate((pt) => {
  const canvas = document.querySelector('#app canvas');
  const base = { pointerId: 91, pointerType: 'mouse', isPrimary: true, button: 0, bubbles: true };
  canvas.dispatchEvent(new PointerEvent('pointerdown', { ...base, clientX: pt.x, clientY: pt.y }));
  canvas.dispatchEvent(new PointerEvent('pointermove', { ...base, clientX: pt.x + 90, clientY: pt.y }));
  canvas.dispatchEvent(new PointerEvent('pointerup', { ...base, clientX: pt.x + 90, clientY: pt.y }));
}, shelfPt);
await page.waitForTimeout(700);
st = await page.evaluate(() => window.__game.state());
check('drag-look cancels long-press (no menu)', st.furnitureMenu === null && !st.placing, JSON.stringify(st.furnitureMenu));
await page.evaluate(() => { window.__game.player.pitch = -0.04; });

// WASD movement
await page.evaluate(() => window.__game.teleport(0, 6.2, 0));
await page.keyboard.down('w'); await page.waitForTimeout(1200); await page.keyboard.up('w');
st = await page.evaluate(() => window.__game.state());
check('WASD moves forward (north)', st.player.z < 6.0, JSON.stringify(st.player));

// day summary -> next day (furniture persists)
await page.evaluate(() => window.__game.endDay());
await page.waitForTimeout(500);
await page.screenshot({ path: 'screenshots/day-summary.png' });
const dayBefore = (await page.evaluate(() => window.__game.state())).day;
await page.evaluate(() => window.__game.startNextDay());
st = await page.evaluate(() => window.__game.state());
check('next day, furniture persists', st.day === dayBefore + 1 && st.furniture.length === 4);

// customers WALK in calmly (not run) and use realistic human bodies
await page.evaluate(() => { const g = window.__game; g.setCustSpeed(1); g.setStoreOpen(true); g.teleport(0, 9.0, 3.14); for (let i=0;i<4;i++) g.spawnCustomer(['noodles']); });
await page.waitForTimeout(2600);
let cust = await page.evaluate(() => window.__game.customerStates());
await page.screenshot({ path: 'screenshots/customers-variety.png' });
check('customers walk calmly, realistic human bodies, walk pose not Run',
  cust.length >= 4 && new Set(cust.map(c=>c.model)).size >= 3 && cust.every(c => c.model.startsWith('human-')) &&
  cust.every(c => c.speed <= 1.35) && cust.some(c => /walk/i.test(c.clipName)) && cust.every(c => !/run/i.test(c.clipName)),
  JSON.stringify(cust));
await page.evaluate(() => window.__game.setCustSpeed(20));

// mobile viewport + touch controls
const mctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); // landscape only
const mpage = await mctx.newPage();
mpage.on('console', (m) => { if (m.type() === 'error') errors.push('mobile: ' + m.text()); });
mpage.on('pageerror', (e) => errors.push('mobile: ' + String(e)));
await mpage.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
await mpage.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 540000 });
await mpage.evaluate(() => {
  const g = window.__game; g.start();
  g.buyFurniture('checkout'); g.setPlacement(5.4, 4.6, -0.5); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-5, -2.5, 0.35); g.confirmPlacement();
  g.teleport(0, 5.6, 0);
});
await mpage.waitForTimeout(2000);
const joyVisible = await mpage.evaluate(() => getComputedStyle(document.getElementById('joystick')).display !== 'none');
const handVisible = await mpage.evaluate(() => getComputedStyle(document.getElementById('btn-interact')).display !== 'none');
const gateVisible = await mpage.evaluate(() => window.__game.orientation().gateVisible);
check('mobile landscape joystick + big hand button visible, no rotate gate', joyVisible && handVisible && !gateVisible);
await mpage.screenshot({ path: 'screenshots/mobile.png' });

const handReady = await page.evaluate(() => window.__game.state().handReady);
check('real hand model loaded (reach/grip)', handReady === true);
check('zero console errors', errors.length === 0, errors.join(' | ').slice(0, 500));
console.log(results.join('\n'));
await browser.close();
