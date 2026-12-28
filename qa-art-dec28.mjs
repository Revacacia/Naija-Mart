// Art-direction pass QA + before/after capture (2026-12-28).
// Usage: node qa-art-dec28.mjs before|after
import { chromium } from 'playwright-core';
const tag = process.argv[2] || 'after';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
let pass = 0, fail = 0; const errors = [];
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); ok ? pass++ : fail++; if (!ok && tag === 'after') process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
const ev = (fn, arg) => page.evaluate(fn, arg);
await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => {
  const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false);
  g.G.money += 400000; g.G.open = true; g.setHour(11);
  const put = (t, x, z, r = 0) => { g.buyFurniture(t); g.setPlacement(x, z, r); g.confirmPlacement(); };
  put('checkout', 5.4, 4.6, 0); put('shelf', -4.6, -3); put('shelf', 0.2, -3); put('shelf', 5, -3);
  put('fridge', -4.5, -7); put('fridgeSlim', 2.5, -7); put('chestFreezer', 5.2, -7);
  g.stockProduct('shelf', 'noodles', 10); g.stockProduct('shelf', 'garri', 10);
  g.stockProduct('fridge', 'milk', 10); g.stockProduct('fridgeSlim', 'apple', 10);
  g.G.genOwned = true; g.G.genPlaced = true; g.G.genPos = { x: -12.95, z: 1.6, rot: Math.PI / 2 };
  g.syncGeneratorVisual?.();
});
await page.waitForTimeout(1500);
const shot = async (name, setup) => {
  await ev(setup); await ev(() => window.__game.applyQuality(1)); await page.waitForTimeout(350); await ev(() => window.__game.applyQuality(1)); await page.waitForTimeout(120);
  await page.screenshot({ path: `screenshots/art-${tag}-${name}-landscape.png` });
};
await shot('store', () => { const g = window.__game; g.setHour(11); g.teleport(0, 6.8, 0.15); g.player.pitch = -0.06; });
await shot('street', () => { const g = window.__game; g.setHour(16.5); g.teleport(-7, 15.5, 0.45); g.player.pitch = 0.02; });
await shot('night', () => { const g = window.__game; g.setHour(20.5); g.teleport(-4, 13.5, 0.3); g.player.pitch = 0.05; });
await shot('rain', () => { const g = window.__game; g.setHour(15); g.G.life.weather = 'rain'; g.teleport(2, 12.5, -0.35); g.player.pitch = -0.04; });
const art = await ev(() => { window.__game.teleport(0, 6.8, 0.15); window.__game.applyQuality(1);
  return window.__artState ? window.__artState() : null; });
const perf = await ev(() => window.__game.perfState());
console.log('ART', JSON.stringify(art));
console.log('PERF', JSON.stringify(perf));
if (tag === 'after') {
  check('art state exposed', !!art);
  check('HDRI environment lighting on', art?.env === true);
  check('procedural PBR maps generated', art?.pbrMaps >= 6, `${art?.pbrMaps}`);
  check('contact AO decals present', art?.aoDecals >= 12, `${art?.aoDecals}`);
  check('planar floor reflection present', art?.floorReflection === true);
  check('volumetric light shafts present', art?.shafts >= 3, `${art?.shafts}`);
  check('interaction particles pooled', art?.particles >= 200, `${art?.particles}`);
  check('SSS approximation on skin/produce', art?.sss >= 1, `${art?.sss}`);
  check('motion blur selective + capped', art?.motionBlur === true && art?.motionBlurMax <= 0.35);
  check('color grade applied', art?.grade === true);
  check('soft shadows PCFSoft or quality-gated', art?.softShadows === true);
  // particle burst fires + settles
  await ev(() => window.__artBurst?.(0, 1, 0, 'scan'));
  await page.waitForTimeout(300);
  const burst = await ev(() => window.__artState().particlesAlive);
  await page.waitForTimeout(4000);
  const settled = await ev(() => window.__artState().particlesAlive);
  check('particle burst fires then settles', burst > 0 && settled < burst, `${burst}->${settled}`);
  // quality ladder sheds art effects before gameplay
  const shed = await ev(() => { const g = window.__game; g.applyQuality(4); const hi = window.__artState();
    g.applyQuality(1); return { hi, lo: window.__artState() }; });
  console.log('SHED', JSON.stringify(shed));
  check('low quality sheds reflection/shafts/blur', shed.hi.floorReflection === false && shed.hi.shaftsVisible === 0 && shed.hi.motionBlurOn === false);
  check('quality restore re-enables', shed.lo.floorReflection === true);
}
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS', errors.length, errors.slice(0, 5).join(' | '));
check('zero console errors', errors.length === 0);
await browser.close();
