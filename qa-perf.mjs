// Perf profile + low-end simulation. Run preview first: npm run preview
// Scenes: title, empty store, stocked+customers, street/city, evening.
// Low-end: mobile viewport DPR 2.625 (720p budget Android), CPU throttle 4x via CDP,
// deviceMemory/hardwareConcurrency spoofed low. SwiftShader = software GPU, so absolute
// FPS is a floor, not phone proof; draw calls/tris/texture memory are the real signal.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--enable-precise-memory-info'] });
const errors = [];
const results = [];
const check = (name, ok, extra = '') => { const line = `${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`; results.push(line); console.log(line); if (!ok) process.exitCode = 1; };

async function sample(page, label, ms = 3000) {
  const r = await page.evaluate(async (dur) => {
    const frames = [];
    await new Promise((res) => {
      let last = performance.now(); const end = last + dur;
      const step = (t) => { frames.push(t - last); last = t; if (t < end) requestAnimationFrame(step); else res(); };
      requestAnimationFrame(step);
    });
    frames.shift();
    frames.sort((a, b) => a - b);
    const avg = frames.reduce((s, f) => s + f, 0) / frames.length;
    const p95 = frames[Math.floor(frames.length * 0.95)] || avg;
    const info = window.__game.renderInfo();
    const mem = performance.memory ? {
      jsHeapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1),
      jsHeapTotalMB: +(performance.memory.totalJSHeapSize / 1048576).toFixed(1),
    } : {};
    return { fpsAvg: +(1000 / avg).toFixed(1), fpsP95: +(1000 / p95).toFixed(1), frames: frames.length, ...info, ...mem };
  }, ms);
  console.log(`PERF ${label}: ${JSON.stringify(r)}`);
  return r;
}

// ---------- desktop baseline ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  const t0 = Date.now();
  await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 90000 });
  console.log(`PERF load-to-modelsReady desktop: ${Date.now() - t0}ms`);
  await page.waitForTimeout(1500);
  const title = await sample(page, 'desktop title orbit (street+city+traffic)');
  check('title draw calls sane (<400)', title.calls < 400, `calls=${title.calls} tris=${title.tris}`);

  await page.evaluate(() => { window.__game.start(); window.__game.setAmbient(false); });
  await page.waitForTimeout(800);
  await sample(page, 'desktop empty store interior');

  // busy store: furniture placed, open, 4 customers inside (no truck wait:
  // delivery-person carry is covered by qa-truck; here we profile render load)
  await page.evaluate(() => {
    const g = window.__game;
    g.buyFurniture('checkout'); g.setPlacement(5.4, 4.6, -0.5); g.confirmPlacement();
    g.buyFurniture('shelf'); g.setPlacement(-5, -2.5, 0.35); g.confirmPlacement();
    g.buyFurniture('fridge'); g.setPlacement(-6, -6.6, 0); g.confirmPlacement();
    g.buyFurniture('produce'); g.setPlacement(3.2, 0.8, -0.3); g.confirmPlacement();
    g.setStoreOpen(true); g.setCustSpeed(3);
    g.spawnCustomer(['noodles']); g.spawnCustomer(['milk']); g.spawnCustomer(['garri']); g.spawnCustomer(['plantain']);
    g.teleport(0, 6.2, 0);
  });
  await page.waitForTimeout(2500);
  const busy = await sample(page, 'desktop stocked store + 4 customers');
  check('busy store draw calls sane (<500)', busy.calls < 500, `calls=${busy.calls} tris=${busy.tris}`);
  await page.screenshot({ path: 'screenshots/perf-busy-store.png' });

  // street view: traffic + construction + houses
  await page.evaluate(() => { const g = window.__game; g.cityCompleteNext('house'); g.teleport(6.5, 13.5, 3.14); g.player.pitch = 0.05; });
  await page.waitForTimeout(1200);
  const street = await sample(page, 'desktop street traffic+city');
  check('street draw calls sane (<500)', street.calls < 500, `calls=${street.calls} tris=${street.tris}`);
  await page.screenshot({ path: 'screenshots/perf-street.png' });

  // evening: headlights + interior lights
  await page.evaluate(() => { window.__game.setHour(19.5); });
  await page.waitForTimeout(1200);
  await sample(page, 'desktop evening street');
  await page.screenshot({ path: 'screenshots/perf-evening.png' });
  await ctx.close();
}

// ---------- low-end phone simulation ----------
{
  const ctx = await browser.newContext({
    viewport: { width: 844, height: 390 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 12; SM-A125F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
  });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 });
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
  });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const t0 = Date.now();
  await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });
  console.log(`PERF load-to-modelsReady low-end sim (4x CPU): ${Date.now() - t0}ms`);
  const boot = await page.evaluate(() => window.__game.renderInfo());
  console.log(`PERF low-end boot renderInfo: ${JSON.stringify(boot)}`);
  check('low-end starts at reduced pixel ratio (<=1.25)', boot.pixelRatio <= 1.25, `pr=${boot.pixelRatio}`);
  await page.evaluate(() => { window.__game.start(); });
  await page.waitForTimeout(1000);
  const low1 = await sample(page, 'low-end sim store (first 4s)');
  // give adaptive quality time to step down under load
  await page.waitForTimeout(7000);
  const low2 = await sample(page, 'low-end sim store (after adapt window)');
  check('adaptive quality engaged or fps ok', low2.qualityLevel > 0 || low2.fpsAvg >= 24,
    `level=${low2.qualityLevel} pr=${low2.pixelRatio} fps=${low2.fpsAvg} (swiftshader floor)`);
  await page.screenshot({ path: 'screenshots/perf-lowend.png' });
  const st = await page.evaluate(() => window.__game.state());
  check('low-end sim still playing, no crash', st.mode === 'playing', `mode=${st.mode}`);
  await ctx.close();
}

check('zero console/page errors across perf run', errors.length === 0, errors.slice(0, 5).join(' | '));
await browser.close();
console.log(results.join('\n'));
