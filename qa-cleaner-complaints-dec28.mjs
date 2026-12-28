// Cleaner slacking/dirty + staff complaint dialogue QA (Shem 2026-12-28).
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

const setup = await ev(() => {
  const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); g.setHour(10);
  g.G.money += 300000; g.G.open = true;
  g.buyFurniture('checkout'); g.setPlacement(5.4, 4.6, 0); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-4, -3, 0); g.confirmPlacement();
  const hired = [];
  for (const role of ['cleaner', 'cashier']) {
    const c = g.staffState().candidates.find(x => x.preferred === role) || g.staffState().candidates[0];
    const r = g.hireCandidate(c.id, role, 'full');
    if (r) hired.push({ id: r.id, role, name: r.name });
  }
  g.G.custSpeedMul = 2.5;
  g.teleport(0, 2, 0);
  return hired;
});
console.log('HIRED', JSON.stringify(setup));
await page.waitForFunction(() => window.__game.staffState().actors.length >= 2, null, { timeout: 120000 }).catch(() => {});

// spawn 8 dirt incl. one hard spot right against shelf, one by checkout
const spawned = await ev(() => {
  const g = window.__game;
  const spots = [[-2, 0, 'wrapper'], [0, -2, 'dust'], [2, 1, 'can'], [-6, 2, 'nylon'],
    [3, -4, 'bottle'], [-4, -1.6, 'dust'], [5.4, 3.2, 'wrapper'], [1, 4, 'water']];
  for (const [x, z, t] of spots) g.spawnTrash(x, z, t);
  return g.trashState();
});
console.log('DIRT START', JSON.stringify(spawned));
check('8 dirt spawned', spawned.count === 8, `${spawned.count} clean ${spawned.cleanliness}%`);

// watch cleaner progress: count must fall, taskLabel must show progress
const t0 = Date.now(); let labels = new Set(), minCount = 8, cleaned = 0;
while (Date.now() - t0 < 150000) {
  const s = await ev(() => ({ trash: window.__game.trashState(),
    actors: window.__game.staffState().actors }));
  minCount = Math.min(minCount, s.trash.count);
  cleaned = s.trash.cleanedToday;
  const cl = s.actors.find(a => a.role === 'cleaner');
  if (cl?.taskLabel) labels.add(cl.taskLabel);
  if (s.trash.count === 0) break;
  await page.waitForTimeout(800);
}
console.log('LABELS', [...labels].slice(0, 12).join(' | '));
const endTrash = await ev(() => window.__game.trashState());
console.log('DIRT END', JSON.stringify(endTrash), 'secs', ((Date.now() - t0) / 1000).toFixed(1));
check('cleaner cleared ALL dirt (no stall)', endTrash.count === 0, `min ${minCount} cleanedToday ${endTrash.cleanedToday}`);
check('cleanliness back to 100%', endTrash.cleanliness === 100);
check('visible progress labels shown', [...labels].some(l => /cleaning \w+ \d+%/.test(l) || /going to clean/.test(l)));

// complaint dialogue: force break complaint on cashier, walk-to-boss state
const talk = await ev(() => {
  const g = window.__game;
  g.teleport(0, 2, 0);
  const ok = g.forceComplaint('cashier', 'break');
  const a = g.staffState().actors.find(x => x.role === 'cashier');
  return { ok, state: a?.state, complaint: a?.complaint, morale: a?.morale };
});
console.log('TALK', JSON.stringify(talk));
check('complaint state + pending', talk.ok && talk.state === 'complaint' && talk.complaint === 'break');
await page.waitForTimeout(6000);
const walked = await ev(() => {
  const g = window.__game;
  const a = g.staffState().actors.find(x => x.role === 'cashier');
  return { state: a?.state, x: a?.x, z: a?.z, label: a?.taskLabel };
});
console.log('WALKED', JSON.stringify(walked));
check('staff walks toward boss', walked.state === 'complaint' && Math.hypot(walked.x - 0, walked.z - 2) < 4.5,
  `${walked.x},${walked.z}`);

// open dialogue, choose fix (break approve + earlier slot)
const resolved = await ev(() => {
  const g = window.__game;
  const rec = g.ensureStaffState().roster.find(r => r.role === 'cashier');
  const before = { morale: rec.morale, slot: rec.breakSlotMin || 0 };
  g.openStaffTalk(rec.id);
  const panelText = document.getElementById('panel-body')?.textContent || '';
  const ok = g.resolveStaffComplaint('fix');
  return { ok, before, after: { morale: rec.morale, slot: rec.breakSlotMin || 0,
    approvedDay: rec.breakApprovedDay, day: g.G.day, pending: rec.pendingComplaint },
    panelHasChoices: /APPROVE BREAK/.test(panelText) && /BONUS/.test(panelText) && /DISMISS/.test(panelText) };
});
console.log('RESOLVED', JSON.stringify(resolved));
check('dialogue shows fix/bonus/dismiss choices', resolved.panelHasChoices);
check('fix: morale up, break earlier + approved tomorrow',
  resolved.ok && resolved.after.morale > resolved.before.morale
  && resolved.after.slot < resolved.before.slot
  && resolved.after.approvedDay === resolved.after.day + 1
  && !resolved.after.pending);

// dismiss consequence on cleaner (dirty complaint)
const dismissed = await ev(() => {
  const g = window.__game;
  g.forceComplaint('cleaner', 'dirty');
  const rec = g.ensureStaffState().roster.find(r => r.role === 'cleaner');
  const before = rec.morale;
  g.openStaffTalk(rec.id);
  g.resolveStaffComplaint('dismiss');
  return { before, after: rec.morale, pending: rec.pendingComplaint };
});
console.log('DISMISSED', JSON.stringify(dismissed));
check('dismiss: morale -11, complaint cleared',
  Math.round(dismissed.before - dismissed.after) === 11 && !dismissed.pending);

await ev(() => { window.__game.teleport(-4.8, -1.0, 0); });
await page.waitForTimeout(600);
await page.screenshot({ path: 'screenshots/cleaner-complaints-portrait.png' });
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS', errors.length, errors.slice(0, 3).join(' | '));
check('zero console errors', errors.length === 0);
await browser.close();
