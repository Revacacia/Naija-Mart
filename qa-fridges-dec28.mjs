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
  const put = (t, x, z, r = 0) => { g.buyFurniture(t); g.setPlacement(x, z, r); g.confirmPlacement(); };
  put('checkout', 5.6, 4.6);
  put('fridgeSlim', -4.6, -6.4);
  put('fridgeDouble', -1.2, -6.4);
  put('chestFreezer', 2.6, -6.4);
});
const empty = await page.evaluate(() => window.__game.fridgeState());
console.log('EMPTY', JSON.stringify(empty));
check('3 cold variants placed', empty.length === 3, empty.map(f => f.type).join(','));
check('empty by default (no decorative drinks)', empty.every(f => f.stock === 0 && f.items === 0));
check('slim tall narrow single glass + cola ad wrap', empty[0].variant === 'slim-single-glass' && empty[0].adKind === 'slim-cola-wrap' && empty[0].adPanels === 3 && empty[0].size[1] > 2.2 && empty[0].size[0] < 1);
check('double black glass + ad screen header', empty[1].variant === 'double-black-glass' && empty[1].adKind === 'double-header-screen' && empty[1].adPanels === 1 && empty[1].rows === 5);
check('chest curved glass, no baskets variant', empty[2].variant === 'chest-curved-glass' && empty[2].rows === 3);
check('all buyable priced', empty.every(f => f.def.cost > 0 && f.def.cat === 'fridge'), empty.map(f => f.def.cost).join('/'));
const shot = async (name, setup) => {
  await page.evaluate(setup); await page.evaluate(() => window.__game.applyQuality(1));
  await page.waitForTimeout(600); await page.screenshot({ path: `screenshots/fridges-${name}-portrait.png` });
};
await shot('empty', () => { const g = window.__game; g.setHour(11); g.teleport(-1.2, -2.6, 0); g.player.pitch = -0.02; });
// stock drink varieties across the variants (empty until player stocks)
await page.waitForFunction(() => window.__game.productState().filter(p => ['cola','orange','energy','water','juice'].includes(p.id)).every(p => p.real), null, { timeout: 180000 }).catch(() => {});
const stocked = await page.evaluate(() => {
  const g = window.__game; const out = {};
  out.fridgeSlim = ['cola', 'orange', 'lemon', 'malt'].map(id => g.stockProduct('fridgeSlim', id, 10));
  out.fridgeDouble = ['energy', 'water', 'juice', 'yogurt', 'apple'].map(id => g.stockProduct('fridgeDouble', id, 10));
  out.chestFreezer = ['cola', 'water', 'orange'].map(id => g.stockProduct('chestFreezer', id, 10));
  return out;
});
const drinks = await page.evaluate(() => window.__game.productState()
  .filter(p => ['cola','orange','lemon','malt','energy','water','juice','yogurt'].includes(p.id)));
console.log('DRINKS', JSON.stringify(drinks));
check('8 drink varieties real GLB labels', drinks.length === 8 && drinks.every(p => p.real && p.labelPx === 1024),
  drinks.map(p => p.id + ':' + p.real).join(','));
const drinkPrices = await page.evaluate(() => Object.fromEntries(
  window.__game.PRODUCTS.filter(p => p.cat === 'fridge').map(p => [p.id, p.price])));
console.log('DRINK PRICES', JSON.stringify(drinkPrices));
check('10 fridge lines priced', Object.keys(drinkPrices).length === 10 && Object.values(drinkPrices).every(v => v > 0));
console.log('STOCKED', JSON.stringify(stocked));
const full = await page.evaluate(() => window.__game.fridgeState());
console.log('FULL', JSON.stringify(full));
check('stocking works all variants', full[0].stock === 40 && full[1].stock === 50 && full[2].stock === 30, full.map(f => f.stock).join('/'));
check('stock visible meshes inside glass', full.every(f => f.items >= f.stock), full.map(f => f.items).join('/'));
check('full rows refuse more stock', await page.evaluate(() => !window.__game.canStock('fridgeDouble', 'apple') && !window.__game.canStock('fridgeSlim', 'milk')));
// ad screen: custom creative pins, then resume rotation
const ad = await page.evaluate(() => {
  const g = window.__game;
  const n = g.setFridgeAd('fridgeDouble', true);
  const custom = g.fridgeState().find(f => f.type === 'fridgeDouble').adCustom;
  const n2 = g.setFridgeAd('fridgeDouble', false);
  const resumed = !g.fridgeState().find(f => f.type === 'fridgeDouble').adCustom;
  const slim = g.setFridgeAd('fridgeSlim', true);
  g.setFridgeAd('fridgeSlim', false);
  return { n, custom, n2, resumed, slim };
});
console.log('AD', JSON.stringify(ad));
check('ad screen custom creative + resume', ad.n === 1 && ad.custom && ad.resumed);
check('slim ad panels customisable (header+sides)', ad.slim === 3);
// take one back out (customer pick path)
const took = await page.evaluate(() => window.__game.takeFromInst('chestFreezer', 'cola'));
check('take from chest works', took >= 0, took);
check('canStock again after take', await page.evaluate(() => window.__game.canStock('chestFreezer', 'cola')));
await page.evaluate(() => window.__game.stockProduct('chestFreezer', 'cola', 1));
await page.waitForTimeout(1500);
await shot('slim-front', () => { const g = window.__game; g.teleport(-4.6, -3.9, 0); g.player.pitch = 0.02; });
await shot('slim-side', () => { const g = window.__game; g.teleport(-2.6, -4.4, -0.65); g.player.pitch = 0.0; });
await shot('double-front', () => { const g = window.__game; g.teleport(-1.2, -3.4, 0); g.player.pitch = 0.04; });
await shot('chest-front', () => { const g = window.__game; g.teleport(2.6, -4.85, 0); g.player.pitch = -0.52; });
await shot('all-three', () => { const g = window.__game; g.teleport(-0.9, -0.6, 0); g.player.pitch = -0.02; });
await page.setViewportSize({ width: 844, height: 390 });
await shot('all-three-landscape', () => { const g = window.__game; g.teleport(-0.9, -1.6, 0); g.player.pitch = 0.0; });
const info = await page.evaluate(() => window.__game.renderInfo());
console.log('RENDER', JSON.stringify(info));
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS', errors.length, errors.slice(0, 5).join(' | '));
check('zero console errors', errors.length === 0);
await browser.close();
