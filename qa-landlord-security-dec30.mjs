// Landlord/security QA (Dec 30): no circling path, calm hands.
// Landlord must approach player and settle; security must reach door
// post and stay (no post flip-flop pacing).
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
let pass = 0, fail = 0; const errors = [];
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); ok ? pass++ : fail++; if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
await page.goto(process.env.QA_URL || 'http://localhost:5173/?reset=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await page.evaluate(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false);
  g.setHour(10); g.setCustSpeed(3); g.teleport(0, 5, Math.PI); g.G.rent.owed = 12500; g.spawnLandlord();
  const cand = g.staffState().candidates[0]; if (cand) g.hireCandidate(cand.id, 'security', 'full'); });
const samples = [];
for (let i = 0; i < 40; i++) {
  await page.waitForTimeout(1000);
  const s = await page.evaluate(() => { const g = window.__game;
    const sec = g.staffState().actors.find(a => a.role === 'security');
    return { ll: g.landlordState(), sec: sec ? { x: sec.x, z: sec.z, task: sec.taskLabel, path: sec.path } : null }; });
  samples.push(s);
  if (i % 8 === 0) console.log(i, JSON.stringify(s));
}
const ll = samples.map(s => s.ll).filter(s => s.x !== undefined);
const last = ll[ll.length - 1];
const distPlayer = Math.hypot(last.x - 0, last.z - 5);
check('landlord reached player area and settled', distPlayer < 2.05, `last=${JSON.stringify(last)} dist=${distPlayer.toFixed(2)}`);
// no circling: movement in final 10 samples is tiny (settled, facing player)
let tailMove = 0; const tail = ll.slice(-10);
for (let i = 1; i < tail.length; i++) tailMove += Math.hypot(tail[i].x - tail[i-1].x, tail[i].z - tail[i-1].z);
check('landlord not circling once arrived (tail movement < 0.6m)', tailMove < 0.6, `tailMove=${tailMove.toFixed(2)}`);
const sec = samples.map(s => s.sec).filter(Boolean);
check('security actor spawned', sec.length > 0, JSON.stringify(sec[sec.length-1] || null));
if (sec.length) {
  const sl = sec[sec.length - 1];
  const dPost = Math.hypot(sl.x - (-1.7), sl.z - 6.55);
  check('security reached door post', dPost < 1.2, `last=${JSON.stringify(sl)} dPost=${dPost.toFixed(2)}`);
  let sTail = 0; const st = sec.slice(-10);
  for (let i = 1; i < st.length; i++) sTail += Math.hypot(st[i].x - st[i-1].x, st[i].z - st[i-1].z);
  check('security not pacing/circling at post (tail < 0.6m)', sTail < 0.6, `tailMove=${sTail.toFixed(2)}`);
}
await page.evaluate(() => { const g = window.__game; g.teleport(0, 8.6, 0); });
await page.waitForTimeout(800);
await page.screenshot({ path: 'screenshots/landlord-security-dec30.png' });
check('zero console errors', errors.length === 0, errors.slice(0,3).join(' | '));
console.log(`\n${pass} PASS / ${fail} FAIL`);
await browser.close();
