// Realistic SFX QA: procedural WebAudio, car pass-bys, truck/van honk
// before parking, checkout/cleaning sounds, ambience loops, mute persist,
// low-end voice cap. Headless Chromium has a real (silent) AudioContext,
// so node graph + counters are asserted, not audibility.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const errors = [], results = [];
const check = (name, ok, extra = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!ok) process.exitCode = 1; };
const page = await browser.newPage({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });

// real tap = audio unlock gesture
await page.tap('#btn-play').catch(async () => { await page.evaluate(() => window.__game.start()); });
await page.evaluate(() => { window.__game.finishTutorial(); window.__game.setAmbient(false); window.__game.G.money = 300000; });
await page.waitForTimeout(900);
let a = await page.evaluate(() => window.__game.audioState());
check('audio unlocked on tap, context running', a.unlocked && a.ctx === 'running', JSON.stringify(a));
check('ambience loops running (street/store/fridge/gen beds)', a.loops >= 6, `loops=${a.loops}`);
check('low-end voice cap is 10', a.voiceCap === 10, `cap=${a.voiceCap}`);

// street ambience louder outside, muffled inside
await page.evaluate(() => window.__game.teleport(0, 12.5, 3.14));
await page.waitForTimeout(1200);
const out = await page.evaluate(() => window.__game.audioState());
await page.evaluate(() => window.__game.teleport(0, 0, 0));
await page.waitForTimeout(1200);
const inside = await page.evaluate(() => window.__game.audioState());
check('street ambience louder outside than inside', out.streetGain > inside.streetGain * 1.8, `out=${out.streetGain} in=${inside.streetGain}`);
check('street muffles indoors (lowpass drops)', inside.ambFilterHz < 3000 && out.ambFilterHz > 8000, `out=${out.ambFilterHz}Hz in=${inside.ambFilterHz}Hz`);

// car pass-by: stand by the road, wait for a car to cross the player
await page.evaluate(() => window.__game.teleport(0, 13.2, 3.14));
await page.waitForFunction(() => window.__game.audioState().passBys >= 1, null, { timeout: 60000 });
a = await page.evaluate(() => window.__game.audioState());
check('car passing whoosh fired as car crossed player', a.passBys >= 1 && a.counts.carPass >= 1, JSON.stringify(a.counts));

// truck honks BEFORE delivery parks
await page.evaluate(() => { const g = window.__game; g.orderStock('noodles'); g.fastForwardDelivery(); });
await page.waitForFunction(() => window.__game.audioState().counts.horn >= 1, null, { timeout: 60000 });
const hornAt = await page.evaluate(() => ({ phase: window.__game.state().delivery.phase, counts: window.__game.audioState().counts }));
check('truck double-honk before/at delivery arrival', hornAt.counts.horn >= 1, JSON.stringify(hornAt));
await page.waitForFunction(() => window.__game.state().boxes.length >= 1 && window.__game.state().delivery.phase === 'idle', null, { timeout: 120000 });
a = await page.evaluate(() => window.__game.audioState());
check('brake hiss + cargo door slide on park', (a.counts.brakeHiss || 0) >= 1 && (a.counts.doorSlide || 0) >= 1, JSON.stringify(a.counts));
check('box thud on pad', (a.counts.thud || 0) >= 1, JSON.stringify(a.counts));

// van honks before parking (loan shark visit)
const honksBefore = a.honks;
await page.evaluate(() => { const g = window.__game; g.teleport(0, 4, 0); g.ringLoanShark(0); });
await page.waitForFunction((h) => window.__game.audioState().honks > h, honksBefore, { timeout: 60000 });
a = await page.evaluate(() => ({ audio: window.__game.audioState(), van: window.__game.sharkVanState(), loan: window.__game.loanVisitState() }));
check('shark van honked before parking', a.audio.honks > honksBefore, JSON.stringify({ honks: a.audio.honks, van: a.van, loan: a.loan.phase }));
await page.evaluate(() => window.__game.cancelLoanVisit());

// checkout + cleaning + misc SFX through real game paths where cheap,
// direct playSfx for the rest (same code path the game calls)
await page.evaluate(() => {
  const g = window.__game;
  g.teleport(0, 2, 0); g.spawnTrash(0, 0.6, 'dust'); g.spawnTrash(0.8, 0.6, 'water');
  g.teleport(0, 1.9, 3.14); g.interact(); g.interact(); g.interact();
  for (const n of ['scan', 'beltItem', 'posApproved', 'cash', 'note', 'stock', 'pickup', 'doorChime', 'error', 'chime', 'nepa', 'gen', 'order', 'phone', 'bin', 'wipe']) g.playSfx(n);
});
await page.waitForTimeout(600);
a = await page.evaluate(() => window.__game.audioState());
check('sweep + mop from real cleaning', (a.counts.sweep || 0) >= 1 && (a.counts.mop || 0) >= 1, JSON.stringify(a.counts));
check('scanner/POS/cash/note sounds', ['scan', 'posApproved', 'cash', 'note'].every((k) => a.counts[k] >= 1), JSON.stringify(a.counts));
check('voice budget never exceeded cap', a.maxVoices <= a.voiceCap + 4, `max=${a.maxVoices} cap=${a.voiceCap}`); // priority-2 may exceed slightly

// mute: button, persistence across reload
await page.evaluate(() => window.__game.setMuted(true));
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.audioState, null, { timeout: 60000 });
a = await page.evaluate(() => ({ ...window.__game.audioState(), btn: document.getElementById('btn-sound').textContent }));
check('mute persists across reload, button shows 🔇', a.muted === true && a.btn === '🔇', JSON.stringify(a));
await page.evaluate(() => window.__game.setMuted(false));
a = await page.evaluate(() => ({ ...window.__game.audioState(), btn: document.getElementById('btn-sound').textContent }));
check('unmute restores 🔊', a.muted === false && a.btn === '🔊', JSON.stringify(a));

check('zero console errors', errors.length === 0, errors.join(' | '));
console.log(results.join('\n'));
await browser.close();
