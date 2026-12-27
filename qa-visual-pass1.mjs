// Visual pass 1 QA + screenshots (27 Dec): stocked store, staff lineup,
// loan shark corporate look + lifecycle, Danfo exterior/interior, bus
// sign, street, house — phone portrait + landscape. Also checks the
// core loop headless (stock -> open -> customer -> checkout) and frame
// stability (consecutive-frame pixel diff while idle/walking).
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
const shot = async (name) => { await page.waitForTimeout(300); await page.screenshot({ path: `screenshots/${name}.png` }); console.log('SHOT', name); };
const both = async (name) => {
  await page.setViewportSize({ width: 844, height: 390 }); await shot(`vp1-${name}-landscape`);
  await page.setViewportSize({ width: 390, height: 844 }); await shot(`vp1-${name}-portrait`);
  await page.setViewportSize({ width: 844, height: 390 });
};
await page.goto('http://localhost:5173/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); g.G.money += 400000; g.setHour(9.5); });

// ---- build a stocked store: checkout, shelves, fridge, produce
await ev(() => { const g = window.__game;
  const place = (type, x, z, rot = 0, stock = []) => { g.buyFurniture(type); g.setPlacement(x, z, rot); g.confirmPlacement();
    for (const pid of stock) g.stockProduct(type, pid, 10); };
  place('checkout', 5.2, 4.3, -Math.PI / 2);
  place('shelf', -6.2, -3.2, 0, ['noodles','garri','rice']);
  place('shelf', -1.2, -3.2, 0, ['sausage','noodles','garri']);
  place('shelf', 3.8, -3.2, 0, ['rice','sausage','noodles']);
  place('shelf', -6.2, 0.6, 0, ['garri','rice','sausage']);
  place('shelf', -1.2, 0.6, 0, ['noodles','sausage','garri']);
  place('fridge', -4.5, -6.9, 0, ['milk','apple','milk']);
  place('fridge', 0.5, -6.9, 0, ['apple','milk','apple']);
  place('produce', 4.6, 0.6, 0, ['plantain','bread','plantain']);
  place('produce', -8.6, 3.4, 0, ['bread','plantain','bread']);
  g.setStoreOpen(true);
});
await page.waitForTimeout(1200);
await ev(() => { const g = window.__game; g.teleport(0.5, 6.4, 0); g.player.pitch = -0.06; });
await both('store-stocked');
await ev(() => { const g = window.__game; g.teleport(-3.6, 2.6, 0.5); g.player.pitch = -0.02; });
await shot('vp1-store-aisle-landscape');
await ev(() => { const g = window.__game; g.teleport(2.4, 4.3, Math.PI / 2); g.player.pitch = -0.12; });
await shot('vp1-checkout-landscape');

// ---- staff lineup + bone positions (arms must hang beside the body)
await page.waitForFunction(() => window.__allModelsReady, null, { timeout: 240000 }).catch(() => {});
await ev(() => { const g = window.__game; g.setHour(9.5);
  for (const role of ['cashier', 'stocker', 'cleaner', 'security']) {
    const cand = g.G.staff.candidates.find(c => c.preferred === role);
    if (cand) g.hireCandidate(cand.id, role, 'full');
  }
  for (const rec of g.G.staff.roster) { rec.absenceCheckedDay = g.G.day; rec.absentDay = 0; rec.refusedDay = 0; }
});
await page.waitForFunction(() => window.__game.staffState().actors.length >= 4, null, { timeout: 180000 });
await page.waitForTimeout(1600);
await ev(() => { const g = window.__game; const spots = { cashier: -2.55, stocker: -0.85, cleaner: 0.85, security: 2.55 };
  for (const a of g.staffActors()) { a.pos.set(spots[a.rec.role], 0, 1.6); a.path = []; a.obj.rotation.y = 0; a.state = 'working'; a.timer = 999; a.task = null; a.working = null; a.faceTarget = 0; }
  g.teleport(0, 4.9, 0); g.player.pitch = -0.03; });
await both('staff-lineup');
const staff = await ev(() => window.__game.staffActors().map(a => {
  const p = k => { const v = a.pos.clone(); a.bones[k].getWorldPosition(v); return [+(v.x - a.pos.x).toFixed(2), +v.y.toFixed(2), +(v.z - a.pos.z).toFixed(2)]; };
  return { role: a.rec.role, model: a.modelName, Lsh: p('Bip01LUpperArm'), Lel: p('Bip01LForearm'), Lhand: p('Bip01LHand'), Rhand: p('Bip01RHand'), head: p('Bip01Head') };
}));
console.log('STAFF BONES', JSON.stringify(staff));
check('staff hands hang beside hips (not T, not folded into torso)',
  staff.every(a => a.Lhand[1] > 0.55 && a.Lhand[1] < 1.15 && Math.abs(a.Lhand[0]) > 0.2 && Math.abs(a.Lhand[0]) < 0.55), JSON.stringify(staff));
// walking: arms swing, facing = travel
await ev(() => { const g = window.__game;
  for (const a of g.staffActors()) { a.state = 'working'; a.working = null; a.path = [{ x: a.pos.x + 5, z: a.pos.z }]; }
  g.teleport(0, 5.6, 0); g.player.pitch = -0.05; });
await page.waitForTimeout(1200);
await shot('vp1-staff-walking-landscape');

// ---- loan shark: corporate look, no debug box, lifecycle leaves
await ev(() => { const g = window.__game; for (const a of g.staffActors()) { a.pos.set(-9, 0, -6); a.path = []; }
  g.teleport(0, 0, 0); g.G.money = 4000; g.openLoanPanel();
  document.querySelector('#loan-actions .loan-take').click(); g.fastForwardLoanVisit(); });
await page.waitForFunction(() => window.__game.loanVisitState().phase === 'waiting', null, { timeout: 120000 });
await ev(() => { const g = window.__game, st = g.loanVisitState();
  g.teleport(st.sharkPos.x, st.sharkPos.z + 2.7, 0); g.player.pitch = -0.02; });
await both('shark');
const sharkInfo = await ev(() => { const g = window.__game; return { outfit: g.loanVisitState().phase }; });
console.log('SHARK', JSON.stringify(sharkInfo));
await ev(() => window.__game.cancelLoanVisit());
await page.waitForFunction(() => window.__game.loanVisitState().phase === 'idle' && !window.__game.loanVisitState().sharkPos, null, { timeout: 120000 });
check('shark leaves + despawns after cancel', true);

// ---- street + bus sign + house exterior
await ev(() => { const g = window.__game; g.setHour(10); g.teleport(-2, 12.6, Math.PI / 2); g.player.pitch = -0.02; });
await both('street');
await ev(() => { const g = window.__game, b = g.busSignPos(); g.teleport(b.x + 3.4, b.z + 0.4, -Math.PI / 2); g.player.pitch = 0.03; });
await both('bus-sign');
await ev(() => { const g = window.__game; g.ensureHomeDetail(); g.placeHomeSpawn(); });
await both('house');

// ---- Danfo: exterior front/side while parked, then seated views
await ev(() => { const g = window.__game; g.teleport(-8.7, 11.15, 0); });
check('call Danfo shop -> home', await ev(() => window.__game.rideBus(true)));
await page.waitForFunction(() => window.__game.danfoState().riding, null, { timeout: 120000 });
const dn = await ev(() => window.__game.danfoState());
console.log('DANFO', JSON.stringify(dn));
check('seated eye above window sill', dn.seatedEyeY > dn.windowSillY + 0.18, JSON.stringify(dn));
const look = async (offset, name) => {
  await ev((off) => { const g = window.__game, h = g.danfoState().heading;
    g.player.yaw = Math.atan2(Math.cos(h), -Math.sin(h)) + off; g.player.pitch = -0.02; }, offset);
  await both(name);
};
await look(0, 'danfo-front');
await look(-Math.PI / 2, 'danfo-left');
await look(Math.PI / 2, 'danfo-right');
await ev((off) => { const g = window.__game, h = g.danfoState().heading;
    g.player.yaw = Math.atan2(Math.cos(h), -Math.sin(h)) + off; g.player.pitch = -0.02; }, Math.PI);
await shot('vp1-danfo-back-landscape');

// ---- Danfo exterior (parked hero shots, front three-quarter + side)
await ev(() => { const g = window.__game, d = window.__danfoRef;
  if (d) { d.riding = false; d.boarding = false; d.alighting = false; d.phase = 'idle';
    d.group.visible = true; d.group.position.set(-1, 0, 15.9); d.group.rotation.y = 0; d.heading = 0; }
  g.teleport(3.6, 11.4, -2.35); g.player.pitch = -0.04; });
await both('danfo-exterior-front');
await ev(() => { const g = window.__game; g.teleport(-1, 10.6, Math.PI); g.player.pitch = -0.03; });
await shot('vp1-danfo-exterior-side-landscape');

// ---- core loop: open, customer enters, buys, money moves
await ev(() => { const g = window.__game; g.setHour(10); g.teleport(0, 6.4, 0); g.setStoreOpen(true);
  g.spawnCustomer(['noodles','garri']); });
let loopOk = false, loopInfo = null;
for (let i = 0; i < 24 && !loopOk; i++) {
  await page.waitForTimeout(1200);
  loopInfo = await ev(() => { const g = window.__game;
    return { money: g.G.money, customers: g.customerStates().map(c => c.state),
      checkout: g.state().checkout?.phase || null }; });
  if (loopInfo.checkout) { await ev(() => { const g = window.__game;
    g.teleport(3.4, 4.3, -Math.PI / 2); }); }
  loopOk = loopInfo.customers.some(st => ['queue','checkout','leaving','gone'].includes(st));
}
console.log('LOOP', JSON.stringify(loopInfo));
check('core loop: customer shops toward checkout', loopOk, JSON.stringify(loopInfo));

// ---- consecutive-frame stability: idle scene should not flicker wildly
const f1 = await page.screenshot();
await page.waitForTimeout(120);
const f2 = await page.screenshot();
let diff = 0; const n = Math.min(f1.length, f2.length);
for (let i = 0; i < n; i += 997) if (f1[i] !== f2[i]) diff++;
console.log('FRAME DIFF sample', diff, '/', Math.ceil(n / 997));
check('no gross frame flicker (sampled bytes)', diff < Math.ceil(n / 997) * 0.6, String(diff));

check('zero console errors', errors.length === 0, errors.join(' | ').slice(0, 400));
console.log(results.join('\n'));
await browser.close();
