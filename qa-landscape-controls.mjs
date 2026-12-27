// Portrait controls QA (Shem: "control isn't working on vertical view").
// Real touch input via CDP at 390x844: joystick drag starting ON the
// joystick graphic, look drag on the right over HUD overlays, tap ✋.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });
await page.evaluate(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.teleport(0, 5.6, 0); });
await page.waitForTimeout(600);

const cdp = await ctx.newCDPSession(page);
async function touchDrag(x1, y1, x2, y2, holdMs = 900) {
  const pt = (x, y) => [{ x, y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x1, y1) });
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x1 + (x2 - x1) * i / steps, y1 + (y2 - y1) * i / steps) });
    await page.waitForTimeout(40);
  }
  await page.waitForTimeout(holdMs);
  const mid = await page.evaluate(() => ({ c: window.__game.controlsState(), p: window.__game.state().player }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(300);
  return mid;
}

const start = await page.evaluate(() => window.__game.state().player);
// 1) joystick: start touch ON the joystick graphic (bottom-left), push up
const joyBox = await page.evaluate(() => { const r = document.getElementById('joystick').getBoundingClientRect();
  return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; });
const joyMid = await touchDrag(joyBox.cx, joyBox.cy, joyBox.cx, joyBox.cy - 70);
const afterJoy = await page.evaluate(() => window.__game.state().player);
const moved = Math.hypot(afterJoy.x - start.x, afterJoy.z - start.z);

// 2) look: drag right side (over prompt/tutorial overlay zone)
const yawBefore = afterJoy.yaw;
await touchDrag(680, 240, 560, 240, 200);
const afterLook = await page.evaluate(() => window.__game.state().player);
const yawDelta = Math.abs(afterLook.yaw - yawBefore);

// 3) interact ✋: order a box, stand by it, real tap on the button
await page.evaluate(() => { const g = window.__game; g.orderStock('noodles'); g.fastForwardDelivery(); });
await page.waitForFunction(() => { window.__game.fastForwardDelivery();
  return window.__game.state().delivery.delivered >= 1; }, null, { timeout: 240000 });
await page.evaluate(() => { const g = window.__game; const b = g.boxPos('noodles');
  if (b) g.teleport(b.x, b.z + 1.3, 3.14); });
await page.waitForTimeout(500);
const btnBox = await page.evaluate(() => { const r = document.getElementById('btn-interact').getBoundingClientRect();
  return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; });
await page.touchscreen.tap(btnBox.cx, btnBox.cy);
await page.waitForTimeout(600);
const carrying = await page.evaluate(() => window.__game.state().carrying);
await page.screenshot({ path: 'screenshots/landscape-controls.png' });

console.log(JSON.stringify({ joyBox, joyMid, start, afterJoy, moved: +moved.toFixed(2),
  yawDelta: +yawDelta.toFixed(2), carrying, errors }));
const ok = joyMid.c.joyActive && moved > 0.4 && yawDelta > 0.15 && !!carrying && errors.length === 0;
console.log(ok ? 'PASS landscape controls: joystick moves, drag looks, ✋ interacts, zero errors' : 'FAIL landscape controls');
if (!ok) process.exitCode = 1;
await browser.close();
