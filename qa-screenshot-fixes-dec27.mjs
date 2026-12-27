// Screenshot-fix batch QA (27 Dec): bus signposts, Danfo seated view,
// loan shark lifecycle/appearance, hands, staff facing/uniform/rigs.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const errors = [], results = [];
const check = (name, ok, extra = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
const ev = (fn, arg) => page.evaluate(fn, arg);
const shot = async (name) => { await page.waitForTimeout(650); await page.screenshot({ path: `screenshots/${name}.png` }); console.log('SHOT', name); };
await page.goto('http://localhost:5173/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); g.G.money += 300000; g.setHour(9); g.setStoreOpen(true); });

// ---- bus signposts portrait + landscape
await ev(() => { const g = window.__game, b = g.busSignPos(); g.teleport(b.x + 3.1, b.z, -Math.PI / 2); g.player.pitch = 0.02; });
await shot('fix-bus-sign-shop-portrait');
await page.setViewportSize({ width: 844, height: 390 });
await shot('fix-bus-sign-shop-landscape');
await ev(() => { const g = window.__game, b = g.homeBusSignPos(); g.teleport(b.x, b.z + 3.1, 0); g.player.pitch = 0.02; });
await shot('fix-bus-sign-home-landscape');
await page.setViewportSize({ width: 390, height: 844 });
await shot('fix-bus-sign-home-portrait');

// ---- hands portrait/landscape, look extremes (no visible stump)
await ev(() => { const g = window.__game; g.teleport(0, 3, 0); g.player.pitch = -0.55; });
await shot('fix-hands-portrait-down');
await ev(() => { window.__game.player.pitch = 0.55; });
await shot('fix-hands-portrait-up');
await page.setViewportSize({ width: 844, height: 390 });
await ev(() => { window.__game.player.pitch = -0.55; });
await shot('fix-hands-landscape-down');
await ev(() => { window.__game.player.pitch = 0.55; });
await shot('fix-hands-landscape-up');

// ---- staff: hire all roles, lineup + walking facing
await page.waitForFunction(() => window.__allModelsReady, null, { timeout: 240000 }).catch(() => {});
await ev(() => { const g = window.__game; g.setHour(9);
  for (const role of ['cashier', 'stocker', 'cleaner', 'security']) {
    const cand = g.G.staff.candidates.find(c => c.preferred === role);
    if (cand) g.hireCandidate(cand.id, role, 'full');
  }
  for (const rec of g.G.staff.roster) { rec.absenceCheckedDay = g.G.day; rec.absentDay = 0; rec.refusedDay = 0; }
});
await page.waitForFunction(() => window.__game.staffState().actors.length >= 4, null, { timeout: 180000 });
await page.waitForTimeout(3500);
await ev(() => { const g = window.__game; const spots = { cashier: -2.55, stocker: -0.85, cleaner: 0.85, security: 2.55 };
  for (const a of g.staffActors()) { a.pos.set(spots[a.rec.role], 0, 1.6); a.path = []; a.obj.rotation.y = 0; a.state = 'break'; a.timer = 999; a.working = null; }
  g.teleport(0, 4.9, 0); g.player.pitch = -0.03; });
await page.waitForTimeout(120); await page.screenshot({ path: 'screenshots/fix-staff-lineup-landscape.png' }); console.log('SHOT fix-staff-lineup-landscape');
let staff = await ev(() => window.__game.staffActors().map(a => {
  const p = k => { const v = a.pos.clone(); a.bones[k].getWorldPosition(v); return [+(v.x - a.pos.x).toFixed(2), +v.y.toFixed(2), +(v.z - a.pos.z).toFixed(2)]; };
  return { role: a.rec.role, model: a.modelName, outfit: a.outfit, Lhand: p('Bip01LHand'), Rhand: p('Bip01RHand') };
}));
console.log('STAFF', JSON.stringify(staff));
check('staff arms hang (no T-pose)', staff.every(a => a.Lhand[1] < 1.12 && a.Rhand[1] < 1.12 && Math.abs(a.Lhand[0]) < 0.48 && Math.abs(a.Rhand[0]) < 0.48), JSON.stringify(staff));
// walking toward travel: send them east, sample facing vs velocity
await ev(() => { const g = window.__game;
  for (const a of g.staffActors()) { a.state = 'working'; a.working = null; a.path = [{ x: a.pos.x + 4.5, z: a.pos.z }]; }
  g.teleport(0, 5.4, 0); g.player.pitch = -0.05; });
await page.waitForTimeout(1600);
await shot('fix-staff-walking-landscape');
staff = await ev(() => window.__game.staffActors().map(a => ({
  role: a.rec.role, rotY: +a.obj.rotation.y.toFixed(2),
  vel: [+(a.vel?.x || 0).toFixed(2), +(a.vel?.z || 0).toFixed(2)],
  facingDot: +((Math.sin(a.obj.rotation.y) * (a.vel?.x || 0) + Math.cos(a.obj.rotation.y) * (a.vel?.z || 0)) / Math.max(0.01, Math.hypot(a.vel?.x || 0, a.vel?.z || 0))).toFixed(2),
})));
console.log('STAFF WALK', JSON.stringify(staff));
check('staff face travel direction (no moonwalk)', staff.every(a => a.facingDot > 0.65), JSON.stringify(staff));
await page.setViewportSize({ width: 390, height: 844 });
await shot('fix-staff-walking-portrait');

// ---- loan shark appearance + lifecycle
await ev(() => { const g = window.__game; g.teleport(0, 0, 0); g.G.money = 4000; g.openLoanPanel();
  document.querySelector('#loan-actions .loan-take').click(); g.fastForwardLoanVisit(); });
await page.waitForFunction(() => window.__game.loanVisitState().phase === 'waiting', null, { timeout: 120000 });
let loan = await ev(() => { const g = window.__game, st = g.loanVisitState(), p = g.state().player;
  g.teleport(st.sharkPos.x, st.sharkPos.z + 2.6, 0); g.player.pitch = -0.02;
  return st; });
console.log('SHARK WAIT', JSON.stringify(loan));
await page.setViewportSize({ width: 844, height: 390 });
await shot('fix-shark-front-landscape');
await ev(() => { const g = window.__game, st = g.loanVisitState();
  g.teleport(st.sharkPos.x + 2.6, st.sharkPos.z, -Math.PI / 2); g.player.pitch = -0.02; });
await shot('fix-shark-side-landscape');
// cancel/defer: leaves through door and despawns
await ev(() => window.__game.cancelLoanVisit());
await page.waitForFunction(() => window.__game.loanVisitState().phase === 'idle' && !window.__game.loanVisitState().sharkPos, null, { timeout: 120000 });
check('shark cancel: leaves + despawns', true);
// late-night timeout: ring again, jump clock past 22:24 while waiting
await ev(() => { const g = window.__game; g.setHour(21); g.teleport(0, 0, 0); g.openLoanPanel();
  document.querySelector('#loan-actions .loan-take').click(); g.fastForwardLoanVisit(); });
await page.waitForFunction(() => window.__game.loanVisitState().phase === 'waiting', null, { timeout: 120000 });
await ev(() => window.__game.setHour(22.8));
await page.waitForFunction(() => window.__game.loanVisitState().phase === 'idle' && !window.__game.loanVisitState().sharkPos, null, { timeout: 120000 });
check('shark late-night timeout: leaves + despawns, never stuck inside', true);
// sign a loan, miss installment, collectors walk out after arrears paid
await ev(() => { const g = window.__game; g.setHour(9); g.teleport(0, 0, 0); g.G.money = 4000; g.openLoanPanel();
  document.querySelector('#loan-actions .loan-take').click(); g.fastForwardLoanVisit(); });
await page.waitForFunction(() => window.__game.loanVisitState().phase === 'waiting', null, { timeout: 120000 });
await ev(() => { const g = window.__game, st = g.loanVisitState(), p = g.state().player;
  g.player.yaw = Math.atan2(st.sharkPos.x - p.x, -(st.sharkPos.z - p.z)); g.interact(); g.signLoan(); });
await page.waitForFunction(() => window.__game.loanVisitState().phase === 'idle', null, { timeout: 120000 });
loan = await ev(() => { const g = window.__game;
  g.endDay(false); g.startNextDay(); g.endDay(false); g.startNextDay();
  return g.loanState(); });
console.log('COLLECTORS', JSON.stringify(loan));
check('collectors arrive on missed installment', loan.collectors === 2, JSON.stringify(loan));
await ev(() => { const g = window.__game; g.teleport(0.8, 11.6, 0); g.player.pitch = -0.02; });
await page.setViewportSize({ width: 390, height: 844 });
await shot('fix-collectors-portrait');
loan = await ev(() => { const g = window.__game; g.G.money = 60000; g.repayLoan(g.loanState().arrears); return g.loanState(); });
console.log('COLLECTORS EXIT', JSON.stringify(loan));
check('arrears paid: collectors stop blocking + walk out', loan.collectors === 0 && loan.collectorsLeaving === 2, JSON.stringify(loan));
await page.waitForFunction(() => window.__game.loanState().collectorsLeaving === 0, null, { timeout: 120000 });
check('collectors despawn after walking out', true);

// ---- Danfo seated view front/left/right portrait + landscape
await ev(() => { const g = window.__game; document.querySelector('#loan').classList.add('hidden'); g.setHour(10); g.teleport(-8.7, 11.15, 0); });
check('call Danfo shop -> home', await ev(() => window.__game.rideBus(true)));
await page.waitForFunction(() => window.__game.danfoState().riding, null, { timeout: 120000 });
let dn = await ev(() => window.__game.danfoState());
console.log('DANFO', JSON.stringify(dn));
check('seated eye above window sill', dn.seatedEyeY > dn.windowSillY + 0.18, JSON.stringify(dn));
const look = async (offset, name) => {
  await ev((off) => { const g = window.__game, h = g.danfoState().heading;
    // player yaw: forward=(sin yaw,-cos yaw); bus forward=(cos h,sin h)
    g.player.yaw = Math.atan2(Math.cos(h), -Math.sin(h)) + off; g.player.pitch = -0.02; }, offset);
  await shot(name);
};
await page.setViewportSize({ width: 390, height: 844 });
await look(0, 'fix-danfo-front-portrait');
await look(-Math.PI / 2, 'fix-danfo-left-portrait');
await look(Math.PI / 2, 'fix-danfo-right-portrait');
await page.setViewportSize({ width: 844, height: 390 });
await look(0, 'fix-danfo-front-landscape');
await look(-Math.PI / 2, 'fix-danfo-left-landscape');
await look(Math.PI / 2, 'fix-danfo-right-landscape');

check('zero console errors', errors.length === 0, errors.join(' | ').slice(0, 400));
console.log(results.join('\n'));
await browser.close();
