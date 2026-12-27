// Trash/clean + dirt types + both hands + realistic generator + slow clock QA.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const errors = [], results = [];
const check = (name, ok, extra = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!ok) process.exitCode = 1; };
const page = await browser.newPage({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });
await page.evaluate(() => { window.__game.start(); window.__game.finishTutorial(); window.__game.setAmbient(false); });
await page.waitForTimeout(800);

// both hands idle
let r = await page.evaluate(() => window.__game.handsState());
check('both hands visible idle (left reach + right reach)', r.leftVisible && r.rightVisible && r.leftReach && r.rightReach && !r.carrying, JSON.stringify(r));
await page.screenshot({ path: 'screenshots/both-hands-idle.png' });

// slow clock: ~34s per game hour => 3.4s real ≈ 0.1 game hour (headless dt cap may slow it, must be << old 180s day)
const h0 = await page.evaluate(() => window.__game.state().hour);
await page.waitForTimeout(3400);
const h1 = await page.evaluate(() => window.__game.state().hour);
check('day clock slowed (480s day)', h1 - h0 > 0.005 && h1 - h0 < 0.22, `hour ${h0} -> ${h1}`);

// setup fridge for fingerprints + generator owned
r = await page.evaluate(() => {
  const g = window.__game; g.G.money = 200000;
  g.buyFurniture('checkout'); g.setPlacement(5.4, 4.6, 0); g.confirmPlacement();
  g.buyFurniture('fridge'); g.setPlacement(-4, -6.9, 0); g.confirmPlacement();
  g.buyGenerator(); g.buyFuel();
  return { genOwned: g.state().genOwned ?? g.G.genOwned, fuel: g.G.fuel };
});
await page.evaluate(() => { window.__game.teleport(10.0, 13.4, 0); window.__game.player.pitch = -0.22; });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/generator-realistic.png' });
r = await page.evaluate(() => ({ children: window.__genGroup.children.length, visible: window.__genGroup.visible }));
check('realistic generator model (detailed parts, visible)', r.visible && r.children >= 35, JSON.stringify(r));

// dirt types: spawn each, cleanliness drops, clean each
r = await page.evaluate(() => {
  const g = window.__game;
  g.teleport(0, 2, 0);
  const types = ['wrapper', 'can', 'bottle', 'nylon', 'dust', 'water', 'fingerprints'];
  const spots = [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0], undefined];
  types.forEach((t, i) => spots[i] ? g.spawnTrash(spots[i][0], spots[i][1], t) : g.spawnTrash(undefined, undefined, t));
  return g.trashState();
});
check('customers dirty store: all dirt types spawn, cleanliness drops', r.count === 7 && r.cleanliness === 58 && r.demandMul < 0.8, JSON.stringify(r));
await page.evaluate(() => { window.__game.teleport(0.5, 3.4, 0); window.__game.player.pitch = -0.35; });
await page.waitForTimeout(600);
await page.screenshot({ path: 'screenshots/dirt-types.png' });

r = await page.evaluate(() => {
  const g = window.__game; const out = {};
  // clean each: pickables 1 tap, dust/water 2, fingerprints 3 — via interact near each
  for (const type of ['wrapper', 'can', 'bottle', 'nylon', 'dust', 'water', 'fingerprints']) {
    let guard = 0;
    while (g.trashState().items.some((t) => t.type === type) && guard++ < 6) {
      const t = g.trashState().items.find((x) => x.type === type);
      g.teleport(t.x, t.z + 1.1, 0); g.interact();
    }
    out[type] = !g.trashState().items.some((t) => t.type === type);
  }
  return { out, state: g.trashState() };
});
check('clean each dirt type (pick/sweep/mop/wipe)', Object.values(r.out).every(Boolean) && r.state.count === 0 && r.state.cleanliness === 100, JSON.stringify(r));
check('pickables carried in hands (4/5)', r.state.carry === 4, JSON.stringify(r.state));

// both hands carrying trash? carry box hands grip check via order box
r = await page.evaluate(() => {
  const g = window.__game;
  g.teleport(2.7, 6.4, 0); g.interact(); // bin dispose
  return g.trashState();
});
check('dispose trash in bin', r.carry === 0 && r.cleanedToday >= 7, JSON.stringify(r));

r = await page.evaluate(() => {
  const g = window.__game;
  g.orderStock('noodles'); g.fastForwardDelivery();
  return true;
});
await page.waitForFunction(() => { window.__game.fastForwardDelivery(); return window.__game.state().delivery.delivered >= 1; }, null, { timeout: 120000 });
r = await page.evaluate(() => {
  const g = window.__game; const b = g.boxPos('noodles');
  g.teleport(b.x, b.z + 1.3, 3.14); g.interact();
  return { carrying: g.state().carrying };
});
await page.waitForTimeout(600);
r.hands = await page.evaluate(() => window.__game.handsState());
check('both hands visible carrying (left grip + right grip)', !!r.carrying && r.hands.leftVisible && r.hands.rightVisible && r.hands.leftGrip && r.hands.rightGrip, JSON.stringify(r));
await page.screenshot({ path: 'screenshots/both-hands-carry.png' });

check('zero console errors', errors.length === 0, errors.join(' | '));
console.log(results.join('\n'));
await browser.close();
