// Full phone-sized playtest: portrait 390x844 + landscape 844x390,
// low-end profile (?lowend=1, DPR 2, CPU throttle 2x for perf sample).
// Core loop: controls, HUD overlap, checkout (cash), customers/baskets,
// home/bus, competitor, radio segment change, continuity reload, perf.
// Run preview first: npm run preview
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox',
         '--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info'] });
const errors = []; const results = [];
const check = (n, ok, x = '') => { const l = `${ok ? 'PASS' : 'FAIL'} ${n} ${x}`; results.push(l); console.log(l); if (!ok) process.exitCode = 1; };
const net = { req: 0, bytes: 0, mp3: 0, glb: 0, mp3Urls: [] };

const ctx = await browser.newContext({ viewport: { width: 390, height: 844 },
  hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.addInitScript(() => { window.__errStacks = [];
  const orig = console.error.bind(console);
  console.error = (...a) => { window.__errStacks.push(a.map(x => x?.stack || String(x)).join(' | ')); orig(...a); }; });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text() + ' @' + JSON.stringify(m.location())); });
page.on('pageerror', e => errors.push(String(e.stack || e)));
page.on('response', r => {
  net.req++;
  const len = +(r.headers()['content-length'] || 0); net.bytes += len;
  if (r.url().endsWith('.mp3')) { net.mp3++; net.mp3Urls.push(r.url().split('/').pop()); }
  if (r.url().endsWith('.glb')) net.glb++;
});
const ev = (fn, arg) => page.evaluate(fn, arg);

const t0 = Date.now();
await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
const loadMs = Date.now() - t0;
console.log(`LOAD modelsReady ${loadMs}ms net=${JSON.stringify(net)}`);
check('no radio mp3 downloaded before radio bought', net.mp3 === 0, `mp3=${net.mp3}`);
check('low-end tier active', await ev(() => window.__game.renderInfo().lowEnd === true));

// HUD geometry audit (portrait, then landscape after resize)
async function hudAudit(label) {
  return ev(() => {
    const ids = ['hud-left', 'money-chip', 'hud-actions', 'joystick', 'btn-interact',
      'btn-sprint', 'prompt', 'tutorial', 'radio-chip', 'carrying', 'toasts', 'pay-card', 'panel'];
    const boxes = {};
    for (const id of ids) {
      const el = document.getElementById(id); if (!el) continue;
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || r.width === 0) continue;
      boxes[id] = { x: +r.x.toFixed(0), y: +r.y.toFixed(0), w: +r.width.toFixed(0), h: +r.height.toFixed(0) };
    }
    const overlaps = [];
    const keys = Object.keys(boxes).filter(k => !['toasts', 'pay-card', 'panel'].includes(k));
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
      const a = boxes[keys[i]], b = boxes[keys[j]];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 4 && oy > 4) overlaps.push(`${keys[i]}~${keys[j]} ${ox}x${oy}`);
    }
    const off = Object.entries(boxes).filter(([, b]) =>
      b.x < -2 || b.y < -2 || b.x + b.w > innerWidth + 2 || b.y + b.h > innerHeight + 2)
      .map(([k]) => k);
    return { vw: innerWidth, vh: innerHeight, boxes, overlaps, off };
  }).then(r => { console.log(`HUD ${label}`, JSON.stringify(r)); return r; });
}

await ev(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); g.teleport(0, 5.6, 0); });
await page.waitForTimeout(900);
const hudP = await hudAudit('portrait');
check('portrait HUD on-screen', hudP.off.length === 0, hudP.off.join(','));
check('portrait touch controls visible', !!hudP.boxes.joystick && !!hudP.boxes['btn-interact'] && !!hudP.boxes['btn-sprint']);
await page.screenshot({ path: 'screenshots/playtest-portrait.png' });

// real touch: joystick drag moves player, right-side drag looks
const cdp = await ctx.newCDPSession(page);
async function touchDrag(x1, y1, x2, y2, holdMs = 700) {
  const pt = (x, y) => [{ x, y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x1, y1) });
  for (let i = 1; i <= 10; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x1 + (x2 - x1) * i / 10, y1 + (y2 - y1) * i / 10) });
    await page.waitForTimeout(35);
  }
  await page.waitForTimeout(holdMs);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(250);
}
const p0 = await ev(() => window.__game.state().player);
const joy = hudP.boxes.joystick;
await touchDrag(joy.x + joy.w / 2, joy.y + joy.h / 2, joy.x + joy.w / 2, joy.y + joy.h / 2 - 60);
const p1 = await ev(() => window.__game.state().player);
check('portrait joystick moves player', Math.hypot(p1.x - p0.x, p1.z - p0.z) > 0.3, JSON.stringify({ p0, p1 }));
await touchDrag(300, 520, 190, 520, 150);
const p2 = await ev(() => window.__game.state().player);
check('portrait look-drag turns camera', Math.abs(p2.yaw - p1.yaw) > 0.15, `yaw ${p1.yaw}->${p2.yaw}`);

// core loop setup: furniture + stocked rows + open + customers w/ baskets
await ev(() => {
  const g = window.__game; g.G.money += 200000; g.setCustSpeed(8);
  g.buyFurniture('checkout'); g.setPlacement(5.4, 4.6, -0.5); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-5, -2.5, 0.35); g.confirmPlacement();
  g.buyFurniture('fridge'); g.setPlacement(-6, -6.6, 0); g.confirmPlacement();
  const shelf = g.G.furniture.find(f => f.type === 'shelf');
  shelf.rows[0] = { product: 'noodles', qty: 10 }; shelf.rows[1] = { product: 'garri', qty: 10 };
  const fridge = g.G.furniture.find(f => f.type === 'fridge');
  fridge.rows[0] = { product: 'milk', qty: 10 };
  g.setStoreOpen(true); g.forcePay('cash');
  g.spawnCustomer(['noodles', 'garri']); g.spawnCustomer(['milk']); g.spawnCustomer(['noodles']);
  g.teleport(0, 6.2, 0);
});
await page.waitForTimeout(3500);
const cust = await ev(() => window.__game.customerStates());
console.log('CUSTOMERS', JSON.stringify(cust));
check('customers in shop with baskets', cust.length >= 2 && cust.some(c => c.basketVisible), `n=${cust.length}`);
const basket = await ev(() => window.__game.basketInfo());
console.log('BASKET', JSON.stringify(basket));

// checkout: wait for scan phase, lock, scan via helper, cash change, confirm
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'scan', null, { timeout: 180000 });
const moneyBefore = await ev(() => window.__game.state().money);
await ev(() => { const g = window.__game; const p = g.servePos();
  const co = g.state().furniture.find(f => f.type === 'checkout');
  g.teleport(p.x, p.z, Math.atan2(Math.sin(co.rot), -Math.cos(co.rot))); g.player.pitch = -0.42; g.enterCheckoutLock(); });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/playtest-checkout-portrait.png' });
const scan = await ev(() => {
  const g = window.__game; let guard = 0;
  while (g.state().checkout?.phase === 'scan' && guard++ < 12) {
    const i = g.state().checkout.scannedFlags.findIndex(f => !f);
    if (i < 0) break; g.scanItem(i);
  }
  return g.state().checkout;
});
console.log('SCAN', JSON.stringify(scan));
check('checkout scans to pay phase', scan?.phase === 'pay', JSON.stringify(scan));
await page.waitForTimeout(600);
const payHud = await hudAudit('portrait-pay');
check('pay panel on-screen portrait', payHud.off.length === 0, payHud.off.join(','));
await page.screenshot({ path: 'screenshots/playtest-pay-portrait.png' });
await ev(() => { const g = window.__game; const c = g.state().checkout;
  if (c && c.method === 'cash') { let owed = c.received - c.total; // give exact change greedily
    for (const d of [1000, 500, 200, 100, 50, 20, 10]) while (owed >= d) { g.giveDenom(d); owed -= d; } }
  g.confirmPayment(); });
await page.waitForFunction(() => !window.__game.state().checkout, null, { timeout: 30000 });
const afterSale = await ev(() => window.__game.state());
check('cash sale collected', afterSale.served >= 1 && afterSale.money > moneyBefore,
  `${moneyBefore}->${afterSale.money} served=${afterSale.served}`);
await ev(() => window.__game.exitCheckoutLock());

// radio: buy, segment plays, seek-to-end advances segment, channel change
await ev(() => { const g = window.__game; g.buyAsset('radio'); g.teleport(6, 1.6, Math.PI / 2); });
await page.waitForTimeout(2500);
const r1 = await ev(() => window.__game.radioInfo());
console.log('RADIO1', JSON.stringify(r1), 'mp3 net', net.mp3, net.mp3Urls);
check('radio segment playing', !!r1.segment && r1.playing, JSON.stringify(r1));
await ev(() => window.__game.radioSeekEnd());
await page.waitForFunction((prev) => window.__game.radioInfo().segment !== prev, r1.segment, { timeout: 30000 })
  .catch(() => {});
const r2 = await ev(() => window.__game.radioInfo());
console.log('RADIO2 after seek-end', JSON.stringify(r2));
check('radio advances to next segment at end', r2.segment !== r1.segment, `${r1.segment} -> ${r2.segment}`);
await ev(() => window.__game.changeRadioChannel(1));
await page.waitForTimeout(2200);
const r3 = await ev(() => window.__game.radioInfo());
console.log('RADIO3 channel', JSON.stringify(r3));
check('radio channel change', r3.channelIdx !== r1.channelIdx && !!r3.segment, r3.channel);

// competitor + home/bus
await ev(() => window.__game.cityCompleteNext('shop'));
await page.waitForTimeout(1200);
const comp = await ev(() => window.__game.competitorState());
console.log('COMPETITOR', JSON.stringify(comp));
check('competitor open with products', comp.productSlots >= 60 && comp.realProducts >= 60,
  `${comp.productSlots} slots ${comp.realProducts} real`);
await ev(() => { const g = window.__game; g.G.open = false; g.G.shopLock = 'locked'; g.G.carrying = null;
  const b = g.busSignPos(); g.teleport(b.x, b.z - 1.2, 0); });
const rode = await ev(() => window.__game.rideBus(true));
// busT is game-time; dt clamps at low fps, so wait for arrival, not a fixed delay
await page.waitForFunction(() => window.__game.G.atHome, null, { timeout: 60000 }).catch(() => {});
const home = await ev(() => ({ atHome: window.__game.G.atHome, pos: window.__game.state().player }));
console.log('BUS/HOME', JSON.stringify({ rode, home }));
check('bus ride reaches home', home.atHome === true, JSON.stringify(home));
const walkAway = await ev(async () => { const g = window.__game;
  g.teleport(-29.4, -8.2, 1.23); await new Promise(r => setTimeout(r, 900));
  return g.state().player; });
check('can walk away from home spawn after bus', Math.abs(walkAway.z + 8.2) < 0.6, JSON.stringify(walkAway));
await page.screenshot({ path: 'screenshots/playtest-home-portrait.png' });

// landscape resize mid-game: HUD + controls still sane, clock keeps running
await page.setViewportSize({ width: 844, height: 390 });
await page.waitForTimeout(900);
const hudL = await hudAudit('landscape');
check('landscape HUD on-screen', hudL.off.length === 0, hudL.off.join(','));
check('landscape touch controls visible', !!hudL.boxes.joystick && !!hudL.boxes['btn-interact']);
await page.screenshot({ path: 'screenshots/playtest-landscape.png' });

// perf sample: busy-ish scene, CPU throttle 2x (swiftshader floor, not phone proof)
await ev(() => { const g = window.__game; g.teleport(0, 6.2, 0); g.setHour(11); });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 2 });
const perf = await ev(async () => {
  const frames = [];
  await new Promise(res => { let last = performance.now(); const end = last + 3000;
    const step = t => { frames.push(t - last); last = t; if (t < end) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step); });
  frames.shift(); frames.sort((a, b) => a - b);
  const avg = frames.reduce((s, f) => s + f, 0) / frames.length;
  return { fpsAvg: +(1000 / avg).toFixed(1), fpsP95: +(1000 / frames[Math.floor(frames.length * 0.95)]).toFixed(1),
    longFrames: frames.filter(f => f > 100).length, frames: frames.length,
    ...window.__game.renderInfo(),
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null };
});
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
console.log('PERF lowend portrait->landscape swiftshader cpu2x', JSON.stringify(perf));
check('draw calls sane (<500)', perf.calls < 500, `calls=${perf.calls} tris=${perf.tris}`);

// continuity: set exact state incl gen on, reload, resume
await page.setViewportSize({ width: 390, height: 844 });
const before = await ev(() => { const g = window.__game;
  g.G.money = 54321; g.G.day = 6; g.G.dayT = 300; g.G.salesToday = 7777; g.G.servedToday = 9;
  g.G.atHome = true; g.G.shopLock = 'locked'; g.G.open = false;
  g.G.powerOut = true; g.G.genOwned = true; g.G.genPlaced = true; g.G.genPos = { x: -7.2, z: 3.1, rot: 0.4 }; g.G.genOn = true; g.G.fuel = 3.25; g.setPowerProfile('long', [{ start: 240, end: 420 }]);
  g.teleport(-29.4, -8.2, 1.23); g.player.pitch = -0.31; g.saveGame();
  return { money: g.G.money, day: g.G.day, genOn: g.G.genOn, fuel: g.G.fuel }; });
console.log('ERRSTACKS pre-reload', JSON.stringify(await ev(() => window.__errStacks || [])));
await page.goto('http://localhost:4174/?lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => window.__game.start());
await page.waitForTimeout(1200);
const after = await ev(() => { const g = window.__game;
  return { money: g.G.money, day: g.G.day, dayT: Math.round(g.G.dayT), sales: g.G.salesToday,
    served: g.G.servedToday, atHome: g.G.atHome, lock: g.G.shopLock, genOn: g.G.genOn,
    fuel: +g.G.fuel.toFixed(2), pos: g.state().player, pitch: +g.player.pitch.toFixed(2) }; });
console.log('CONTINUITY', JSON.stringify({ before, after }));
check('continuity money/day/sales exact', after.money === 54321 && after.day === 6 && after.sales === 7777 && after.served === 9);
check('continuity home+locked+gen resumed', after.atHome && after.lock === 'locked' && after.genOn && Math.abs(after.fuel - 3.25) < 0.05, JSON.stringify(after));
check('continuity place+camera exact', Math.abs(after.pos.x + 29.4) < 0.05 && Math.abs(after.pos.z + 8.2) < 0.05 && Math.abs(after.pitch + 0.31) < 0.02);
console.log('NET total', JSON.stringify(net));
console.log('ERRSTACKS', JSON.stringify(await ev(() => window.__errStacks || [])));
check('zero console errors', errors.length === 0, errors.join(' | ').slice(0, 500));
console.log(results.join('\n'));
await browser.close();
