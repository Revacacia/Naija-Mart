// Continuity QA: close link -> reopen -> resume exact state.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const results = [];
const check = (n, ok, x = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); if (!ok) process.exitCode = 1; };
const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });
await page.evaluate(() => window.__game.start());
const before = await page.evaluate(() => {
  const g = window.__game;
  g.G.money = 54321; g.G.day = 6; g.G.dayT = 300; g.G.salesToday = 7777;
  g.G.servedToday = 9; g.G.atHome = true; g.G.shopLock = 'locked'; g.G.open = false;
  g.G.powerOut = true; g.G.genOwned = true; g.G.genPlaced = true; g.G.genPos = { x: -7.2, z: 3.1, rot: 0.4 }; g.G.genOn = true; g.G.fuel = 3.25; g.setPowerProfile('long', [{ start: 240, end: 420 }]);
  g.teleport(-29.4, -8.2, 1.23); g.player.pitch = -0.31;
  g.saveGame();
  return { money: g.G.money, day: g.G.day, dayT: g.G.dayT, sales: g.G.salesToday,
    atHome: g.G.atHome, lock: g.G.shopLock, genOn: g.G.genOn, fuel: g.G.fuel,
    pos: { ...g.state().player }, pitch: g.player.pitch };
});
await page.goto('http://localhost:4174/', { waitUntil: 'domcontentloaded' }); // close + reopen link (no reset)
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });
await page.evaluate(() => window.__game.start());
await page.waitForTimeout(800);
const after = await page.evaluate(() => {
  const g = window.__game;
  return { money: g.G.money, day: g.G.day, dayT: Math.round(g.G.dayT), sales: g.G.salesToday,
    served: g.G.servedToday, atHome: g.G.atHome, lock: g.G.shopLock, genOn: g.G.genOn,
    fuel: +g.G.fuel.toFixed(2), pos: { ...g.state().player }, pitch: +g.player.pitch.toFixed(2) };
});
console.log('before', JSON.stringify(before));
console.log('after ', JSON.stringify(after));
check('money/day/sales exact', after.money === 54321 && after.day === 6 && after.sales === 7777 && after.served === 9);
check('time of day resumed', Math.abs(after.dayT - 300) < 5, String(after.dayT));
check('home + locked shop resumed', after.atHome && after.lock === 'locked');
check('generator/fuel resumed', after.genOn && Math.abs(after.fuel - 3.25) < 0.05, JSON.stringify(after));
check('exact place + camera resumed', Math.abs(after.pos.x - before.pos.x) < 0.05 &&
  Math.abs(after.pos.z - before.pos.z) < 0.05 && Math.abs(after.pos.yaw - 1.23) < 0.02 &&
  Math.abs(after.pitch + 0.31) < 0.02, JSON.stringify(after.pos));
await page.screenshot({ path: 'screenshots/continuity-resume-home.png' });
console.log(results.join('\n'));
await browser.close();
