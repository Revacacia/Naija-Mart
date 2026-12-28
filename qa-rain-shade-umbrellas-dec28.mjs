import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
let pass = 0, fail = 0; const errors = [];
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); ok ? pass++ : fail++; if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await page.evaluate(() => {
  const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false);
  g.G.money += 900000; g.G.open = true; g.setHour(11);
  g.ensureLifeState().weather = 'rain';
  const put = (t, x, z, r = 0) => { g.buyFurniture(t); g.setPlacement(x, z, r); g.confirmPlacement(); };
  put('checkout', 5.6, 4.6);
  put('shelf', -3.5, -2);
  g.stockProduct('shelf', 'rice', 20);
  // generator placed at alley corner under its shade
  g.G.genOwned = true; g.G.genPlaced = true;
  g.G.genPos = { x: -12.95, z: 1.6, rot: Math.PI / 2 };
  g.G.fuel = 5; g.syncGeneratorVisual();
});
await page.waitForTimeout(1200);
const shade = await page.evaluate(() => window.__game.genShadeState());
console.log('SHADE', JSON.stringify(shade));
check('shade built+visible over gen', shade.built && shade.visible && shade.meshes >= 15, `meshes=${shade.meshes}`);
check('shade roof covers gen footprint', shade.roof[0] >= 2.1 && shade.roof[1] >= 1.85, shade.roof.join('x'));
check('clearance above gen >=0.7m', shade.clearanceAboveGen >= 0.7, shade.clearanceAboveGen);
check('no signs on shade', shade.signs === 0);
check('rain blocked over gen', shade.rainOverGen === true);
const fit = await page.evaluate(() => {
  const g = window.__game;
  return {
    corner: g.placementValid('generator', -12.95, 1.6, Math.PI / 2),
    wallClip: g.placementValid('generator', -13.2, 1.6, 0),
    front: g.placementValid('generator', 0, 10.5, 0),
    inside: g.placementValid('generator', 0, 0, 0),
  };
});
console.log('FIT', JSON.stringify(fit));
check('shade fits alley corner', fit.corner === true);
check('shade wall-clip placement refused', fit.wallClip === false);
check('gen+shade refused front/inside', fit.front === false && fit.inside === false);

// customers with umbrellas in the rain
await page.evaluate(() => {
  const g = window.__game;
  for (let i = 0; i < 4; i++) g.spawnCustomer(['rice'], { umbrella: true });
  g.teleport(0.6, 5.4, Math.PI); g.player.pitch = -0.03; g.applyQuality(1);
});
await page.waitForTimeout(900);
let umb = await page.evaluate(() => window.__game.umbrellaState());
console.log('UMB-OUT', JSON.stringify(umb));
check('4 pooled umbrellas in use', umb.inUse === 4 && umb.poolSize <= 14, `pool=${umb.poolSize}`);
check('open outside in rain', umb.customers.filter(c => c.has).every(c => c.amt > 0.85),
  umb.customers.map(c => c.amt).join(','));
check('varied colours', new Set(umb.customers.map(c => c.color)).size >= 3,
  umb.customers.map(c => c.color).join(','));
await page.screenshot({ path: 'screenshots/rain-umbrellas-open-door-portrait.png' });

// wait for door close/shake, screenshot mid-shake if caught
let shook = false;
for (let i = 0; i < 60; i++) {
  const st = await page.evaluate(() => window.__game.umbrellaState());
  if (st.customers.some(c => c.shaking)) { shook = true; break; }
  if (st.customers.some(c => c.z < 7.5 && c.amt < 0.2)) break;
  await page.waitForTimeout(250);
}
console.log('SHOOK', shook);
if (shook) await page.screenshot({ path: 'screenshots/rain-umbrellas-door-shake-portrait.png' });
check('close/shake triggered at door', shook);

// inside: closed, carried
await page.waitForFunction(() => {
  const cs = window.__game.umbrellaState().customers;
  return cs.some(c => c.z < 6.5 && c.has && c.amt < 0.15);
}, null, { timeout: 60000 }).catch(() => {});
umb = await page.evaluate(() => window.__game.umbrellaState());
console.log('UMB-IN', JSON.stringify(umb));
check('closed inside shop', umb.customers.some(c => c.z < 6.5 && c.has && c.amt < 0.15));
await page.evaluate(() => { const g = window.__game; g.teleport(0.6, 1.2, Math.PI); g.player.pitch = -0.02; });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/rain-umbrellas-closed-inside-portrait.png' });

// leaving: reopen outside
await page.evaluate(() => { const g = window.__game; g.sendHomeAll(); g.teleport(0.6, 5.2, Math.PI); });
let reopened = false, shookOut = false;
for (let i = 0; i < 80; i++) {
  const st = await page.evaluate(() => window.__game.umbrellaState());
  if (st.customers.some(c => c.shaking)) shookOut = true;
  if (st.customers.some(c => c.z > 9.2 && c.has && c.amt > 0.85)) { reopened = true; break; }
  await page.waitForTimeout(250);
}
console.log('REOPEN', reopened, 'shookOut', shookOut);
check('reopens outside when leaving', reopened);
await page.screenshot({ path: 'screenshots/rain-umbrellas-reopen-leaving-portrait.png' });

// generator shade in alley, rain on
await page.evaluate(() => {
  const g = window.__game; g.setHour(11); g.ensureLifeState().weather = 'rain';
  g.teleport(-11.2, 8.7, -0.30); g.player.pitch = -0.30; g.applyQuality(1);
});
await page.waitForTimeout(1600);
const rain = await page.evaluate(() => window.__game.rainState());
const shade2 = await page.evaluate(() => window.__game.genShadeState());
console.log('RAIN', JSON.stringify(rain), 'SHADE2', JSON.stringify(shade2));
check('rain falling + gutter drips visible', rain.pointsVisible && shade2.dripsVisible);
await page.screenshot({ path: 'screenshots/rain-gen-shade-alley-portrait.png' });
await page.setViewportSize({ width: 844, height: 390 });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/rain-gen-shade-alley-landscape.png' });
await page.evaluate(() => { const g = window.__game; g.teleport(-11.25, 5.2, -0.55); g.player.pitch = -0.22; });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/rain-gen-shade-side-landscape.png' });

const info = await page.evaluate(() => window.__game.renderInfo());
console.log('RENDER', JSON.stringify(info));
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS', errors.length, errors.slice(0, 5).join(' | '));
check('zero console errors', errors.length === 0);
await browser.close();
