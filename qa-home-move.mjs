// QA: actually WALK inside the house (Shem: "I can't move inside the house").
// Real touch joystick in portrait + landscape, keyboard WASD, room-to-room
// routes (entry->living, ->bedroom, ->bathroom, ->kitchen) and out the
// front door to the BUS TO SHOP stop. No teleporting between rooms: the
// player is steered by holding keys toward waypoints, so collision/spawn
// traps fail here instead of on Shem's phone.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const results = [];
const check = (n, ok, x = '') => { results.push([n, !!ok]); console.log(ok ? 'PASS' : 'FAIL', n, x); };
const errors = [];

// ---------- desktop keyboard walk ----------
const page = await browser.newPage({ viewport: { width: 720, height: 450 } });
page.on('pageerror', e => errors.push(String(e)));
await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });
const pos = () => page.evaluate(() => window.__game.state().player);
// arrive home exactly as the bus drops you
await page.evaluate(() => { const g = window.__game; g.start(); g.finishTutorial?.();
  g.placeHomeSpawn(); g.player.yaw = 0; }); // real bedroom spawn; yaw north for WASD steering
await page.waitForTimeout(600);
const spawn = await pos();
console.log('spawn', spawn);
// steer with WASD toward a waypoint (yaw fixed north: W=-z S=+z A=-x D=+x)
async function walkTo(tx, tz, timeoutMs = 60000, tol = 0.35) {
  const t0 = Date.now(); const held = new Set(); await page.keyboard.down('ShiftLeft');
  const setKey = async (k, on) => { if (on && !held.has(k)) { held.add(k); await page.keyboard.down(k); }
    if (!on && held.has(k)) { held.delete(k); await page.keyboard.up(k); } };
  while (Date.now() - t0 < timeoutMs) {
    const p = await pos();
    const dx = tx - p.x, dz = tz - p.z;
    if (Math.hypot(dx, dz) < tol) break;
    if (Math.hypot(dx, dz) < 1.1) await page.keyboard.up('ShiftLeft'); // no sprint overshoot in door slots
    const db = Math.hypot(dx, dz) < 0.8 ? 0.22 : 0.08;
    await setKey('KeyD', dx > db); await setKey('KeyA', dx < -db);
    await setKey('KeyS', dz > db); await setKey('KeyW', dz < -db);
    await page.waitForTimeout(120);
  }
  for (const k of [...held]) await page.keyboard.up(k); await page.keyboard.up('ShiftLeft');
  await page.waitForTimeout(250);
  const p = await pos();
  return { p, d: Math.hypot(tx - p.x, tz - p.z) };
}
// Spawn faces the bed; steer south through the bedroom door into the
// hall (the route a player takes), proving spawn is not trapped. Timed
// holds are unreliable under SwiftShader slow-motion, so steer to a
// waypoint with a generous timeout.
const spawnLeg = await walkTo(-30.02, -10.35, 60000, 0.3);
const fwd = Math.hypot(spawnLeg.p.x - spawn.x, spawnLeg.p.z - spawn.z);
check('walk from home spawn through bedroom door', fwd > 1.2 && spawnLeg.p.z > -10.9 && spawnLeg.d < 0.7,
  `${JSON.stringify(spawn)} -> ${JSON.stringify(spawnLeg.p)} (${fwd.toFixed(2)}m)`);

// local house coords -> world: HOME(-28,-10)
const L = (x, z) => [-28 + x, -10 + z];
let r = await walkTo(...L(0, -0.5));            // hall / living edge
check('reach hall/living', r.d < 0.9, JSON.stringify(r.p));
await walkTo(...L(1.2, -0.2), 90000);          // clear hall lane, avoid dining set
await walkTo(...L(2.8, -0.2), 90000);
r = await walkTo(...L(2.8, -0.6), 90000);       // living room (south of sofa)
check('reach living room', r.d < 0.7, JSON.stringify(r.p));
r = await walkTo(...L(-2.02, -0.35), 60000, 0.3); // bedroom door approach, centred in slot
check('bedroom door approach centred', r.d < 1.6, JSON.stringify(r.p));
r = await walkTo(...L(-2.02, -2.2), 60000, 0.3);  // into bedroom beside bed
check('reach bedroom through door gap', r.d < 0.6 && r.p.x < -29.8 && r.p.z < -11.6, JSON.stringify(r.p));
r = await walkTo(...L(-2.02, -0.35), 60000, 0.3);
check('exit bedroom through door gap', r.d < 1.6, JSON.stringify(r.p));
await walkTo(...L(-2.2, 1.5));                   // west corridor waypoint
r = await walkTo(...L(-3.92, 1.5), 60000, 0.3);   // bathroom door approach
check('bathroom door approach centred', r.d < 1.6, JSON.stringify(r.p));
await walkTo(...L(-3.92, 2.9), 60000, 0.3);        // through door gap waypoint
r = await walkTo(...L(-4.35, 3.55));             // inside bathroom
check('reach bathroom through door gap', r.d < 0.7, JSON.stringify(r.p));
r = await walkTo(...L(-3.92, 1.5), 60000, 0.3);
check('exit bathroom through door gap', r.d < 1.6, JSON.stringify(r.p));
r = await walkTo(...L(-0.6, 3.6));              // entry
check('reach entry', r.d < 1.05, JSON.stringify(r.p));
r = await walkTo(...L(2.6, 3.2));               // kitchen front
check('reach kitchen', r.d < 1.05, JSON.stringify(r.p));
// Direct shop door: hall lane north of dining / south of sofa to east wall.
await walkTo(...L(0, -0.2));
await walkTo(...L(3.0, -0.2));
r = await walkTo(...L(4.45, 0.75));
check('reach house shop door', r.d < 1.05, JSON.stringify(r.p));
await page.evaluate(() => { window.__game.player.yaw = Math.PI / 2; });
await page.waitForTimeout(400);
const shopDoorPrompt = await page.evaluate(() => window.__game.prompt());
check('house shop-door prompt', /shop door/.test(shopDoorPrompt), shopDoorPrompt);
await page.evaluate(() => window.__game.interact());
await page.waitForFunction(() => !window.__game.G.atHome && !window.__game.G.travel, null, { timeout: 30000 });
let doorPos = await pos();
check('walked route: house door arrives inside shop', Math.abs(doorPos.x + 9.55) < 1.2 && Math.abs(doorPos.z - 5.65) < 0.8, JSON.stringify(doorPos));
await page.evaluate(() => { const g = window.__game; g.teleport(-10.1, 5.65, -Math.PI / 2); });
await page.waitForTimeout(400);
await page.evaluate(() => window.__game.interact());
await page.waitForFunction(() => window.__game.G.atHome && !window.__game.G.travel, null, { timeout: 30000 });
doorPos = await pos();
check('shop door returns inside house', doorPos.x > -25 && Math.abs(doorPos.z + 9.25) < 0.8, JSON.stringify(doorPos));
await page.evaluate(() => { window.__game.player.yaw = 0; });
r = await walkTo(...L(0, -0.2));
r = await walkTo(...L(-0.6, 3.6));              // entry again
check('return entry after shop door', r.d < 1.05, JSON.stringify(r.p));
r = await walkTo(...L(-0.6, 5.7), 60000, 0.3); // out front door, centred in gap
check('exit front door', r.d < 1.6, JSON.stringify(r.p));
r = await walkTo(-28, -3.8, 60000);             // BUS TO SHOP stop
check('exit front door to bus stop', r.d < 0.8, JSON.stringify(r.p));
const prompt = await page.evaluate(() => window.__game.prompt());
check('bus prompt at stop', /Bus back to shop/.test(prompt), prompt);
await page.screenshot({ path: 'screenshots/home-exit-bus.png' });
await page.close();

// ---------- portrait + landscape touch joystick inside house ----------
for (const [name, vp] of [['portrait', { width: 390, height: 844 }], ['landscape', { width: 844, height: 390 }]]) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: true });
  const p2 = await ctx.newPage();
  p2.on('pageerror', e => errors.push(String(e)));
  await p2.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
  await p2.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });
  await p2.evaluate(() => { const g = window.__game; g.start(); g.finishTutorial?.();
    g.placeHomeSpawn(); g.player.yaw = Math.PI; }); // face south: joystick up = through bedroom door
  await p2.waitForTimeout(600);
  const before = await p2.evaluate(() => window.__game.state().player);
  const joyBox = await p2.evaluate(() => { const r = document.getElementById('joystick').getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; });
  const cdp = await ctx.newCDPSession(p2);
  const pt = (x, y) => [{ x, y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(joyBox.cx, joyBox.cy) });
  for (let i = 1; i <= 10; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(joyBox.cx, joyBox.cy - 65 * i / 10) });
    await p2.waitForTimeout(50);
  }
  await p2.waitForTimeout(9000);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p2.waitForTimeout(300);
  const after = await p2.evaluate(() => window.__game.state().player);
  const moved = Math.hypot(after.x - before.x, after.z - before.z);
  check(`${name} joystick walks inside house >1.5m`, moved > 1.5,
    `${JSON.stringify(before)} -> ${JSON.stringify(after)} (${moved.toFixed(2)}m)`);
  await p2.screenshot({ path: `screenshots/home-move-${name}.png` });
  await ctx.close();
}

check('zero page errors', errors.length === 0, errors.join('; '));
await browser.close();
const failed = results.filter(r => !r[1]);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
