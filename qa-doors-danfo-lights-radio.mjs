// Doors/walking + locked-inside escape + lights + Danfo + radio atomicity QA.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
let pass = 0, fail = 0;
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); ok ? pass++ : fail++; if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e.stack || e)));
const ev = (fn, arg) => page.evaluate(fn, arg);
const shot = async (name) => { await page.waitForTimeout(700); await page.screenshot({ path: `screenshots/${name}.png` }); console.log('SHOT', name); };
const waitFn = (fn, timeout = 30000) => page.waitForFunction(fn, null, { timeout });

await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await waitFn(() => window.__game?.state().modelsReady, 240000);
await ev(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); g.G.money += 300000;
  g.setPowerProfile('stable', []); g.setHour(10); g.G.shopLock = 'unlocked'; g.setStoreOpen(false); });

// ---------- walking house -> shop (real movement, no teleport legs) ----------
async function walkTo(x, z, timeout = 45000) {
  const t0 = Date.now(); let maxJump = 0, prev = await ev(() => ({ ...window.__game.state().player }));
  await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyW');
  try {
    while (Date.now() - t0 < timeout) {
      const p = await ev(([tx, tz]) => { const g = window.__game;
        g.player.yaw = Math.atan2(tx - g.player.pos.x, -(tz - g.player.pos.z)); g.player.pitch = -0.05;
        return { x: g.player.pos.x, z: g.player.pos.z, area: g.playerArea() }; }, [x, z]);
      maxJump = Math.max(maxJump, Math.hypot(p.x - prev.x, p.z - prev.z)); prev = p;
      if (Math.hypot(p.x - x, p.z - z) < 0.55) return { ...p, maxJump };
      await page.waitForTimeout(180);
    }
    return { ...prev, maxJump, timeout: true };
  } finally { await page.keyboard.up('KeyW'); await page.keyboard.up('ShiftLeft'); }
}
await ev(() => { const g = window.__game; g.ensureHomeDetail(); g.placeHomeSpawn(); });
await page.waitForTimeout(500);
let area = await ev(() => window.__game.playerArea());
check('spawn inside house', area === 'house', area);
// open front door from inside via interact
await ev(() => { const g = window.__game; g.teleport(-120.6, -76.2, Math.PI); });
await page.waitForTimeout(400);
console.log('FRONT DOOR PROMPT', await ev(() => window.__game.prompt()));
if (/Open front door/.test(await ev(() => window.__game.prompt()))) await ev(() => window.__game.interact());
await page.waitForTimeout(600);
let r = await walkTo(-120.6, -73.4);
check('walk house front door -> compound (no teleport)', r.area === 'compound' && r.maxJump < 1.2, JSON.stringify(r));
await ev(() => { const g=window.__game; g.teleport(-118.5,-73.6,Math.PI/2); g.player.pitch=-0.08; }); await ev(() => { const g=window.__game; g.teleport(-120.6,-76.4,Math.PI); g.player.pitch=-0.05; });
await shot('house-entrance-clear-inside-portrait');
const entrance = await ev(() => ({ sign: window.__game.homeBusSignPos(), colliders: window.__game.collidersNear(-120.6,-74.9,0.4) }));
console.log('ENTRANCE', JSON.stringify(entrance));
check('bus sign outside at actual stop, not in house', entrance.sign.z < -66 && entrance.sign.z > -70 && entrance.sign.x < -113, JSON.stringify(entrance.sign));
await ev(() => { const g=window.__game; g.teleport(-120.6,-72.6,0); g.player.pitch=-0.05; });
await shot('house-entrance-clear-outside-portrait');
await shot('doors-compound-gate-portrait'); await ev(() => window.__game.teleport(-120.6,-73.4,Math.PI));
await ev(() => window.__game.setExteriorDoor('compoundGate', true, false));
r = await walkTo(-116.2, -73.5); r = await walkTo(-116.2, -68.0);
check('walk compound gate -> home street -> Danfo pavement', Math.hypot(r.x + 116.2, r.z + 68) < 0.8 && r.maxJump < 1.2, JSON.stringify(r));
// Far apart: no pedestrian route, neither visible from other.
const sight = await ev(() => { const g=window.__game; g.teleport(-119,-70,2.25); g.player.pitch=-0.02;
  return {dist:Math.hypot(g.player.pos.x-0,g.player.pos.z-0),area:g.playerArea()}; });
await page.waitForTimeout(600); await shot('house-street-no-shop-visible-portrait');
check('house/shop far apart > camera far plane, shop not visible', sight.dist>95 && sight.area==='homeStreet', JSON.stringify(sight));
r = await walkTo(-104.8, -68, 30000);
const blocked = await walkTo(-90, -68, 6000);
check('no walk route house->shop (bounds/neighbourhood ends)', blocked.x < -103 && blocked.area==='homeStreet', JSON.stringify(blocked));
await ev(() => window.__game.teleport(0.8, 9.7, 0));
// side doors both ways
await ev(() => { const g = window.__game; g.setExteriorDoor('shopSide', true, false); g.teleport(-12.45, 5.65, Math.PI / 2); });
await page.waitForTimeout(500);
r = await walkTo(-9.8, 5.65);
check('walk alley -> shop side door -> inside', r.area === 'shop', JSON.stringify(r));
await ev(() => { const g=window.__game; g.teleport(-12.45,8.6,0); g.player.pitch=-0.05; }); await shot('doors-shop-side-alley-portrait'); await ev(() => window.__game.teleport(-9.8,5.65,-Math.PI/2));
r = await walkTo(-12.45, 5.65);
console.log('ALLEY DEBUG', JSON.stringify(await ev(() => ({colliders:window.__game.collidersNear(),customers:window.__game.customerStates(),staff:window.__game.staffActors().map(a=>({role:a.rec.role,x:a.pos.x,z:a.pos.z})),prompt:window.__game.prompt()}))));
check('walk shop side door -> alley', r.area !== 'shop' && r.x < -11 && !r.timeout, JSON.stringify(r));
await ev(() => { const g = window.__game; g.ensureHomeDetail(); g.setExteriorDoor('houseSide', true, false); g.teleport(-112.6, -79.25, -Math.PI / 2); });
await page.waitForTimeout(500);
r = await walkTo(-115.6, -79.25);
check('walk compound -> house side door -> inside', r.area === 'house', JSON.stringify(r));
r = await walkTo(-112.6, -79.25);
check('walk house side door -> compound', r.area === 'compound', JSON.stringify(r));
check('doorState teleport:false', await ev(() => window.__game.doorState().teleport === false));

// ---------- locked shop: outside unlock, inside escape every phase ----------
async function advanceLockUntil(targets, timeout = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const st = await ev(() => window.__game.shopLockState());
    if (targets.includes(st.phase)) return st;
    await ev(() => window.__game.advanceShopLock());
    await page.waitForTimeout(450);
  }
  return ev(() => window.__game.shopLockState());
}
await ev(() => { const g = window.__game; g.G.shopLock = 'locked'; g.G.landlordLocked = false; g.G.open=false; g.teleport(0.8, 10.6, 0); });
await page.waitForTimeout(500);
console.log('LOCKED OUTSIDE PROMPT', await ev(() => window.__game.prompt()));
let lock = await advanceLockUntil(['unlocked']);
check('house->locked shop arrival: unlock/raise from outside', lock.phase === 'unlocked', JSON.stringify(lock));
// inside locked -> latch prompt -> unlock -> exit
await ev(() => { const g = window.__game; g.teleport(0.8, 6.4, Math.PI); g.player.pitch=-0.08; g.G.shopLock = 'locked'; g.G.open=false; });
await page.waitForTimeout(600);
let prompt = await ev(() => window.__game.prompt());
console.log('LOCKED INSIDE PROMPT', prompt);
check('locked inside prompt names inside latch/side exit', /latch|side door/i.test(prompt), prompt);
await shot('doors-locked-inside-latch-portrait');
lock = await advanceLockUntil(['unlocked']);
check('locked inside: unlock+raise via latch', lock.phase === 'unlocked', JSON.stringify(lock));
r = await walkTo(0.8, 10.4);
check('exit shop front after inside unlock', r.area !== 'shop', JSON.stringify(r));
// every intermediate phase from inside can progress (no softlock)
for (const phase of ['closing', 'lowering', 'shutterDown', 'locking', 'locked', 'unlocking', 'unlockedDown', 'raising']) {
  await ev((ph) => { const g = window.__game; g.teleport(0.8, 6.4, 0); g.G.shopLock = ph; g.G.shopLockT = 0; }, phase);
  await page.waitForTimeout(250);
  const before = await ev(() => window.__game.shopLockState().phase);
  await ev(() => window.__game.advanceShopLock());
  await page.waitForTimeout(700);
  const after = await ev(() => window.__game.shopLockState().phase);
  check(`inside phase ${phase} progresses`, before !== after || ['lowering','locking','unlocking','raising'].includes(after), `${before}->${after}`);
}
await ev(() => { const g = window.__game; g.G.shopLock = 'unlocked'; });
// landlord locked: escape side door, auto-close, no re-entry bypass
await ev(() => { const g = window.__game; g.G.landlordLocked = true; g.G.shopLock = 'locked'; g.setExteriorDoor('shopSide', true, false); g.teleport(-9.8, 5.65, -Math.PI / 2); });
await page.waitForTimeout(400);
r = await walkTo(-12.45, 5.65);
await page.waitForTimeout(600);
let ds = await ev(() => window.__game.doorState());
check('landlord-locked inside escape via side door', r.x < -11, JSON.stringify(r));
check('landlord side door auto-closes behind escape', ds.doors.shopSide === false, JSON.stringify(ds));
prompt = await ev(() => window.__game.prompt());
check('alley landlord prompt refuses bypass', /landlord|rent/i.test(prompt), prompt);
await ev(() => { const g = window.__game; g.G.landlordLocked = false; g.G.shopLock = 'unlocked'; });

// ---------- lights ----------
await ev(() => { const g = window.__game; g.teleport(0, 4, 0); g.setHour(19.5); g.setShopLights(true, null, false); });
await page.waitForTimeout(800);
let ls = await ev(() => window.__game.lightState());
check('evening lights on lit', ls.lit && ls.pointIntensities.some(v => v > 0), JSON.stringify(ls));
await ev(() => window.__game.setShopLights(false, null, false));
await page.waitForTimeout(800);
ls = await ev(() => window.__game.lightState());
check('off all lights for closing -> dark, panels/points off', !ls.master && ls.dark && ls.pointIntensities.every(v => v === 0), JSON.stringify(ls));
await shot('lights-off-evening-portrait');
await ev(() => window.__game.setShopLights(true, 'aisles', false));
await page.waitForTimeout(600);
ls = await ev(() => window.__game.lightState());
check('zone on flips master on', ls.master && ls.effectiveZones.aisles, JSON.stringify(ls));
await ev(() => { const g = window.__game; g.setShopLights(true, null, false); g.setShopLights(false, 'sign', false); });
await page.waitForTimeout(500);
ls = await ev(() => window.__game.lightState());
check('individual sign zone off, interior lit', ls.lit && !ls.effectiveZones.sign, JSON.stringify(ls));
// lights panel UI portrait + landscape
await page.click('#btn-lights').catch(() => ev(() => document.getElementById('btn-lights').click()));
await page.waitForTimeout(700);
check('lights panel opens', await ev(() => /LIGHTS|Off all|OFF ALL/i.test(document.body.innerText)));
await shot('lights-panel-portrait');
await page.setViewportSize({ width: 844, height: 390 });
await page.waitForTimeout(700);
await shot('lights-panel-landscape');
await page.setViewportSize({ width: 390, height: 844 });
await ev(() => { const g = window.__game; g.setHour(10); g.setShopLights(false, null, false); g.saveGame(); });

// ---------- radio atomicity ----------
await ev(() => { const g = window.__game; g.teleport(0, 4, 0); g.G.shopLock = 'unlocked'; g.setStoreOpen(true);
  g.G.assets.radio = true; g.G.assets.radioOn = true; g.G.assets.speakerPos = [{ x: 2, z: 4, rot: 0 }];
  g.setPowerProfile('stable', []); g.setHour(10); g.unlockAudio(); });
await page.waitForTimeout(800);
const queueAudit = await ev(() => {
  const g = window.__game; let queues = 0, bad = [];
  for (let ci = 0; ci < 3; ci++) for (const b of ['morning','afternoon','evening','night'])
    for (const day of [1, 2, 3]) for (const cycle of [0, 1, 2]) {
      const q = g.radioQueue(ci, b, day, cycle, []); queues++;
      if (!q.validation.ok) bad.push([ci, b, day, cycle, q.validation.errors.slice(0, 3)]);
    }
  return { queues, bad: bad.slice(0, 5), badCount: bad.length };
});
console.log('RADIO QUEUE AUDIT', JSON.stringify(queueAudit));
check('all station/block/day/cycle queues atomic intro->song->outro', queueAudit.badCount === 0, JSON.stringify(queueAudit));
// failure injection BEFORE any song verified: abort song-money, intro must never play
await page.route('**/audio/radio/song-money.mp3', route => route.abort());
const failTest = await ev(async () => {
  const g = window.__game; g.G.assets.radioChannel = 0;
  const q = g.radioQueue(0, 'morning', 1, 0, []);
  const idx = q.keys.findIndex((k, i) => g.radioSegmentRole(k, 0).role === 'intro' && g.radioSegmentRole(k, 0).songKey === 'songMoney');
  window.__failIntroKey = q.keys[idx];
  g.playRadioSegment(idx);
  return { idx, intro: q.keys[idx], next: q.keys[idx + 1], outro: q.keys[idx + 2] };
});
await page.waitForTimeout(6000);
let ri = await ev(() => ({ info: window.__game.radioInfo(), log: window.__game.radioLog().slice(-5) }));
console.log('RADIO FAIL INJECT', JSON.stringify(failTest), JSON.stringify(ri));
check('failed song: intro never played, unit skipped + logged',
  ri.info.segKey !== failTest.intro && ri.info.segKey !== failTest.outro &&
  ri.log.some(e => /skip-song-unit/.test(e.type)), JSON.stringify(ri.log));
await page.unroute('**/audio/radio/song-money.mp3');
// playback: every song once across stations, each station covered
const songPlan = [[0,'songPass'],[0,'songNumberOne'],[1,'songBless'],[1,'songMoney'],[2,'songHappy'],[2,'songDoOrDie'],[0,'song4U'],[1,'songBurstBrain']];
for (const [ci, songKey] of songPlan) {
  const setup = await ev(async ([c, sk]) => {
    const g = window.__game; g.G.assets.radioChannel = c; g.G.assets.radioOn = true;
    for (const b of ['morning','afternoon','evening','night']) {
      g.setHour({morning:10,afternoon:14,evening:19,night:22}[b]);
      await new Promise(r=>setTimeout(r,350));
      const q = g.radioQueue(c, b, 1, 0, []);
      const idx = q.keys.findIndex(k => { const r = g.radioSegmentRole(k, c); return r.role === 'intro' && r.songKey === sk; });
      if (idx >= 0) { g.playRadioSegment(idx); return { block: b, idx, intro: q.keys[idx], song: q.keys[idx + 1], outro: q.keys[idx + 2] }; }
    }
    return null;
  }, [ci, songKey]);
  if (!setup) { check(`radio ${songKey} station ${ci} intro exists`, false); continue; }
  await waitFn(() => window.__game.radioInfo().role === 'intro', 20000).catch(() => {});
  let info = await ev(() => window.__game.radioInfo());
  const introOk = info.segKey === setup.intro;
  await ev(() => window.__game.radioSeekEnd());
  await waitFn(() => window.__game.radioInfo().role === 'song', 20000).catch(() => {});
  await page.waitForTimeout(1200);
  info = await ev(() => window.__game.radioInfo());
  const songOk = info.songKey === songKey && info.playing && info.vol > 0.03;
  await ev(() => window.__game.radioSeekEnd());
  await waitFn(() => window.__game.radioInfo().role === 'outro', 20000).catch(() => {});
  info = await ev(() => window.__game.radioInfo());
  check(`radio st${ci} ${songKey}: intro->audible song->outro`, introOk && songOk && info.segKey === setup.outro,
    JSON.stringify({ setup, info: { segKey: info.segKey, role: info.role, vol: info.vol, playing: info.playing } }));
}
// volume + NEPA interruption/resume same song
await ev(() => { const g = window.__game; g.setRadioVolume(0.5, false); });
await page.waitForTimeout(600);
const volLow = await ev(() => window.__game.radioInfo().vol);
await ev(() => { const g = window.__game; g.setRadioVolume(1.25, false); });
await page.waitForTimeout(600);
const volHigh = await ev(() => window.__game.radioInfo().vol);
check('radio volume control changes gain', volHigh > volLow, `${volLow}->${volHigh}`);
// start a song, cut NEPA (no gen), expect pause same segment, restore resume
await ev(() => {
  const g = window.__game; g.G.assets.radioChannel = 0;
  const q = g.radioQueue(0, 'morning', 1, 0, []);
  const idx = q.keys.findIndex(k => g.radioSegmentRole(k, 0).role === 'intro' && g.radioSegmentRole(k, 0).songKey === 'songPass');
  g.playRadioSegment(idx);
});
await waitFn(() => window.__game.radioInfo().role === 'intro', 20000).catch(() => {});
await ev(() => window.__game.radioSeekEnd());
await waitFn(() => window.__game.radioInfo().role === 'song' && window.__game.radioInfo().playing, 20000).catch(() => {});
await page.waitForTimeout(1000);
const beforeCut = await ev(() => window.__game.radioInfo());
await ev(() => { const g = window.__game; g.G.powerOut = true; g.G.genOn = false; });
await page.waitForTimeout(1500);
const duringCut = await ev(() => window.__game.radioInfo());
check('NEPA cut pauses same song (no advance)', duringCut.segKey === beforeCut.segKey && !duringCut.playing, JSON.stringify({ beforeCut: beforeCut.segKey, duringCut }));
await ev(() => { const g = window.__game; g.G.powerOut = false; });
await page.waitForTimeout(1800);
const afterCut = await ev(() => window.__game.radioInfo());
check('NEPA return resumes same song audibly', afterCut.segKey === beforeCut.segKey && afterCut.playing && afterCut.vol > 0.03, JSON.stringify(afterCut));
await ev(() => window.__game.radioSeekEnd());
await waitFn(() => window.__game.radioInfo().role === 'outro', 20000).catch(() => {});
check('outro after NEPA-interrupted song completes', (await ev(() => window.__game.radioInfo())).role === 'outro');

// ---------- guided closing checklist -> home ----------
await ev(() => document.getElementById('panel-close')?.click());
await ev(() => { const g=window.__game; g.G.closingGuide={active:false,skipped:false,doneOnce:false,day:0};
  g.setHour(19); g.setShopLights(true,null,false); g.G.shopLock='unlocked'; g.G.open=true;
  g.teleport(0.8,6.4,Math.PI); g.setStoreOpen(false); });
await page.waitForTimeout(800);
let cg = await ev(() => window.__game.closingGuideState());
console.log('CLOSING GUIDE START', JSON.stringify(cg));
check('closing checklist starts on close, marker labelled', cg.active && cg.marker && /LIGHT|SHOP DOOR/.test(cg.marker.label), JSON.stringify(cg));
await shot('closing-guide-checklist-portrait');
await waitFn(() => window.__game.closingGuideState().steps[0].done, 60000).catch(()=>{});
cg = await ev(() => window.__game.closingGuideState());
check('step customers out done, next lights', cg.steps[0].done && cg.current==='lights', JSON.stringify(cg));
await ev(() => window.__game.setShopLights(false,null,false));
await page.waitForTimeout(600);
cg = await ev(() => window.__game.closingGuideState());
check('step lights off done, next exit', cg.steps[1].done && cg.current==='exit', JSON.stringify(cg));
r = await walkTo(0.8,10.4);
cg = await ev(() => window.__game.closingGuideState());
check('step exit shop done, next shutter', cg.steps[2].done && cg.current==='shutter', JSON.stringify(cg));
await ev(() => window.__game.teleport(0.8,9.6,0));
await page.waitForTimeout(500);
cg = await ev(() => window.__game.closingGuideState());
check('key in hand visible for shutter/padlock step', cg.keyVisible===true, JSON.stringify(cg));
await shot('closing-guide-key-marker-portrait');
await ev(() => window.__game.advanceShopLock());
await waitFn(() => window.__game.shopLockState().phase==='shutterDown', 30000).catch(()=>{});
cg = await ev(() => window.__game.closingGuideState());
check('step shutter down done, next padlock', cg.steps[3].done && cg.current==='padlock', JSON.stringify(cg));
await ev(() => window.__game.advanceShopLock());
await waitFn(() => window.__game.shopLockState().phase==='locked', 30000).catch(()=>{});
await page.waitForTimeout(600);
cg = await ev(() => ({guide:window.__game.closingGuideState(), chip:document.getElementById('guide-marker').textContent,
  lights:window.__game.lightState(), lock:window.__game.shopLockState()}));
console.log('CLOSING PADLOCKED', JSON.stringify(cg));
check('step padlock done, marker DANFO STOP with distance', cg.guide.steps[4].done && /DANFO STOP/.test(cg.chip) && /\d+m/.test(cg.chip), JSON.stringify(cg));
await shot('closing-guide-marker-danfo-portrait');
r = await walkTo(-8.7,11.15,60000);
cg = await ev(() => window.__game.closingGuideState());
check('step follow marker to Danfo stop done, next board', cg.steps[5].done && cg.current==='board', JSON.stringify(cg));
const cgMoney0 = await ev(() => window.__game.G.money);
await ev(() => window.__game.rideBus(true));
await waitFn(() => window.__game.danfoState().riding, 90000).catch(()=>{});
cg = await ev(() => ({guide:window.__game.closingGuideState(), money:window.__game.G.money}));
check('step board/pay fare done', cg.guide.steps[6].done && cgMoney0-cg.money===200, JSON.stringify(cg));
await waitFn(() => !window.__game.danfoState().riding && window.__game.danfoState().phase!=='alighting', 150000).catch(()=>{});
cg = await ev(() => ({guide:window.__game.closingGuideState(), area:window.__game.playerArea(), player:window.__game.state().player}));
console.log('CLOSING ARRIVE HOME', JSON.stringify(cg));
check('step arrive home street done, next enter house', cg.guide.steps[7].done && cg.guide.current==='house', JSON.stringify(cg));
await shot('closing-guide-home-street-portrait');
await ev(() => { const g=window.__game; g.ensureHomeDetail(); g.setExteriorDoor('compoundGate',true,false); });
r = await walkTo(-116.2,-73.6); r = await walkTo(-120.6,-73.6);
await ev(() => { const g=window.__game; g.teleport(-120.6,-74.2,0); });
await page.waitForTimeout(500);
console.log('HOUSE DOOR PROMPT', await ev(() => window.__game.prompt()));
if (/Open front door/.test(await ev(() => window.__game.prompt()))) await ev(() => window.__game.interact());
await page.waitForTimeout(600);
r = await walkTo(-120.6,-76.6);
await page.waitForTimeout(800);
cg = await ev(() => ({guide:window.__game.closingGuideState(), area:window.__game.playerArea()}));
console.log('CLOSING ENTER HOUSE', JSON.stringify(cg));
check('full closing-to-home complete, guide done', cg.area==='house' && cg.guide.doneOnce && !cg.guide.active, JSON.stringify(cg));
await shot('closing-guide-entered-house-portrait');
// skip/choice preserved
await ev(() => { const g=window.__game; g.G.closingGuide.skipped=false; g.startClosingGuide(true); g.skipClosingGuide(); });
cg = await ev(() => window.__game.closingGuideState());
check('closing guide skip preserved', cg.skipped && !cg.active, JSON.stringify(cg));
await ev(() => { window.__game.G.closingGuide.skipped=false; });

// ---------- Danfo house -> junction alight, shop -> house ----------
await ev(() => { const g = window.__game; g.setStoreOpen(false); g.G.shopLock = 'locked'; g.teleport(-116.2, -67.85, Math.PI); });
await page.waitForTimeout(600);
const money0 = await ev(() => window.__game.G.money);
console.log('DANFO CALL', await ev(() => window.__game.rideBus(false)));
await waitFn(() => ['boardingWait','boarding','driving'].includes(window.__game.danfoState().phase), 60000).catch(() => {});
await shot('danfo-exterior-stop-portrait');
await waitFn(() => window.__game.danfoState().riding, 60000).catch(() => {});
let dn = await ev(() => window.__game.danfoState());
const money1 = await ev(() => window.__game.G.money);
console.log('DANFO RIDING', JSON.stringify(dn), money0, money1);
check('Danfo boarding + fare ₦200 deducted', dn.riding && money0 - money1 === 200, JSON.stringify(dn));
check('Danfo driver/conductor/passengers present', dn.driver && dn.conductor && dn.passengers >= 4, JSON.stringify(dn));
await page.waitForTimeout(2500);
await shot('danfo-interior-riding-portrait');
await ev(() => window.__game.danfoRequestAlight());
await waitFn(() => !window.__game.danfoState().riding && window.__game.danfoState().phase !== 'alighting', 90000).catch(() => {});
dn = await ev(() => ({ danfo: window.__game.danfoState(), player: window.__game.state().player, area: window.__game.playerArea() }));
console.log('DANFO ALIGHT JUNCTION', JSON.stringify(dn));
check('Danfo alight at Junction pavement (shop street)', Math.hypot(dn.player.x + 14, dn.player.z - 20.95) < 2.5, JSON.stringify(dn));
// shop -> house full ride
await ev(() => { const g = window.__game; g.teleport(-8.7, 11.15, 0); });
await page.waitForTimeout(500);
await waitFn(() => window.__game.danfoState().phase === 'idle', 60000).catch(() => {});
console.log('DANFO HOME CALL', await ev(() => window.__game.rideBus(true)));
await waitFn(() => window.__game.danfoState().riding, 90000).catch(() => {});
dn = await ev(() => window.__game.danfoState());
check('Danfo shop->house riding', dn.riding && dn.toHome, JSON.stringify(dn));
await page.setViewportSize({ width: 844, height: 390 });
await page.waitForTimeout(2000);
await shot('danfo-interior-landscape');
await page.setViewportSize({ width: 390, height: 844 });
await waitFn(() => !window.__game.danfoState().riding && window.__game.danfoState().phase !== 'alighting', 120000).catch(() => {});
dn = await ev(() => ({ danfo: window.__game.danfoState(), player: window.__game.state().player, rides: window.__game.G.danfoRides, farePaid: window.__game.G.danfoFarePaid }));
console.log('DANFO HOME ALIGHT', JSON.stringify(dn));
check('Danfo destination House Gate alight', Math.hypot(dn.player.x + 116.2, dn.player.z + 72.35) < 2.5, JSON.stringify(dn));
check('Danfo rides/fare recorded', dn.rides >= 2 && dn.farePaid >= 400, JSON.stringify(dn));
// insufficient fare + carrying blocks
await ev(() => { const g = window.__game; g.G.money = 100; g.G.danfoDebt = 0; g.teleport(-116.2, -67.85, Math.PI); });
await waitFn(() => window.__game.danfoState().phase === 'idle', 60000).catch(() => {});
check('Danfo insufficient fare = debt ride, no softlock', await ev(() => window.__game.rideBus(false) === true));
await waitFn(() => window.__game.danfoState().riding, 90000).catch(() => {});
check('fare debt recorded ₦200', await ev(() => window.__game.G.danfoDebt === 200));
await waitFn(() => !window.__game.danfoState().riding && window.__game.danfoState().phase !== 'alighting', 120000).catch(() => {});
await ev(() => { const g=window.__game; g.teleport(-116.2,-67.85,Math.PI); });
await ev(() => { const g = window.__game; g.G.money = 5000; g.G.carrying = 'noodles'; });
check('Danfo carrying box refused', await ev(() => window.__game.rideBus(false) === false));
await ev(() => { window.__game.G.carrying = null; });

// ---------- staff protest / strike / absence / negotiation ----------
await ev(() => { const g=window.__game; g.teleport(0.8,11.5,0); g.G.shopLock='unlocked'; g.setStoreOpen(true);
  g.G.money+=100000; g.setHour(10);
  const st=g.ensureStaffState(); st.roster=[]; st.protest={active:false,day:0,promisedDay:0,ignoredDay:0,chantT:0,repT:0}; st.notices=[];
  const c1=st.candidates.find(c=>c.preferred==='cashier'); g.hireCandidate(c1.id,'cashier','full');
  const c2=st.candidates.find(c=>c.preferred==='cleaner'); g.hireCandidate(c2.id,'cleaner','full');
  for(const r of st.roster){r.unpaid=3000;r.strikes=2;r.morale=45;r.absenceCheckedDay=g.G.day;}
  g.checkStaffProtest(); });
await page.waitForTimeout(5000);
let sp = await ev(() => window.__game.staffProtestState());
console.log('STAFF PROTEST', JSON.stringify(sp));
check('unpaid wages -> protest active, placards, refusal', sp.active && sp.protesters.length===2 && sp.placards>=1 && sp.protestActors.length>=1, JSON.stringify(sp));
await shot('staff-protest-placards-portrait');
const rep0 = await ev(() => window.__game.G.reputation);
await ev(() => window.__game.ignoreProtest());
sp = await ev(() => ({protest:window.__game.staffProtestState(), rep:window.__game.G.reputation}));
check('ignore protest -> reputation drop, protest continues', sp.protest.active && sp.rep<rep0, JSON.stringify(sp));
await ev(() => window.__game.payPartWages(.5));
sp = await ev(() => window.__game.staffProtestState());
check('part-pay 50% reduces owed, protest continues', sp.wageDue===3000 && sp.active, JSON.stringify(sp));
await ev(() => window.__game.promiseWages(2));
sp = await ev(() => window.__game.staffProtestState());
check('promise date pauses protest', !sp.active && sp.promisedDay>0, JSON.stringify(sp));
await ev(() => { const g=window.__game; g.ensureStaffState().protest.promisedDay=g.G.day-1; g.checkStaffProtest(); });
sp = await ev(() => window.__game.staffProtestState());
check('broken promise -> protest resumes', sp.active, JSON.stringify(sp));
await ev(() => window.__game.negotiateWages());
sp = await ev(() => window.__game.staffProtestState());
check('negotiate 70% settlement ends protest, owed 0', !sp.active && sp.wageDue===0, JSON.stringify(sp));
// absence + backup
await ev(() => { const g=window.__game; const r=g.ensureStaffState().roster[0]; g.forceStaffAbsence(r.id,'rain'); });
await page.waitForTimeout(800);
sp = await ev(() => window.__game.staffProtestState());
check('random absence notice, shift uncovered', sp.absences.length===1 && sp.absences[0].reason==='rain' && !sp.absences[0].covered && sp.notices.length>=1, JSON.stringify(sp));
await shot('staff-absence-notice-portrait');
await ev(() => window.__game.callInBackup('cashier'));
await page.waitForTimeout(2500);
sp = await ev(() => ({protest:window.__game.staffProtestState(), actors:window.__game.staffState().actors}));
check('call-in backup covers absence', sp.protest.absences[0].covered && sp.actors.some(a=>a.role==='cashier'&&!a.leaving), JSON.stringify(sp));
// fire with owed wages consequence
await ev(() => { const g=window.__game; const r=g.ensureStaffState().roster[1]; r.unpaid=2000; g.fireStaff(r.id); });
sp = await ev(() => window.__game.staffState());
check('fire with wages owed -> former owed kept', sp.formerOwed.some(f=>f.amount>=2000), JSON.stringify(sp.formerOwed));
await ev(() => { const g=window.__game; g.payAllWages(); });

// ---------- continuity reload ----------
await ev(() => { const g = window.__game; g.setExteriorDoor('compoundGate', false, false);
  g.setShopLights(false, null, false); g.G.shopLock = 'locked'; g.teleport(0.8, 6.4, 0); g.saveGame(); });
await page.waitForTimeout(600);
await page.reload({ waitUntil: 'domcontentloaded' });
await waitFn(() => window.__game?.state().modelsReady, 240000);
await ev(() => { const g = window.__game; g.start(); g.finishTutorial?.(); });
await page.waitForTimeout(1200);
const cont = await ev(() => ({ doors: window.__game.doorState(), lights: window.__game.lightState(),
  lock: window.__game.shopLockState(), player: window.__game.state().player,
  rides: window.__game.G.danfoRides, farePaid: window.__game.G.danfoFarePaid, prompt: window.__game.prompt() }));
console.log('CONTINUITY', JSON.stringify(cont));
check('continuity doors/lights/locked-inside/danfo persist',
  cont.doors.doors.compoundGate === false && cont.lights.master === false &&
  cont.lock.phase === 'locked' && cont.rides >= 2 && cont.farePaid >= 400, JSON.stringify(cont));
check('reload locked-inside prompt still escape', /latch|side door|unlock/i.test(cont.prompt), cont.prompt);

console.log('ERRORS', JSON.stringify(errors.slice(0, 10)));
check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(`RESULT ${pass} pass ${fail} fail`);
await browser.close();
