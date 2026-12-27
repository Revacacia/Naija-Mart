// Capture real-model face portraits for staff candidate cards.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox',
    '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 },
  hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await page.evaluate(() => {
  const g = window.__game;
  g.start(); g.finishTutorial?.(); g.setAmbient(false); g.G.money += 300000;
  g.buyFurniture('checkout'); g.setPlacement(0, 4.2, 0); g.confirmPlacement();
  g.setStoreOpen(true); g.setHour(9);
});
await page.waitForTimeout(1200);
// Hire one candidate of each model variant, line them up one at a time.
for (let variant = 0; variant < 4; variant++) {
  const hired = await page.evaluate((v) => {
    const g = window.__game;
    const cand = g.staffState().candidates.find(c => c.variant === v)
      || g.G.staff.candidates.find(c => c.variant === v);
    if (!cand) return null;
    const rec = g.hireCandidate(cand.id, 'cashier', 'full');
    return rec ? { name: rec.name, variant: rec.variant } : null;
  }, variant);
  console.log('variant', variant, hired);
  await page.waitForFunction((v) => window.__game.staffActors()
    .some(a => a.rec.variant === v), variant, { timeout: 30000 });
  await page.evaluate((v) => {
    const g = window.__game;
    // park everyone else far away, subject centre-frame facing camera
    for (const a of g.staffActors()) {
      if (a.rec.variant === v) { a.pos.set(-4, 0, 0); a.path = []; a.obj.rotation.y = 0; a.state = 'break'; a.timer = 999; }
      else { a.pos.set(-9, 0, -6); a.path = []; }
    }
    g.teleport(-4, 1.12, 0); g.player.pitch = 0.02; document.getElementById('hud').style.display='none'; document.getElementById('toasts').style.display='none'; document.getElementById('prompt').style.display='none'; document.getElementById('crosshair').style.display='none';
  }, variant);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `screenshots/staff-face-raw-${variant}.png` });
  console.log('SHOT staff-face-raw-' + variant);
}
await browser.close();
