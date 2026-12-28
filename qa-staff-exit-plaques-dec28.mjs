// Staff 10pm exit + small direction plaques QA (Shem 2026-12-28).
// Screenshot 10:26pm: staff moving in circles inside after closing.
// Fix: staggered single-file exit, per-person door lane, leaving
// watchdog repath, guaranteed despawn. Giant SIDE EXIT / GENERATOR
// boards replaced with small wall plaques.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
let pass = 0, fail = 0; const errors = [];
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); ok ? pass++ : fail++; if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
const ev = (fn, arg) => page.evaluate(fn, arg);
await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });

// plaques
const plaques = await ev(() => window.__directionPlaques || []);
console.log('PLAQUES', JSON.stringify(plaques));
check('direction plaques exist', plaques.length >= 7, `${plaques.length}`);
check('all plaques small (w<=0.9,h<=0.32)', plaques.every(p => p.w <= 0.9 && p.h <= 0.32),
  plaques.map(p => `${p.text}:${p.w}x${p.h}`).join(' '));
check('side exit + generator plaques present',
  plaques.some(p => /SIDE EXIT/.test(p.text)) && plaques.some(p => /GENERATOR/.test(p.text)));

// hire 5 staff full shift, cluster-prone roles
const setup = await ev(() => {
  const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); g.setHour(10);
  g.G.money += 300000; g.buyFurniture('checkout'); g.setPlacement(5.4, 4.6, 0); g.confirmPlacement();
  const roles = ['cashier', 'security', 'cleaner', 'stocker', 'cashier'];
  const hired = [];
  for (const role of roles) {
    const c = g.staffState().candidates.find(x => x.preferred === role) || g.staffState().candidates[0];
    if (!c) break;
    const r = g.hireCandidate(c.id, role, 'full');
    if (r) hired.push({ id: r.id, role });
  }
  g.G.custSpeedMul = 2.5; // headless is slow; exit logic identical
  return hired;
});
console.log('HIRED', JSON.stringify(setup));
check('hired 5 staff', setup.length === 5);
await page.waitForFunction(() => window.__game.staffState().actors.length >= 5, null, { timeout: 120000 }).catch(() => {});
let st = await ev(() => window.__game.staffState());
console.log('ACTORS 10am', JSON.stringify(st.actors));
check('5 actors on floor', st.actors.length >= 5, `${st.actors.length}`);

// 9:54pm, then past 10pm closing
await ev(() => { const g = window.__game; g.setHour(21.9); g.G.open = true; });
await page.waitForTimeout(1200);
await ev(() => { window.__game.setHour(22.05); });
const t0 = Date.now();
let samples = [], goneAt = null, maxInsideAfter = 0, sawLeaving = 0, sawDelay = false;
while (Date.now() - t0 < 150000) {
  st = await ev(() => window.__game.staffState());
  const inside = st.actors.filter(a => a.z < 7.6 && Math.abs(a.x) < 11);
  maxInsideAfter = Math.max(maxInsideAfter, inside.length);
  sawLeaving = Math.max(sawLeaving, st.actors.filter(a => a.leaving || a.state === 'complaint').length + Math.max(0, 5 - st.actors.length));
  if (st.actors.some(a => a.leaveDelay > 0)) sawDelay = true;
  samples.push(st.actors.map(a => `${a.name.split(' ')[0]}:${a.x},${a.z}${a.leaving ? 'L' : ''}`).join(' '));
  if (st.actors.length === 0) { goneAt = (Date.now() - t0) / 1000; break; }
  await page.waitForTimeout(700);
}
console.log('SAMPLES\n' + samples.filter((_, i) => i % 4 === 0).join('\n'));
console.log('FINAL', JSON.stringify(st.actors), 'goneAt', goneAt);
check('staff started leaving/complaint after 10pm', sawLeaving >= 4, `${sawLeaving}`);
check('single-file stagger delay used', sawDelay);
check('ALL staff despawned (no circles forever)', goneAt !== null, goneAt ? `${goneAt.toFixed(1)}s real` : 'still present');
check('roster intact after exit', st.roster.length === 5, `${st.roster.length}`);

// hero GLB player gen: realistic model, procedural removed, alley clean
await page.waitForFunction(() => window.__game.genState().heroGen, null, { timeout: 180000 }).catch(() => {});
const gen = await ev(() => {
  const g = window.__game;
  g.G.genOwned = true; g.G.genPlaced = true;
  g.G.genPos = { x: -12.95, z: 1.6, rot: Math.PI / 2 };
  g.syncGeneratorVisual?.();
  g.setHour(11);
  return g.genState();
});
console.log('GEN', JSON.stringify(gen));
check('hero GLB gen attached', gen.heroGen === true);
check('procedural gen removed', gen.procedural === false);
check('hero gen real size', gen.heroSize && gen.heroSize[0] > 0.5 && gen.heroSize[1] > 0.35 && gen.heroSize[1] < 1.2,
  JSON.stringify(gen.heroSize));
check('hero gen tris real model', gen.heroTris > 3000, `${gen.heroTris}`);
// slim fridge + chest freezer variants: buyable, placeable, stockable
const cold = await ev(() => {
  const g = window.__game;
  g.G.money += 100000;
  const out = {};
  for (const [type, x] of [['fridgeSlim', -6], ['chestFreezer', -3.6]]) {
    out[type + 'Buy'] = g.buyFurniture(type);
    g.setPlacement(x, -6.7, 0);
    const inst = g.confirmPlacement();
    out[type] = inst ? { type: inst.type, rows: inst.rows.length,
      real: inst.group.userData.realModel || null, size: inst.group.userData.modelSize || null } : null;
  }
  out.slimStock = g.stockProduct('fridgeSlim', 'milk', 10);
  out.chestStock = g.stockProduct('chestFreezer', 'apple', 15);
  out.slimCan = g.canStock('fridgeSlim', 'apple');
  out.chestCan = g.canStock('chestFreezer', 'milk');
  out.milkTotal = g.G.furniture.filter(f => ['fridge','fridgeSlim','chestFreezer'].includes(f.type))
    .reduce((a, f) => a + f.rows.filter(r => r.product === 'milk').reduce((b, r) => b + r.qty, 0), 0);
  out.costs = g.economyState().furniture;
  return out;
});
console.log('COLD', JSON.stringify(cold));
check('slim fridge buyable+placed real GLB', cold.fridgeSlimBuy && cold.fridgeSlim?.real === 'fridge-slim', JSON.stringify(cold.fridgeSlim));
check('chest freezer buyable+placed real GLB', cold.chestFreezerBuy && cold.chestFreezer?.real === 'chest-freezer', JSON.stringify(cold.chestFreezer));
check('slim 2 rows chest 3 rows', cold.fridgeSlim?.rows === 2 && cold.chestFreezer?.rows === 3);
check('variants stock fridge products', cold.slimStock === 10 && cold.chestStock === 15 && cold.slimCan && cold.chestCan,
  `slim ${cold.slimStock} chest ${cold.chestStock}`);
await ev(() => { window.__game.teleport(-4.8, -1.0, 0); });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/fridge-variants-portrait.png' });
// screenshot alley gen + plaque: player east of gen looking west
await ev(() => { window.__game.teleport(-11.6, 4.6, Math.atan2(-1.35, 3.0)); });
await page.waitForTimeout(600);
await page.screenshot({ path: 'screenshots/plaques-alley-portrait.png' }).catch(() => {});
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS', errors.length, errors.slice(0, 5).join(' | '));
check('zero console errors', errors.length === 0);
await browser.close();
