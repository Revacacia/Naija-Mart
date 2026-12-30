// QA Dec30: load freeze — stalled essential GLBs must not lock ENTER STORE
// or freeze controls (Shem: sees whole supermarket, cannot move anything).
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const errors = []; let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name, extra); };
page.on('pageerror', (e) => errors.push(String(e)));
const ev = (f, a) => page.evaluate(f, a);
// Stall the essential human/hand models forever (flaky-network hang).
await page.route('**/models/human-*.glb', () => { /* never respond */ });
await page.route('**/models/hand-*.glb', () => { /* never respond */ });
const t0 = Date.now();
await page.goto(process.env.QA_URL || 'http://localhost:4174/', { waitUntil: 'domcontentloaded' });
await ev(() => localStorage.clear());
let enabledAt = null;
for (let i = 0; i < 40; i++) {
  await page.waitForTimeout(500);
  const en = await ev(() => !document.getElementById('btn-play').disabled).catch(() => false);
  if (en) { enabledAt = (Date.now() - t0) / 1000; break; }
}
ok('ENTER STORE unlocks despite stalled models', enabledAt !== null && enabledAt < 20, enabledAt ? enabledAt.toFixed(1) + 's' : 'never');
await ev(() => document.getElementById('btn-play').click());
await page.waitForTimeout(1200);
await ev(() => document.getElementById('tutorial-skip')?.click());
await page.waitForTimeout(400);
const mode = await ev(() => window.__game.state().mode);
ok('mode playing after enter', mode === 'playing', mode);
const p0 = await ev(() => ({ x: window.__game.player.pos.x, z: window.__game.player.pos.z }));
await page.keyboard.down('KeyW');
await page.waitForTimeout(2500);
await page.keyboard.up('KeyW');
const p1 = await ev(() => ({ x: window.__game.player.pos.x, z: window.__game.player.pos.z }));
ok('keyboard W moves player', Math.hypot(p1.x - p0.x, p1.z - p0.z) > 0.4, JSON.stringify({ p0, p1 }));
// Touch joystick: drag up on left half
const p2 = await ev(() => ({ x: window.__game.player.pos.x, z: window.__game.player.pos.z }));
await page.touchscreen.tap(80, 600).catch(() => {});
await ev(() => {
  const opts = (x, y) => ({ pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: true });
  dispatchEvent(new PointerEvent('pointerdown', opts(80, 620)));
  dispatchEvent(new PointerEvent('pointermove', opts(80, 540)));
});
await page.waitForTimeout(2500);
await ev(() => dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', clientX: 80, clientY: 540, bubbles: true })));
const p3 = await ev(() => ({ x: window.__game.player.pos.x, z: window.__game.player.pos.z }));
const joy = await ev(() => window.__game.controlsState());
ok('touch joystick moves player', Math.hypot(p3.x - p2.x, p3.z - p2.z) > 0.4, JSON.stringify({ p2, p3, joy }));
ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(`\n${pass} PASS / ${fail} FAIL`);
await browser.close();
process.exit(fail ? 1 : 0);
