// Danfo Classic (Melange Studio) QA: real model attached, boarding,
// seated adult eye above sill, outside visible left/right/front,
// exterior, door slide + wheels. Phone portrait + landscape shots.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const errors = [], results = [];
const check = (name, ok, extra = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
const ev = (fn, arg) => page.evaluate(fn, arg);
const shot = async (name) => { await page.waitForTimeout(350); await page.screenshot({ path: `screenshots/${name}.png` }); console.log('SHOT', name); };
const both = async (name) => {
  await page.setViewportSize({ width: 844, height: 390 }); await shot(`dc-${name}-landscape`);
  await page.setViewportSize({ width: 390, height: 844 }); await shot(`dc-${name}-portrait`);
  await page.setViewportSize({ width: 844, height: 390 });
};
await page.goto('http://localhost:5173/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); g.G.money += 400000; g.setHour(9.5); g.teleport(-8.7, 11.15, 0); });
check('call Danfo shop -> home', await ev(() => window.__game.rideBus(true)));
await page.waitForFunction(() => window.__game.danfoState().riding, null, { timeout: 180000 });
await page.waitForFunction(() => window.__game.danfoState().model === 'danfo-classic', null, { timeout: 120000 }).catch(() => {});
const dn = await ev(() => window.__game.danfoState());
console.log('DANFO', JSON.stringify(dn));
check('real Danfo Classic model attached', dn.model === 'danfo-classic', JSON.stringify(dn));
check('adult seated eye above sill', dn.seatedEyeY === 1.72 && dn.seatedEyeY > dn.windowSillY + 0.2, JSON.stringify(dn));
check('bench-2 door-side window seat', dn.seat && dn.seat.x === -0.48 && dn.seat.z === 0.32, JSON.stringify(dn.seat));
check('driver+conductor+passengers aboard', dn.driver && dn.conductor && dn.passengers >= 4, JSON.stringify(dn));
const look = async (offset, name) => {
  await ev((off) => { const g = window.__game, h = g.danfoState().heading;
    g.player.yaw = Math.atan2(Math.cos(h), -Math.sin(h)) + off; g.player.pitch = off === 0 ? -0.06 : -0.02; }, offset);
  await both(name);
};
await look(0, 'inside-front');
await look(-Math.PI / 2, 'inside-left');
await look(Math.PI / 2, 'inside-right');
await ev(() => { const g = window.__game, h = g.danfoState().heading;
  g.player.yaw = Math.atan2(Math.cos(h), -Math.sin(h)) + Math.PI; g.player.pitch = -0.02; });
await shot('dc-inside-back-landscape');
// door + wheels state while riding
const mech = await ev(() => { const d = window.__danfoRef;
  return { door: !!d.door, doorZ: d.door?.position.z, wheels: d.wheels.length,
    spin: d.wheels.map(w => +w.spin.toFixed(2)) }; });
console.log('MECH', JSON.stringify(mech));
check('sliding door node + 4 wheels', mech.door && mech.wheels === 4, JSON.stringify(mech));
// exterior parked hero shots, door open
await ev(() => { const g = window.__game, d = window.__danfoRef;
  d.riding = false; d.boarding = false; d.alighting = false; d.phase = 'idle';
  d.group.visible = true; d.group.position.set(-1, 0, 15.9); d.group.rotation.y = 0; d.heading = 0;
  d.doorOpen = 1; d.doorTarget = 1; if (d.door) d.door.position.z = -0.82;
  g.teleport(3.8, 11.2, -2.35); g.player.pitch = -0.04; });
await both('exterior-front');
await ev(() => { const g = window.__game; g.teleport(-0.8, 10.4, Math.PI); g.player.pitch = -0.03; });
await both('exterior-side');
console.log(results.join('\n'));
console.log('ERRORS', errors.length, errors.slice(0, 5).join(' | '));
check('zero console errors', errors.length === 0);
await browser.close();
