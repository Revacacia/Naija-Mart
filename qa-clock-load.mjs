// Clock-ratio + first-load profile. Run preview first: npm run preview
// Closed-store slower time is intended by Shem; this QA only MEASURES the
// current ratio (no clock change) and guards first-load cost: playable
// before deferred models/radio, no MP3s in the initial load.
import { chromium } from 'playwright-core';
import { readdirSync, statSync } from 'node:fs';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const results = [];
const check = (name, ok, extra = '') => { const line = `${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`; results.push(line); console.log(line); if (!ok) process.exitCode = 1; };

// static bundle budget
const assetFiles = readdirSync('dist/assets').map((f) => ({ f, bytes: statSync('dist/assets/' + f).size }));
const js = assetFiles.filter((a) => a.f.endsWith('.js')).reduce((s, a) => s + a.bytes, 0);
const css = assetFiles.filter((a) => a.f.endsWith('.css')).reduce((s, a) => s + a.bytes, 0);
console.log(`LOAD bundle: js=${js} css=${css} files=${assetFiles.map((a) => a.f).join(',')}`);
check('JS bundle under 1020KB (house detail lazy-built, radio streamed late, no new initial assets)', js < 1020000, `js=${js}`);

const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const errors = [];
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 12; SM-A125F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
});
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.addInitScript(() => {
  Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 });
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
  window.__longTasks = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__longTasks.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] }); } catch {}
});
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const requests = [];
page.on('response', async (r) => { try { const b = await r.body().catch(() => null); requests.push({ url: r.url(), bytes: b ? b.length : 0 }); } catch {} });

const t0 = Date.now();
await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
const domMs = Date.now() - t0;
await page.waitForFunction(() => window.__game?.state().modelsReady && !document.getElementById('btn-play').disabled, null, { timeout: 180000 });
const readyMs = Date.now() - t0;
const initial = requests.filter((r) => r.url.startsWith('http://localhost:4174/') && !r.url.includes('/audio/')); // blob: = embedded GLB textures, already counted in the .glb
const mp3s = requests.filter((r) => r.url.endsWith('.mp3'));
const initialBytes = initial.reduce((s, r) => s + r.bytes, 0);
const longTasks = await page.evaluate(() => window.__longTasks || []);
console.log(`LOAD low-end sim: dom=${domMs}ms ready=${readyMs}ms initialBytes=${initialBytes} requests=${requests.length} mp3s=${mp3s.length} longTasks=${JSON.stringify(longTasks)}`);
for (const r of [...requests].sort((a, b) => b.bytes - a.bytes).slice(0, 12)) console.log(`LOAD req ${r.bytes} ${r.url.replace('http://localhost:4174/', '')}`);
check('no radio MP3 in initial load', mp3s.length === 0, `mp3s=${mp3s.length}`);
check('initial transfer under 4.2MB before playable', initialBytes < 4200000, `bytes=${initialBytes}`);
const modelReqs = initial.filter((r) => r.url.endsWith('.glb')).length;
check('playable with only essential models (<=4 GLBs)', modelReqs <= 4, `glbs=${modelReqs}`);

// clock ratio: closed vs open, same scene, ambient off, tutorial finished
await page.evaluate(() => { const g = window.__game; g.start(); g.finishTutorial(); g.setAmbient(false); g.G.open = false; });
await page.waitForTimeout(600);
async function sampleClock(label, ms = 4000) {
  const r = await page.evaluate(async (dur) => {
    const g = window.__game; const startDayT = g.G.dayT; const start = performance.now();
    let frames = 0; let last = start; let maxGap = 0;
    await new Promise((res) => { const step = (t) => { frames++; maxGap = Math.max(maxGap, t - last); last = t; if (t - start < dur) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
    const real = (performance.now() - start) / 1000;
    return { real: +real.toFixed(3), game: +(g.G.dayT - startDayT).toFixed(3), frames, maxGap: Math.round(maxGap), open: g.G.open };
  }, ms);
  console.log(`CLOCK ${label}: ${JSON.stringify(r)} rate=${(r.game / r.real).toFixed(3)} game-sec/real-sec`);
  return r;
}
const closed = await sampleClock('closed');
await page.evaluate(() => { window.__game.G.open = true; });
await page.waitForTimeout(400);
const open = await sampleClock('open');
const ratio = (closed.game / closed.real) / (open.game / open.real);
console.log(`CLOCK closed/open ratio=${ratio.toFixed(3)} (1.000 = same speed; <1 = closed slower)`);
check('clock samples valid', closed.game > 0 && open.game > 0, `closed=${closed.game} open=${open.game}`);
check('closed clock is quarter of open (lag-tolerant)', ratio > 0.16 && ratio < 0.36, `ratio=${ratio.toFixed(3)}`);
const ci = await page.evaluate(() => window.__game.clockInfo());
console.log(`CLOCK info: ${JSON.stringify(ci)} tenth-closed would be ${ci.tenthGameHourRealSec}s/game-hour, ${(ci.tenthGameHourRealSec * 14 / 60).toFixed(0)}min/day`);
check('open rate 0.7 (85.7s/game-hour, 20min day)', ci.openRate === 0.7 && ci.openGameHourRealSec === 85.7, JSON.stringify(ci));
check('closed rate quarter (342.9s/game-hour)', ci.closedRate === 0.175 && ci.closedGameHourRealSec === 342.9, JSON.stringify(ci));
check('zero console/page errors', errors.length === 0, errors.slice(0, 5).join(' | '));
await browser.close();
console.log(results.join('\n'));
