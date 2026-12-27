// Focused QA: reopen reversible, bicycle, staff protest/absence,
// radio Money/4U/NEPA, Danfo fare debt.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
let pass = 0, fail = 0;
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); ok ? pass++ : fail++; if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e.stack || e)));
const ev = (fn, arg) => page.evaluate(fn, arg);
const shot = async (name) => { await page.waitForTimeout(700); await page.screenshot({ path: `screenshots/${name}.png` }); console.log('SHOT', name); };
const waitFn = (fn, timeout = 30000) => page.waitForFunction(fn, null, { timeout });

await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await waitFn(() => window.__game?.state().modelsReady, 240000);
await ev(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); g.G.money += 300000;
  g.setPowerProfile('stable', []); g.setHour(10); g.G.shopLock = 'unlocked'; g.teleport(0.8, 6.4, 0); g.setStoreOpen(true); });
await page.waitForTimeout(600);

// --- reversible OPEN/CLOSE/LOCK ---
await ev(() => window.__game.setStoreOpen(false));
await page.waitForTimeout(500);
let st = await ev(() => ({ open: window.__game.G.open, lock: window.__game.shopLockState().phase,
  btn: document.getElementById('btn-open').textContent }));
console.log('CLOSED STATE', JSON.stringify(st));
check('close -> closing, button REOPEN (no forced lock)', !st.open && st.lock === 'closing' && /REOPEN/.test(st.btn), JSON.stringify(st));
await ev(() => window.__game.setStoreOpen(true));
await page.waitForTimeout(500);
st = await ev(() => ({ open: window.__game.G.open, lock: window.__game.shopLockState().phase,
  btn: document.getElementById('btn-open').textContent }));
check('mistaken close -> reopen immediately, unlocked', st.open && st.lock === 'unlocked' && st.btn === 'CLOSE', JSON.stringify(st));
// shutter down then reopen auto-raises
await ev(() => { const g = window.__game; g.setStoreOpen(false); g.teleport(0.8, 9.6, 0); g.advanceShopLock(); });
await waitFn(() => window.__game.shopLockState().phase === 'shutterDown', 30000).catch(() => {});
await ev(() => window.__game.setStoreOpen(true));
await waitFn(() => window.__game.G.open && window.__game.shopLockState().phase === 'unlocked', 30000).catch(() => {});
st = await ev(() => ({ open: window.__game.G.open, lock: window.__game.shopLockState().phase }));
check('shutter down -> reopen raises + opens, no padlock', st.open && st.lock === 'unlocked', JSON.stringify(st));
// padlocked -> unlock+open from shutter
await ev(() => { const g = window.__game; g.setStoreOpen(false); g.teleport(0.8, 9.6, 0); g.advanceShopLock(); });
await waitFn(() => window.__game.shopLockState().phase === 'shutterDown', 30000).catch(() => {});
await ev(() => window.__game.advanceShopLock());
await waitFn(() => window.__game.shopLockState().phase === 'locked', 30000).catch(() => {});
st = await ev(() => ({ lock: window.__game.shopLockState().phase, btn: document.getElementById('btn-open').textContent }));
check('padlocked state clear UNLOCK+OPEN', st.lock === 'locked' && /UNLOCK/.test(st.btn), JSON.stringify(st));
await ev(() => window.__game.setStoreOpen(true));
await waitFn(() => window.__game.G.open && window.__game.shopLockState().phase === 'unlocked', 40000).catch(() => {});
st = await ev(() => ({ open: window.__game.G.open, lock: window.__game.shopLockState().phase }));
check('padlocked -> unlock raises + opens', st.open && st.lock === 'unlocked', JSON.stringify(st));

// --- bicycle ---
await ev(() => { const g = window.__game; g.teleport(5.6, 11.4, 0); g.player.pitch = -0.1; });
await page.waitForTimeout(600);
console.log('BIKE PROMPT', await ev(() => window.__game.prompt()));
await shot('bicycle-parked-front-store-portrait');
check('bicycle prompt mount', /Mount bicycle/.test(await ev(() => window.__game.prompt())));
await ev(() => window.__game.interact());
await page.waitForTimeout(400);
let bk = await ev(() => window.__game.bikeState());
check('mount bicycle', bk.riding, JSON.stringify(bk));
await page.keyboard.down('KeyW');
await page.waitForTimeout(3500);
bk = await ev(() => window.__game.bikeState());
console.log('BIKE PEDAL', JSON.stringify(bk));
check('pedal speed + movement east', bk.speed > 2 && bk.x > 7, JSON.stringify(bk));
await shot('bicycle-riding-portrait');
await page.keyboard.down('KeyD');
await page.waitForTimeout(1500);
await page.keyboard.up('KeyD');
bk = await ev(() => window.__game.bikeState());
check('steer changes heading', Math.abs(bk.heading) > 0.15, JSON.stringify(bk));
await page.keyboard.up('KeyW');
await page.keyboard.down('KeyS');
await page.waitForTimeout(2500);
await page.keyboard.up('KeyS');
bk = await ev(() => window.__game.bikeState());
check('brake slows bicycle', Math.abs(bk.speed) < 1.2, JSON.stringify(bk));
check('bell rings', await ev(() => window.__game.ringBikeBell() === true));
await ev(() => window.__game.interact());
await page.waitForTimeout(500);
bk = await ev(() => ({ bike: window.__game.bikeState(), prompt: window.__game.prompt() }));
console.log('BIKE PARKED', JSON.stringify(bk));
check('park/dismount, position kept', !bk.bike.riding && bk.bike.x > 6, JSON.stringify(bk));
await ev(() => window.__game.saveGame());
await page.goto('http://localhost:4174/?lowend=1', { waitUntil: 'domcontentloaded' });({ waitUntil: 'domcontentloaded' });
await waitFn(() => window.__game?.state().modelsReady, 240000);
await ev(() => { const g = window.__game; g.start(); g.finishTutorial?.(); });
await page.waitForTimeout(800);
bk = await ev(() => window.__game.bikeState());
check('bicycle position saves/reloads', bk.x > 6 && !bk.riding, JSON.stringify(bk));

// --- staff protest / absence ---
await ev(() => { const g = window.__game; g.teleport(0.8, 11.5, 0); g.G.shopLock = 'unlocked'; g.setStoreOpen(true);
  g.G.money += 100000; g.setHour(10); g.setPowerProfile('stable', []);
  const st = g.ensureStaffState(); st.roster = []; st.protest = { active: false, day: 0, promisedDay: 0, ignoredDay: 0, chantT: 0, repT: 0 }; st.notices = [];
  const c1 = st.candidates.find(c => c.preferred === 'cashier'); g.hireCandidate(c1.id, 'cashier', 'full');
  const c2 = st.candidates.find(c => c.preferred === 'cleaner'); g.hireCandidate(c2.id, 'cleaner', 'full');
  for (const r of st.roster) { r.unpaid = 3000; r.strikes = 2; r.morale = 45; r.absenceCheckedDay = g.G.day; }
  g.checkStaffProtest(); });
await page.waitForTimeout(6000);
let sp = await ev(() => window.__game.staffProtestState());
console.log('STAFF PROTEST', JSON.stringify(sp));
check('unpaid wages -> protest placards/refusal', sp.active && sp.protesters.length === 2 && sp.placards >= 1 && sp.protestActors.length >= 1, JSON.stringify(sp));
await shot('staff-protest-placards-portrait');
const rep0 = await ev(() => window.__game.G.reputation);
await ev(() => window.__game.ignoreProtest());
sp = await ev(() => ({ protest: window.__game.staffProtestState(), rep: window.__game.G.reputation }));
check('ignore -> reputation drop, protest continues', sp.protest.active && sp.rep < rep0, JSON.stringify(sp));
await ev(() => window.__game.payPartWages(.5));
sp = await ev(() => window.__game.staffProtestState());
check('part-pay 50% owed halves, protest continues', sp.wageDue === 3000 && sp.active, JSON.stringify(sp));
await ev(() => window.__game.promiseWages(2));
sp = await ev(() => window.__game.staffProtestState());
check('promise date pauses protest', !sp.active && sp.promisedDay > 0, JSON.stringify(sp));
await ev(() => { const g = window.__game; g.ensureStaffState().protest.promisedDay = g.G.day - 1; g.checkStaffProtest(); });
sp = await ev(() => window.__game.staffProtestState());
check('broken promise -> protest resumes', sp.active, JSON.stringify(sp));
await ev(() => window.__game.negotiateWages());
sp = await ev(() => window.__game.staffProtestState());
check('negotiate 70% ends protest owed 0', !sp.active && sp.wageDue === 0, JSON.stringify(sp));
await ev(() => { const g = window.__game; g.forceStaffAbsence(g.ensureStaffState().roster[0].id, 'rain'); });
await page.waitForTimeout(800);
sp = await ev(() => window.__game.staffProtestState());
check('absence notice uncovered', sp.absences.length === 1 && sp.absences[0].reason === 'rain' && !sp.absences[0].covered, JSON.stringify(sp));
await ev(() => window.__game.callInBackup('cashier'));
await page.waitForTimeout(3000);
sp = await ev(() => ({ protest: window.__game.staffProtestState(), actors: window.__game.staffState().actors }));
check('backup call-in covers', sp.protest.absences[0].covered && sp.actors.some(a => a.role === 'cashier' && !a.leaving), JSON.stringify(sp));
await ev(() => { const g = window.__game; const r = g.ensureStaffState().roster[1]; r.unpaid = 2000; g.fireStaff(r.id); });
sp = await ev(() => window.__game.staffState());
check('fire owed -> former owed kept', sp.formerOwed.some(f => f.amount >= 2000), JSON.stringify(sp.formerOwed));
await ev(() => window.__game.payAllWages());

// --- radio Money / 4U / NEPA ---
await ev(() => { const g = window.__game; g.teleport(0, 4, 0); g.G.shopLock = 'unlocked'; g.setStoreOpen(true);
  g.G.assets.radio = true; g.G.assets.radioOn = true; g.G.assets.speakerPos = [{ x: 2, z: 4, rot: 0 }];
  g.setPowerProfile('stable', []); g.setHour(14); g.unlockAudio(); });
await page.waitForTimeout(800);
for (const [ci, introKey, songKey] of [[1, 'highlifeArtistIntroMoneyV8', 'songMoney'], [0, 'areaArtistIntro4U2V10', 'song4U']]) {
  const setup = await ev(([c, ik]) => {
    const g = window.__game; g.G.assets.radioChannel = c; g.setHour(14);
    return { idx: g.radioPlayKey(ik), keys: g.radioPlaylistKeys().slice(0, 5) };
  }, [ci, introKey]);
  console.log('RADIO SETUP', songKey, JSON.stringify(setup));
  if (setup.idx < 0) { check(`radio ${songKey} intro in current queue`, false, JSON.stringify(setup)); continue; }
  await waitFn(() => window.__game.radioInfo().role === 'intro', 25000).catch(() => {});
  let info = await ev(() => window.__game.radioInfo());
  const introOk = info.segKey === introKey;
  await ev(() => window.__game.radioSeekEnd());
  await waitFn(() => window.__game.radioInfo().role === 'song', 25000).catch(() => {});
  await page.waitForTimeout(1500);
  info = await ev(() => window.__game.radioInfo());
  const songOk = info.songKey === songKey && info.playing && info.vol > 0.03;
  await ev(() => window.__game.radioSeekEnd());
  await waitFn(() => window.__game.radioInfo().role === 'outro', 30000).catch(() => {});
  info = await ev(() => window.__game.radioInfo());
  check(`radio ${songKey} intro->audible->outro`, introOk && songOk && info.role === 'outro',
    JSON.stringify({ introOk, songOk, segKey: info.segKey, role: info.role }));
}
// NEPA cut/resume same song
await ev(() => { const g = window.__game; g.G.assets.radioChannel = 0; g.setHour(10); g.radioPlayKey('cruiseMusic'); });
await waitFn(() => window.__game.radioInfo().role === 'intro', 25000).catch(() => {});
await ev(() => window.__game.radioSeekEnd());
await waitFn(() => window.__game.radioInfo().role === 'song' && window.__game.radioInfo().playing, 25000).catch(() => {});
await page.waitForTimeout(1000);
const beforeCut = await ev(() => window.__game.radioInfo());
await ev(() => { const g = window.__game; g.G.genOn = false; g.setPowerProfile('long', [{ start: 0, end: 99999 }]); });
await page.waitForTimeout(2000);
const duringCut = await ev(() => ({ info: window.__game.radioInfo(), powerOut: window.__game.G.powerOut }));
console.log('NEPA CUT', JSON.stringify({ before: beforeCut.segKey, during: duringCut.info.segKey, playing: duringCut.info.playing, powerOut: duringCut.powerOut }));
check('NEPA cut pauses same song', duringCut.powerOut && duringCut.info.segKey === beforeCut.segKey && !duringCut.info.playing);
await ev(() => window.__game.setPowerProfile('stable', []));
await page.waitForTimeout(2000);
const afterCut = await ev(() => window.__game.radioInfo());
check('NEPA return resumes same song', afterCut.segKey === beforeCut.segKey && afterCut.playing && afterCut.vol > 0.03, JSON.stringify({ segKey: afterCut.segKey, playing: afterCut.playing, vol: afterCut.vol }));

// --- Danfo fare debt ---
await ev(() => { const g = window.__game; g.G.money = 100; g.G.danfoDebt = 0; g.G.shopLock = 'locked'; g.setStoreOpen(false);
  g.teleport(-116.2, -67.85, Math.PI); });
await page.waitForTimeout(600);
check('fare debt ride allowed', await ev(() => window.__game.rideBus(false) === true));
await waitFn(() => window.__game.danfoState().riding, 90000).catch(() => {});
check('fare debt ₦200 recorded', await ev(() => window.__game.G.danfoDebt === 200));
await waitFn(() => !window.__game.danfoState().riding && window.__game.danfoState().phase !== 'alighting', 150000).catch(() => {});
const dn = await ev(() => ({ danfo: window.__game.danfoState(), player: window.__game.state().player, area: window.__game.playerArea() }));
console.log('DANFO DEBT ARRIVE', JSON.stringify(dn));
check('debt ride arrives shop street', dn.area !== 'homeStreet' && dn.player.x > -30, JSON.stringify(dn));

console.log('ERRORS', JSON.stringify(errors.slice(0, 5)));
check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
console.log(`RESULT ${pass} pass ${fail} fail`);
await browser.close();
