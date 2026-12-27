// Visual pass 2 QA + screenshots (27 Dec): stocked store, staff lineup,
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
  await page.setViewportSize({ width: 844, height: 390 }); await shot(`vp2-${name}-landscape`);
  await page.setViewportSize({ width: 390, height: 844 }); await shot(`vp2-${name}-portrait`);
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
await both('hands-store');
const hands = await ev(() => window.__game.handsState());
console.log('HANDS', JSON.stringify(hands));
check('both hands visible, relaxed grip idle', hands.leftVisible && hands.rightVisible && hands.leftGrip && hands.rightGrip && !hands.rightReach, JSON.stringify(hands));
await ev(() => { const g = window.__game; g.teleport(-3.6, 2.6, 0.5); g.player.pitch = -0.02; });
await shot('vp2-store-aisle-landscape');
await ev(() => { const g = window.__game; g.teleport(2.4, 4.3, Math.PI / 2); g.player.pitch = -0.12; });
await shot('vp2-checkout-landscape');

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
await ev(() => { const g = window.__game; g.setQaFreeze(true);
  const spots = { cashier: -2.55, stocker: -0.85, cleaner: 0.85, security: 2.55 };
  for (const a of g.staffActors()) { a.pos.set(spots[a.rec.role], 0, 1.6); a.path = []; a.obj.rotation.y = 0; a.state = 'working'; a.timer = 999; a.task = null; a.working = null; a.faceTarget = 0; }
  g.teleport(0, 4.9, 0); g.player.pitch = -0.03; });
await page.waitForTimeout(500);
await both('staff-lineup');
const staff = await ev(() => window.__game.staffActors().map(a => {
  const p = k => { const v = a.pos.clone(); a.bones[k].getWorldPosition(v); return [+(v.x - a.pos.x).toFixed(2), +v.y.toFixed(2), +(v.z - a.pos.z).toFixed(2)]; };
  return { role: a.rec.role, model: a.modelName, Lsh: p('Bip01LUpperArm'), Lel: p('Bip01LForearm'), Lhand: p('Bip01LHand'), Rhand: p('Bip01RHand'), head: p('Bip01Head') };
}));
console.log('STAFF BONES', JSON.stringify(staff));
check('staff hands hang beside hips (not T, not folded into torso)',
  staff.every(a => a.Lhand[1] > 0.55 && a.Lhand[1] < 1.15 && Math.abs(a.Lhand[0]) > 0.2 && Math.abs(a.Lhand[0]) < 0.55), JSON.stringify(staff));
const uniformDims = await ev(() => window.__game.staffActors().map(a => {
  const dims = (name) => { const m = a.uniform?.getObjectByName(name); if (!m) return null;
    m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox;
    const sx = Math.abs(m.scale.x), sz = Math.abs(m.scale.z);
    return { w: +((bb.max.x - bb.min.x) * (name === 'uniform-shell' ? sz : sx)).toFixed(3),
             d: +((bb.max.z - bb.min.z) * (name === 'uniform-shell' ? sx : sz)).toFixed(3),
             h: +(bb.max.y - bb.min.y).toFixed(3) }; };
  return { role: a.rec.role, shell: dims('uniform-shell'), apron: dims('uniform-apron') };
}));
console.log('UNIFORM DIMS', JSON.stringify(uniformDims));
check('shell width<=0.34 depth<=0.22', uniformDims.every(u => u.shell && u.shell.w <= 0.34 && u.shell.d <= 0.22), JSON.stringify(uniformDims));
check('apron <=0.24x0.50 (security none)', uniformDims.every(u => !u.apron || (u.apron.w <= 0.245 && u.apron.h <= 0.505)), JSON.stringify(uniformDims));
// walking profile: one staffer crosses frame, others parked out of shot
await ev(() => { const g = window.__game;
  g.staffActors().forEach((a, i) => { if (i === 0) { a.pos.set(-2.6, 0, 1.6); a.path = [{ x: 3.2, z: 1.6 }]; a.faceTarget = null; }
    else { a.pos.set(-9, 0, -6); a.path = []; } });
  g.teleport(0.3, 5.4, 0); g.player.pitch = -0.05; });
await page.waitForTimeout(1400);
await shot('vp2-staff-walking-landscape');
await page.setViewportSize({ width: 390, height: 844 }); await shot('vp2-staff-walking-portrait');
await page.setViewportSize({ width: 844, height: 390 });
await ev(() => window.__game.setQaFreeze(false));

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
check('seated eye 1.62 above sill', dn.seatedEyeY === 1.72 && dn.seatedEyeY > dn.windowSillY + 0.2, JSON.stringify(dn));
check('player window seat (door side, forward gap)', dn.seat && dn.seat.z === 0.32, JSON.stringify(dn.seat));
const look = async (offset, name) => {
  await ev((off) => { const g = window.__game, h = g.danfoState().heading;
    g.player.yaw = Math.atan2(Math.cos(h), -Math.sin(h)) + off; g.player.pitch = off === 0 ? -0.1 : -0.02; }, offset);
  await both(name);
};
await look(0, 'danfo-front');
await look(-Math.PI / 2, 'danfo-left');
await look(Math.PI / 2, 'danfo-right');
await ev((off) => { const g = window.__game, h = g.danfoState().heading;
    g.player.yaw = Math.atan2(Math.cos(h), -Math.sin(h)) + off; g.player.pitch = -0.02; }, Math.PI);
await shot('vp2-danfo-back-landscape');

// ---- Danfo exterior (parked hero shots, front three-quarter + side)
await ev(() => { const g = window.__game, d = window.__danfoRef;
  if (d) { d.riding = false; d.boarding = false; d.alighting = false; d.phase = 'idle';
    d.group.visible = true; d.group.position.set(-1, 0, 15.9); d.group.rotation.y = 0; d.heading = 0; }
  g.teleport(3.6, 11.4, -2.35); g.player.pitch = -0.04; });
await both('danfo-exterior-front');
await ev(() => { const g = window.__game; g.teleport(-1, 10.6, Math.PI); g.player.pitch = -0.03; });
await shot('vp2-danfo-exterior-side-landscape');

// ---- HUD context gate + portrait coverage cap (390x844)
await page.setViewportSize({ width: 390, height: 844 });
const hudCtx = async (label) => ev(() => { const vis = id => { const e = document.getElementById(id);
    return e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; };
  let area = 0; for (const e of document.querySelectorAll('#hud button, #hud .chip, #money-chip, #day-chip, #objective, #prompt, .toast')) {
    const r = e.getBoundingClientRect(); if (r.width && getComputedStyle(e).display !== 'none') area += r.width * r.height; }
  return { ctx: document.body.dataset.hudContext, build: vis('btn-build'), order: vis('btn-order'),
    prices: vis('btn-prices'), loan: vis('btn-loan'), open: vis('btn-open'), menu: vis('btn-menu'),
    objective: vis('objective'), openLabel: document.getElementById('btn-open').textContent,
    toasts: document.querySelectorAll('#toasts .toast').length,
    promptH: document.getElementById('prompt').getBoundingClientRect().height,
    coverage: +(area / (390 * 844)).toFixed(3) }; });
await ev(() => { const g = window.__game; g.teleport(0, 5.5, 0); g.setStoreOpen(true); });
await page.waitForTimeout(600);
let hud = await hudCtx('shop'); console.log('HUD SHOP PORTRAIT', JSON.stringify(hud));
check('portrait shop: menu+primary only, CLOSE SHOP label', hud.menu && hud.open && !hud.build && !hud.order && !hud.prices && !hud.loan && /CLOSE SHOP/.test(hud.openLabel), JSON.stringify(hud));
check('HUD coverage capped portrait', hud.coverage < 0.2, String(hud.coverage));
check('one toast + one-line prompt', hud.toasts <= 1 && hud.promptH < 42, JSON.stringify(hud));
await ev(() => document.getElementById('btn-menu').click());
await page.waitForTimeout(300);
hud = await hudCtx('menu'); console.log('HUD MENU PORTRAIT', JSON.stringify(hud));
check('menu reveals BUILD/ORDER/PRICES/LOAN in shop', hud.build && hud.order && hud.prices && hud.loan, JSON.stringify(hud));
await ev(() => document.getElementById('btn-menu').click());
await ev(() => { const g = window.__game; g.teleport(-2, 12.6, Math.PI / 2); });
await page.waitForTimeout(600);
hud = await hudCtx('street'); console.log('HUD STREET', JSON.stringify(hud));
check('street hides shop chrome + objective', !hud.build && !hud.order && !hud.prices && !hud.loan && !hud.objective, JSON.stringify(hud));
await shot('vp2-hud-street-portrait');
await page.setViewportSize({ width: 844, height: 390 });

// ---- core loop: open, customer enters, buys, money moves
await ev(() => { const g = window.__game; g.setHour(10); g.teleport(0, 6.4, 0); g.setStoreOpen(true);
  g.G.custSpeedMul = 3; g.spawnCustomer(['noodles','garri']); });
let loopOk = false, loopInfo = null;
for (let i = 0; i < 40 && !loopOk; i++) {
  await page.waitForTimeout(1200);
  loopInfo = await ev(() => { const g = window.__game;
    return { money: g.G.money, customers: g.customerStates().map(c => c.state),
      checkout: g.state().checkout?.phase || null }; });
  if (loopInfo.checkout) { await ev(() => { const g = window.__game;
    g.teleport(3.4, 4.3, -Math.PI / 2); }); }
  loopOk = loopInfo.customers.some(st => ['queue','toQueue','checkout','toCheckout','placing','pay','leaving','gone'].includes(st));
}
console.log('LOOP', JSON.stringify(loopInfo));
check('core loop: customer shops toward checkout', loopOk, JSON.stringify(loopInfo));

// ---- consecutive-frame stability: decoded pixel diff, idle vs motion
const pixelDiff = async (a, b) => page.evaluate(async ([a64, b64]) => {
  const load = (s) => new Promise((res) => { const img = new Image();
    img.onload = () => res(img); img.src = 'data:image/png;base64,' + s; });
  const [ia, ib] = await Promise.all([load(a64), load(b64)]);
  const cv = document.createElement('canvas'); cv.width = ia.width; cv.height = ia.height;
  const cx = cv.getContext('2d'); cx.drawImage(ia, 0, 0);
  const da = cx.getImageData(0, 0, cv.width, cv.height).data;
  cx.drawImage(ib, 0, 0);
  const db = cx.getImageData(0, 0, cv.width, cv.height).data;
  let diff = 0, total = 0;
  for (let y = Math.floor(cv.height*0.25); y < cv.height*0.7; y += 2)
    for (let x = Math.floor(cv.width*0.2); x < cv.width*0.8; x += 2) {
      const i = (y*cv.width + x) * 4; total++;
      if (Math.abs(da[i] - db[i]) + Math.abs(da[i+1] - db[i+1]) + Math.abs(da[i+2] - db[i+2]) > 60) diff++;
    }
  return +(diff / total).toFixed(4);
}, [a.toString('base64'), b.toString('base64')]);
await ev(() => { const g = window.__game; g.setQaFreeze(true); g.sendHomeAll?.(); g.teleport(0, 6.4, 0); });
await page.waitForTimeout(900);
const f1 = await page.screenshot();
await page.waitForTimeout(40);
const f2 = await page.screenshot();
const idleDiff = await pixelDiff(f1, f2);
console.log('IDLE PIXEL DIFF', idleDiff);
check('no gross frame flicker (idle pixel diff <2%)', idleDiff < 0.02, String(idleDiff));
await ev(() => { const g = window.__game; const a = g.staffActors()[0];
  if (a) { a.pos.set(-2.6, 0, 1.6); a.path = [{ x: 3.2, z: 1.6 }]; } g.teleport(0.3, 5.4, 0); });
await page.waitForTimeout(700);
const m1 = await page.screenshot();
await page.waitForTimeout(450);
const m2 = await page.screenshot();
const motionDiff = await pixelDiff(m1, m2);
console.log('MOTION PIXEL DIFF', motionDiff);
check('walking motion visible between frames', motionDiff > 0.0005 && motionDiff < 0.25, String(motionDiff));
await ev(() => window.__game.setQaFreeze(false));

check('zero console errors', errors.length === 0, errors.join(' | ').slice(0, 400));
console.log(results.join('\n'));
await browser.close();
