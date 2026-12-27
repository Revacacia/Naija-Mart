// QA: city radio (shows + vocal songs, no Naija Mart advert), realistic
// speaker, landlord door pathing + decide-later, reputation consequences.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const results = [];
const check = (name, ok, extra = '') => { results.push([name, !!ok, extra]); console.log(ok ? 'PASS' : 'FAIL', name, extra); };

// audio files on disk
const dir = 'public/audio/radio';
const files = fs.readdirSync(dir);
check('no Naija Mart advert', !files.includes('advert-mart.mp3'));
check('no old instrumental songs', !files.some(f => ['song-area-shine.mp3','song-morning-market.mp3','song-street-wave.mp3'].includes(f)));
const songs = files.filter(f => f.startsWith('song-'));
check('8 vocal songs', songs.length === 8, songs.join(','));
for (const f of songs) {
  const out = execSync(`ffprobe -v error -show_entries format=duration,bit_rate -of csv=p=0 ${dir}/${f}`).toString().trim();
  const [dur, br] = out.split(',').map(Number);
  check(`song ${f} long + high bitrate`, dur > 35 && br > 110000, `${dur.toFixed(1)}s ${Math.round(br/1000)}k`);
}
for (const f of ['show-morning.mp3','show-drive.mp3','show-phonein.mp3','show-sports.mp3','show-entertainment.mp3','podcast-city-talk.mp3','advert-city.mp3'])
  check(`show file ${f}`, files.includes(f));

const browser = await chromium.launch({ executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 } });
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.goto('http://localhost:4174/?reset=1');
await page.waitForFunction(() => window.__game && window.__modelsReady, null, { timeout: 60000 });
const ev = f => page.evaluate(f);
await ev(() => { const g = window.__game; document.getElementById('btn-play').click(); g.finishTutorial();
  g.G.money = 900000; g.buyFurniture('checkout'); g.setPlacement(6.5, 5.2, Math.PI); g.confirmPlacement(); g.buyAsset('radio'); });
await page.waitForTimeout(3000);
let info = await ev(() => window.__game.radioInfo());
console.log('radio', JSON.stringify(info));
check('city channel playing', info.playing && /Area FM/.test(info.channel), info.segment);
check('speakers placed', info.speakers.length === 2, JSON.stringify(info.speakers));
const wallet = await ev(() => { const c = document.getElementById('money-chip');
  const a = document.getElementById('money-amount');
  return { text: c.textContent, font: parseFloat(getComputedStyle(a).fontSize),
           visible: c.offsetParent !== null || getComputedStyle(c).position === 'fixed' }; });
console.log('wallet', JSON.stringify(wallet));
const overlap = await ev(() => { const m = document.getElementById('money-chip').getBoundingClientRect();
  const btns = [...document.querySelectorAll('#hud-actions button')].filter(b => b.offsetParent !== null)
    .map(b => b.getBoundingClientRect());
  return btns.some(r => m.left < r.right && m.right > r.left && m.top < r.bottom && m.bottom > r.top); });
check('wallet not behind buttons', !overlap);
check('cash wallet clear in HUD', /CASH/.test(wallet.text) && /₦/.test(wallet.text) && wallet.font >= 19, wallet.text + ' ' + wallet.font + 'px');
// speaker close-up screenshot
await ev(() => window.__game.teleport(9.2, -1.5, Math.PI / 2));
await page.waitForTimeout(1200);
await page.screenshot({ path: 'screenshots/speaker-realistic.png' });
// channel change
await ev(() => window.__game.changeRadioChannel(1));
await page.waitForTimeout(2500);
info = await ev(() => window.__game.radioInfo());
check('channel 2 highlife', /Highlife/.test(info.channel) && info.playing, info.segment);
await ev(() => window.__game.changeRadioChannel(1));
await page.waitForTimeout(2500);
info = await ev(() => window.__game.radioInfo());
check('channel 3 street wave', /Street Wave/.test(info.channel) && info.playing, info.segment);

// landlord: player deep inside, landlord must come through door to player
await ev(() => { const g = window.__game; g.G.rent.owed = 25000; g.G.custSpeedMul = 5; g.teleport(-4, -3, 0); g.spawnLandlord(); });
let reached = false, last = null;
for (let i = 0; i < 40; i++) {
  await page.waitForTimeout(1000);
  last = await ev(() => { const g = window.__game; const l = g.landlordState();
    return l ? { ...l, d: Math.hypot(l.x - g.player.pos.x, l.z - g.player.pos.z) } : null; });
  if (last && last.d < 2.1) { reached = true; break; }
}
console.log('landlord reached state', JSON.stringify(last));
check('landlord through door to player (not stuck)', reached);
await page.screenshot({ path: 'screenshots/landlord-reached-player.png' });
// decide later: leaves easily, rent still owed
const defer = await ev(() => { const g = window.__game; const ok = g.landlordDefer();
  return { ok, owed: g.G.rent.owed, state: g.landlordState() }; });
check('decide later accepted, rent still owed', defer.ok && defer.owed === 25000, JSON.stringify(defer.state));
let left = false;
for (let i = 0; i < 35; i++) {
  await page.waitForTimeout(1000);
  const st = await ev(() => window.__game.landlordState());
  if (!st || st.z > 9.4) { left = true; console.log('landlord left', JSON.stringify(st)); break; }
}
check('landlord leaves easily through door', left);
// reputation consequences
const rep = await ev(() => window.__game.reputationState());
console.log('reputation', JSON.stringify(rep));
check('reputation system live', rep.reputation >= 0 && rep.mul > 0.7 && rep.mul < 1.3);
// competitor interior: force Mama T, enter, browse prices + customers
await ev(() => { const g = window.__game; g.cityCompleteNext('shop'); });
await page.waitForTimeout(2500);
let comp = await ev(() => window.__game.competitorState());
console.log('competitor', JSON.stringify(comp));
check('competitor exists with prices/customers', comp.exists && comp.prices && comp.browsers >= 3 && comp.owner);
await ev(() => { const g = window.__game; const plots = [[-13.5,24.6],[-4.5,24.6],[4.5,24.6],[13.5,24.6]];
  const [x,z] = plots[g.competitorState().plot]; g.teleport(x - 0.4, z + 0.2, Math.PI); });
await page.waitForTimeout(1500);
comp = await ev(() => window.__game.competitorState());
check('player inside competitor store', comp.inside);
await page.screenshot({ path: 'screenshots/competitor-interior.png' });
const prompt = await ev(() => window.__game.prompt());
check('browse prices prompt inside', /MAMA T/.test(prompt), prompt);
check('zero page errors', errors.length === 0, errors.join('; '));
await browser.close();
const failed = results.filter(r => !r[1]);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
