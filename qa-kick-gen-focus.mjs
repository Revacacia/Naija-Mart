// Kicked boxes + free generator placement + focus-dot interaction QA.
// Run preview first: npm run preview
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox',
         '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e.stack || e)));
const ev = (fn, arg) => page.evaluate(fn, arg);
await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => {
  const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false);
  g.G.money += 300000;
  g.buyFurniture('checkout'); g.setPlacement(5.4, 4.6, -0.5); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-5, -2.5, 0); g.confirmPlacement();
  g.orderStock('noodles'); g.orderStock('garri'); g.orderStock('bread');
  g.fastForwardDelivery();
});
await page.waitForFunction(() => window.__game.state().boxes.length >= 3, null, { timeout: 90000 });
await page.waitForTimeout(1200);
const lookAt = (x, y, z) => ev(([x, y, z]) => {
  const g = window.__game, p = g.state().player;
  const dx = x - p.x, dz = z - p.z;
  g.player.yaw = Math.atan2(dx, -dz);
  g.player.pitch = Math.atan2(y - 1.62, Math.hypot(dx, dz));
}, [x, y, z]);
const setBox = (id, x, z, rot = 0) => ev(([id, x, z, rot]) => {
  const b = window.__game.G.boxes.find(v => v.productId === id);
  b.x = x; b.z = z; b.vx = 0; b.vz = 0; b.angVel = 0; b.spot = null;
  b.mesh.position.set(x, z > 8.2 ? 0.19 : 0.02, z); b.mesh.rotation.set(0, rot, 0);
  return { x: b.x, z: b.z, rot: b.mesh.rotation.y };
}, [id, x, z, rot]);
const boxState = id => ev(id => window.__game.state().boxDetails.find(b => b.id === id), id);
async function walk(ms = 750) {
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(ms);
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(900);
}

// Screenshot-bug regression + focus priority: crate/box near old gen area,
// dot on the box must name/pick the box, never a generator spot.
await setBox('noodles', 9.4, 10.65, 0.2);
await ev(() => window.__game.teleport(9.4, 12.15, 0));
await lookAt(9.4, 0.45, 10.65);
await page.waitForTimeout(350);
let target = await ev(() => window.__game.interactTargetInfo());
console.log('FOCUS OLD-SPOT BOX', JSON.stringify(target));
check('focus dot selects product box near old gen area', target.focused && target.kind === 'box' && /Noodles/.test(target.name || ''));
check('no generator spot prompt', !/Generator spot/i.test(target.prompt));
await ev(() => window.__game.teleport(7.7, 12.35, 0)); await lookAt(9.4, 0.45, 10.65); await page.waitForTimeout(350);
await page.screenshot({ path: 'screenshots/focus-crate-portrait.png' });
await ev(() => window.__game.interact());
check('focused box picked up by hand action', await ev(() => window.__game.G.carrying === 'noodles'));
await ev(() => { const g = window.__game; g.teleport(0, 5.8, 0); g.dropCarried(); });
await page.waitForTimeout(300);

// Kick in four directions; off-centre contact should also spin it.
const kicks = [
  ['north', 0.18, 4.0, 0, 5.25, 0, b => b.z < 3.55],
  ['east', 0, 4.0, -1.25, 4.0, Math.PI / 2, b => b.x > 0.45],
  ['south', -0.18, 4.0, 0, 2.75, Math.PI, b => b.z > 4.45],
  ['west', 0, 4.0, 1.25, 4.0, -Math.PI / 2, b => b.x < -0.35],
];
for (const [name, bx, bz, px, pz, yaw, moved] of kicks) {
  await setBox('garri', -8.5, 7.2, 0); await setBox('bread', 8.5, 7.2, 0); // isolate kick lane
  await setBox('noodles', bx, bz, 0.15);
  await ev(([px, pz, yaw]) => { const g = window.__game; g.teleport(px, pz, yaw); g.player.pitch = -0.25; }, [px, pz, yaw]);
  await walk(650);
  const b = await boxState('noodles');
  console.log('KICK', name, JSON.stringify(b));
  check(`kick ${name} slides box directionally`, moved(b), JSON.stringify(b));
}
const spun = await boxState('noodles');
check('kicked box rotates/settles', Math.abs(spun.rot - 0.15) > 0.03 && Math.abs(spun.vx) < 0.14 && Math.abs(spun.vz) < 0.14, JSON.stringify(spun));

// Box-box momentum.
await setBox('noodles', 0, 4, 0); await setBox('garri', 0, 3.05, 0);
await ev(() => { const g = window.__game; g.teleport(0, 5.25, 0); g.player.pitch = -0.25; });
await walk(800);
const garriAfter = await boxState('garri');
check('kicked box transfers momentum to another box', garriAfter.z < 2.75, JSON.stringify(garriAfter));

// Furniture collision: kick toward shelf, must stop outside its footprint.
await setBox('bread', -5, -0.75, 0);
await ev(() => { const g = window.__game; g.teleport(-5, 0.55, 0); g.player.pitch = -0.25; });
await walk(900);
const breadAfter = await boxState('bread');
check('kicked box does not tunnel into shelf', breadAfter.z > -1.85, JSON.stringify(breadAfter));

// Customer collision: sliding box stops by customer, customer not shoved.
await ev(() => {
  const g = window.__game; g.setCustSpeed(0); g.spawnCustomer(['noodles']);
  const c = g.G.customers[g.G.customers.length - 1];
  c.pos.x = 2.5; c.pos.z = 2.6; c.state = 'browsing'; c.vel.x = 0; c.vel.z = 0;
  window.__qaCustomer = c;
});
await setBox('noodles', 2.5, 3.55, 0);
await ev(() => { const g = window.__game; g.teleport(2.5, 4.8, 0); g.player.pitch = -0.25; });
await walk(800);
const custBox = await boxState('noodles');
const custPos = await ev(() => ({ x: window.__qaCustomer.pos.x, z: window.__qaCustomer.pos.z }));
check('kicked box does not pass through customer', Math.hypot(custBox.x - custPos.x, custBox.z - custPos.z) > 0.62, JSON.stringify({ custBox, custPos }));
await ev(() => { const g = window.__game; g.sendHomeAll(); g.setCustSpeed(1); });

// Focus priority over nearer proximity object + occlusion + fallback.
await setBox('noodles', -0.75, 3.4, 0); await setBox('garri', 0.75, 3.4, 0);
await ev(() => window.__game.teleport(-0.45, 4.9, 0));
await lookAt(0.75, 0.4, 3.4);
await page.waitForTimeout(300);
target = await ev(() => window.__game.interactTargetInfo());
check('focus dot beats nearer proximity box', target.focused && /Garri/.test(target.name || ''), JSON.stringify(target));
await ev(() => { const g = window.__game; g.teleport(-5, 0.4, 0); g.player.pitch = -0.08; });
await page.waitForTimeout(300);
target = await ev(() => window.__game.interactTargetInfo());
check('focus dot is occlusion-aware (shelf, not box behind)', target.focused && /Shelf/.test(target.name || ''), JSON.stringify(target));
await setBox('bread', 1.15, 5.0, 0);
await ev(() => { const g = window.__game; g.teleport(0, 5.0, 0); g.player.pitch = 0.85; });
await page.waitForTimeout(300);
target = await ev(() => window.__game.interactTargetInfo());
check('proximity fallback still works when dot misses', !target.focused && target.kind === 'box', JSON.stringify(target));

// Generator: buy -> truck crate -> carry -> place anywhere -> power/fuel.
const bought = await ev(() => window.__game.buyGenerator());
let gen = await ev(() => window.__game.genState());
console.log('GEN BOUGHT', bought, JSON.stringify(gen));
check('generator bought as truck delivery, not fixed spot', bought && gen.delivery === 'on-truck' && !gen.placed && !gen.pos);
await ev(() => window.__game.fastForwardDelivery());
await page.waitForFunction(() => window.__game.state().crates.some(c => c.type === 'generator' && !c.delivering), null, { timeout: 90000 });
await page.waitForTimeout(800);
const genCrate = await ev(() => window.__game.state().crates.find(c => c.type === 'generator'));
await ev(c => window.__game.teleport(c.x, c.z + 1.55, 0), genCrate);
await lookAt(genCrate.x, 0.55, genCrate.z);
await page.waitForTimeout(300);
target = await ev(() => window.__game.interactTargetInfo());
console.log('GEN CRATE FOCUS DEBUG', JSON.stringify({ genCrate, player: await ev(() => window.__game.state().player), target }));
check('focus dot selects generator crate', target.focused && target.kind === 'crate' && /Generator/.test(target.name || ''), JSON.stringify(target));
await ev(() => window.__game.interact());
check('generator crate carried', await ev(() => window.__game.G.carryingCrate === 'generator'));
await ev(() => { const g = window.__game; g.teleport(-7.2, 5.4, 0); g.player.pitch = -0.2; g.interact(); });
let placing = await ev(() => window.__game.state());
check('generator placement starts from crate', placing.placing === 'generator', JSON.stringify(placing.placingPos));
await ev(() => window.__game.setPlacement(-7.2, 3.1, 0.4));
await page.waitForTimeout(350);
await page.screenshot({ path: 'screenshots/gen-placement-portrait.png' });
await ev(() => window.__game.confirmPlacement());
gen = await ev(() => window.__game.genState());
check('generator placed at chosen inside location', gen.placed && Math.abs(gen.pos.x + 7.2) < 0.01 && Math.abs(gen.pos.z - 3.1) < 0.01, JSON.stringify(gen));
await ev(() => { const g = window.__game; g.buyFuel(); g.setHour(19); g.triggerNepa(); g.teleport(-7.2, 4.75, 0); });
await lookAt(-7.2, 0.55, 3.1);
await page.waitForTimeout(300);
target = await ev(() => window.__game.interactTargetInfo());
check('focus dot selects placed generator', target.focused && target.kind === 'gen', JSON.stringify(target));
await page.screenshot({ path: 'screenshots/focus-generator-portrait.png' });
await ev(() => window.__game.interact());
await page.waitForFunction(() => window.__game.genState().on, null, { timeout: 10000 });
const fuel1 = await ev(() => window.__game.G.fuel);
await page.waitForTimeout(4500);
gen = await ev(() => window.__game.genState());
const dark = await ev(() => window.__game.state().dark);
check('generator powers shop during outage at custom location', gen.on && !dark, JSON.stringify({ gen, dark }));
const fuel2 = await ev(() => window.__game.G.fuel);
check('fuel burns while generator runs', fuel2 < fuel1, `${fuel1} -> ${fuel2}`);

// Move generator to front pavement, then back inside; rotate both times.
for (const [label, x, z, rot] of [['front pavement', 7.4, 11.7, -0.5], ['inside east', 7.6, -4.8, 1.1]]) {
  const started = await ev(() => window.__game.startGeneratorPlacement(false, true));
  const valid = await ev(([x, z, rot]) => window.__game.setPlacement(x, z, rot), [x, z, rot]);
  await page.waitForTimeout(250);
  await ev(() => window.__game.confirmPlacement());
  gen = await ev(() => window.__game.genState());
  check(`generator repositioned to ${label}`, started && valid && Math.abs(gen.pos.x - x) < 0.01 && Math.abs(gen.pos.z - z) < 0.01 && Math.abs(gen.pos.rot - rot) < 0.01, JSON.stringify(gen));
}
await page.setViewportSize({ width: 844, height: 390 });
await ev(() => { const g = window.__game; const p = g.genPos(); g.teleport(p.x, p.z + 1.8, 0); });
await lookAt(7.6, 0.55, -4.8);
await page.waitForTimeout(350);
target = await ev(() => window.__game.interactTargetInfo());
check('focus dot works landscape', target.focused && target.kind === 'gen', JSON.stringify(target));
await page.screenshot({ path: 'screenshots/focus-generator-landscape.png' });

// Continuity: save + reload keeps custom gen position.
await ev(() => { const g = window.__game; g.teleport(0, 5.8, 0); g.saveGame(); });
await page.goto('http://localhost:4174/?lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => window.__game.start());
await page.waitForTimeout(600);
gen = await ev(() => window.__game.genState());
check('custom generator position survives reload', gen.placed && Math.abs(gen.pos.x - 7.6) < 0.01 && Math.abs(gen.pos.z + 4.8) < 0.01, JSON.stringify(gen));

// Migration: old save genOwned with no genPlaced/genPos -> old spot, movable.
const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await ctx2.addInitScript(() => {
  localStorage.setItem('naija-mart-save-v3', JSON.stringify({
    version: 4, money: 50000, day: 2, dayT: 100, open: false, genOwned: true, fuel: 5,
    furniture: [{ type: 'checkout', x: 5.4, z: 4.6, rot: -0.5 }],
    boxes: [], crates: [], pendingOrders: [], player: { x: 10, z: 12.3, yaw: 0, pitch: -0.3 },
    tutorialDone: true,
  }));
});
const page2 = await ctx2.newPage();
page2.on('console', m => { if (m.type() === 'error') errors.push('migration: ' + m.text()); });
page2.on('pageerror', e => errors.push('migration: ' + String(e.stack || e)));
await page2.goto('http://localhost:4174/?lowend=1', { waitUntil: 'domcontentloaded' });
await page2.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await page2.evaluate(() => window.__game.start());
await page2.waitForTimeout(700);
const migrated = await page2.evaluate(() => ({ gen: window.__game.genState(), target: window.__game.interactTargetInfo() }));
console.log('MIGRATED', JSON.stringify(migrated));
check('old save generator migrates safely at former position', migrated.gen.placed && migrated.gen.pos.x === 10 && migrated.gen.pos.z === 10.65);
check('migrated generator has no spot prompt', !/Generator spot/i.test(migrated.target.prompt));
const movedOld = await page2.evaluate(() => {
  const g = window.__game;
  const started = g.startGeneratorPlacement(false, true);
  const valid = g.setPlacement(-7, 11.7, 0.3);
  g.confirmPlacement();
  return { started, valid, gen: g.genState() };
});
check('migrated generator can be moved anywhere', movedOld.started && movedOld.valid && movedOld.gen.pos.x === -7, JSON.stringify(movedOld));

check('zero console/page errors', errors.length === 0, errors.join(' | '));
await browser.close();
console.log(process.exitCode ? 'QA FAILED' : 'QA ALL PASS');
