// Controls-everywhere + customer baskets QA.
// "Someone said control isn't working" (unknown device) + "customers
// carry baskets not boxes". Real touch (CDP) portrait/landscape/small,
// desktop keyboard+mouse, panel-open movement, stuck-contact recovery,
// touch-fallback handler, realistic basket with products inside.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const errors = [];
const results = {};
const check = (name, ok, detail = '') => { results[name] = { ok: !!ok, detail }; if (!ok) console.log('FAIL', name, detail); };

async function startPage(opts) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });
  await page.evaluate(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.teleport(0, 5.6, 0); g.setAmbient(false); });
  await page.waitForTimeout(500);
  return { ctx, page };
}
async function touchDrag(ctx, page, x1, y1, x2, y2, holdMs = 800) {
  const cdp = await ctx.newCDPSession(page);
  const pt = (x, y) => [{ x, y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x1, y1) });
  for (let i = 1; i <= 10; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x1 + (x2 - x1) * i / 10, y1 + (y2 - y1) * i / 10) });
    await page.waitForTimeout(35);
  }
  await page.waitForTimeout(holdMs);
  const mid = await page.evaluate(() => ({ c: window.__game.controlsState(), p: window.__game.state().player }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(250);
  return mid;
}
const player = (page) => page.evaluate(() => window.__game.state().player);
const movedDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- portrait phone 390x844: joystick, look, panel-open, stuck, fallback, basket
{
  const { ctx, page } = await startPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const joyBox = await page.evaluate(() => { const r = document.getElementById('joystick').getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width }; });
  check('portrait joystick visible', joyBox.w > 60, JSON.stringify(joyBox));
  let before = await player(page);
  const mid = await touchDrag(ctx, page, joyBox.cx, joyBox.cy, joyBox.cx, joyBox.cy - 70);
  check('portrait joystick moves', mid.c.joyActive && movedDist(before, await player(page)) > 0.4, JSON.stringify(mid.c));
  before = await player(page);
  await touchDrag(ctx, page, 300, 560, 180, 560, 200);
  check('portrait look drag', Math.abs((await player(page)).yaw - before.yaw) > 0.15);
  // movement while BUILD panel open
  await page.evaluate(() => window.__game.teleport(0, 5.6, 0));
  const buildBox = await page.evaluate(() => { const r = document.getElementById('btn-build').getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; });
  await page.touchscreen.tap(buildBox.cx, buildBox.cy);
  await page.waitForTimeout(400);
  const panelOpen = await page.evaluate(() => window.__game.controlsState().panelOpen);
  before = await player(page);
  await touchDrag(ctx, page, joyBox.cx, joyBox.cy, joyBox.cx, joyBox.cy - 70, 700);
  check('portrait move with panel open', panelOpen && movedDist(before, await player(page)) > 0.3, 'panelOpen=' + panelOpen);
  await page.evaluate(() => document.getElementById('panel-close').click());
  // stuck-contact recovery: look contact, blur, then a fresh look must work
  await page.evaluate(() => { const g = window.__game;
    g.simulateControl('down', 9, 300, 500); g.simulateControl('move', 9, 260, 500);
    window.dispatchEvent(new Event('blur')); });
  const afterBlur = await page.evaluate(() => window.__game.controlsState());
  before = await player(page);
  await touchDrag(ctx, page, 300, 560, 190, 560, 200);
  check('stuck recovery after blur', !afterBlur.lookActive && !afterBlur.joyActive &&
    Math.abs((await player(page)).yaw - before.yaw) > 0.12, JSON.stringify(afterBlur));
  // touch-fallback handler path (no-PointerEvent webviews)
  await page.evaluate(() => window.__game.teleport(0, 5.6, 0));
  before = await player(page);
  await page.evaluate(() => { const g = window.__game;
    g.simulateControl('down', 3, 80, 700); g.simulateControl('move', 3, 80, 635); });
  await page.waitForTimeout(900);
  const simMid = await page.evaluate(() => window.__game.controlsState());
  await page.evaluate(() => window.__game.simulateControl('up', 3));
  check('touch fallback joystick', simMid.joyActive && movedDist(before, await player(page)) > 0.3, JSON.stringify(simMid));
  // basket: spawn customer, give items, face player, screenshot
  await page.evaluate(() => { const g = window.__game;
    g.teleport(0, 5.6, 0); g.spawnCustomer(['noodles', 'milk', 'bread', 'plantain']);
    g.giveBasketItems(['noodles', 'milk', 'bread', 'plantain']);
    const c = g.G.customers[0]; c.state = 'queue'; c.path = [];
    c.pos.set(-0.25, 0, 2.9); c.obj.rotation.y = 0.35; });
  await page.waitForTimeout(700);
  const basket = await page.evaluate(() => {
    const g = window.__game, c = g.G.customers[0];
    const grip = c.basketMesh.getWorldPosition(c.obj.position.clone()); grip.y += 0.52;
    const hand = (n) => { const b = c.bones[n]; if (!b) return null;
      const v = b.getWorldPosition(c.obj.position.clone());
      return +Math.hypot(v.x - grip.x, v.y - grip.y, v.z - grip.z).toFixed(2); };
    return { info: g.basketInfo(), state: g.customerStates()[0],
      leftHandToGrip: hand('Bip01LHand'), rightHandToGrip: hand('Bip01RHand') };
  });
  check('basket visible with products', basket.info.visible && basket.info.contents === 4, JSON.stringify(basket.info));
  check('basket is slatted not a box', basket.info.slats > 40 && basket.info.meshes >= 8, JSON.stringify(basket.info));
  results.basketHands = basket;
  await page.screenshot({ path: 'screenshots/customer-basket.png' });
  await page.screenshot({ path: 'screenshots/controls-portrait.png' });
  await ctx.close();
}
// ---------- landscape phone 844x390 + small landscape 667x320
for (const [name, w, h] of [['landscape', 844, 390], ['small-landscape', 667, 320]]) {
  const { ctx, page } = await startPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  const joyBox = await page.evaluate(() => { const r = document.getElementById('joystick').getBoundingClientRect();
    const b = document.getElementById('btn-interact').getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, joyW: r.width, btnW: b.width }; });
  check(name + ' controls visible', joyBox.joyW > 60 && joyBox.btnW > 50, JSON.stringify(joyBox));
  const before = await player(page);
  const mid = await touchDrag(ctx, page, joyBox.cx, joyBox.cy, joyBox.cx, joyBox.cy - 60, 700);
  const afterJoy = await player(page);
  await touchDrag(ctx, page, w * 0.8, h * 0.6, w * 0.8 - 110, h * 0.6, 200);
  check(name + ' joystick+look', mid.c.joyActive && movedDist(before, afterJoy) > 0.35 &&
    Math.abs((await player(page)).yaw - afterJoy.yaw) > 0.12, JSON.stringify(mid.c));
  if (name === 'landscape') await page.screenshot({ path: 'screenshots/controls-landscape.png' });
  await ctx.close();
}
// ---------- desktop: WASD + mouse drag look
{
  const { ctx, page } = await startPage({ viewport: { width: 1280, height: 800 } });
  const before = await player(page);
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1600);
  await page.keyboard.up('KeyW');
  const afterKeys = await player(page);
  await page.mouse.move(800, 400); await page.mouse.down();
  await page.mouse.move(620, 400, { steps: 10 }); await page.mouse.up();
  await page.waitForTimeout(300);
  check('desktop WASD + mouse look', movedDist(before, afterKeys) > 0.25 &&
    Math.abs((await player(page)).yaw - afterKeys.yaw) > 0.2,
    JSON.stringify({ before, afterKeys }));
  await ctx.close();
}
check('zero console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(JSON.stringify(results, null, 1));
const ok = Object.values(results).every((r) => r.ok !== false);
console.log(ok ? 'PASS controls everywhere + baskets' : 'FAIL controls/baskets');
if (!ok) process.exitCode = 1;
await browser.close();
