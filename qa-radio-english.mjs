// QA: English city radio — scripts contain no Pidgin markers, all
// segments present/audible, channels rotate shows/songs/news/ads.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const results = [];
const check = (n, ok, x = '') => { results.push([n, !!ok]); console.log(ok ? 'PASS' : 'FAIL', n, x); };

// 1) Source scripts + UI labels: no Pidgin grammar markers in copy.
const pidgin = /\b(dey|una|wahala|abeg|wetin|wey|gist|waka|chop|small small|no dull|correct talk)\b/i;
for (const f of ['scripts/generate-radio-v2.py', 'scripts/generate-radio-v3.py', 'scripts/generate-radio-v4.py', 'scripts/generate-radio-v5.py', 'scripts/generate-radio-pass-it-round.py', 'scripts/generate-radio-bless.py', 'scripts/generate-radio-money.py', 'scripts/generate-radio-happy-hour.py', 'scripts/generate-radio-v6.py', 'scripts/generate-radio-highlife.py', 'scripts/generate-radio-street.py']) {
  const src = fs.readFileSync(f, 'utf8');
  // ignore comments and legacy output filenames (song-city-dey-shine etc.)
  const copy = src.split('\n').filter(l => !l.trim().startsWith('#')).join('\n')
    .replace(/"(song|intro|back|show)-[^"]+"/g, '""');
  const hits = copy.match(new RegExp(pidgin, 'gi')) || [];
  check(`${f} English copy`, hits.length === 0, hits.slice(0, 8).join(','));
}
const main = fs.readFileSync('src/main.js', 'utf8');
check('Morning Cruise Ep.001 in UI', main.includes('Morning Cruise Ep.001 — Opening with Tobi & Kemi'));
check('Pass It Round in UI', main.includes('♪ Pass It Round — Not So Really') && main.includes('Tobi & Kemi talk — Pass It Round'));
check('Bless in UI', main.includes('♪ Bless — Dah Boy') && main.includes('Tobi & Kemi talk — Bless') && main.includes('Tobi & Kemi talk after Bless, up next'));
check('Money in UI', main.includes('♪ Money — Dah Boy') && main.includes('Tobi & Kemi talk — Money') && main.includes('Tobi & Kemi talk after Money, up next'));
check('Happy Hour in UI', main.includes('♪ Happy Hour — The White') && main.includes('Tobi & Kemi talk — Happy Hour') && main.includes('Tobi & Kemi talk after Happy Hour, up next'));
check('only uploaded real songs, no AI-sung songs', ['♪ Pass It Round — Not So Really', '♪ Bless — Dah Boy', '♪ Money — Dah Boy', '♪ Happy Hour — The White']
  .every(t => main.includes(t)) && !/City Is Shining|No Worries|Palm Wine Evening|Golden Guitar|The Wave Is Moving/.test(main));
check('slower clock 840s day', main.includes("params.get('daylen') || '840'"));

// 2) Every radio segment file exists, has duration and audible level.
const files = fs.readdirSync('public/audio/radio').filter(f => f.endsWith('.mp3')).sort();
check('101 radio segments', files.length === 101, `${files.length} files`);
check('only 4 song files (uploaded)', files.filter(f => f.startsWith('song-')).length === 4,
  files.filter(f => f.startsWith('song-')).join(','));
let bad = [];
for (const f of files) {
  const p = `public/audio/radio/${f}`;
  const dur = parseFloat(execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${p}"`).toString());
  const vol = execSync(`ffmpeg -i "${p}" -af volumedetect -f null - 2>&1 | grep mean_volume`).toString();
  const mean = parseFloat(vol.match(/-?[\d.]+(?= dB)/)?.[0] ?? -99);
  if (!(dur > 3 && mean > -40)) bad.push(`${f}:${dur.toFixed(1)}s/${mean}dB`);
}
check('all segments audible', bad.length === 0, bad.join(' '));

// 3) Browser: rotation across all channels, presenter intro->song->back.
const browser = await chromium.launch({ executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 } });
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.goto('http://localhost:4174/?reset=1');
await page.waitForFunction(() => window.__game && window.__modelsReady, null, { timeout: 60000 });
const ev = (f, arg) => page.evaluate(f, arg);
await ev(() => { const g = window.__game; document.getElementById('btn-play').click(); g.finishTutorial();
  g.G.money = 900000; g.buyFurniture('checkout'); g.setPlacement(6.5, 5.2, Math.PI); g.confirmPlacement(); g.buyAsset('radio'); });
await page.waitForTimeout(1500);
for (let ch = 0; ch < 3; ch++) {
  const seq = [];
  for (let i = 0; i < 30; i++) {
    const info = await ev(() => window.__game.radioInfo());
    seq.push(`${info.channel}|${info.kind}|${info.segment}`);
    await ev(() => window.__game.radioNext());
    await page.waitForTimeout(300);
  }
  console.log(seq.join(' | '));
  if (ch === 0) check('Morning Cruise Ep.001 scene order',
    ['Opening with Tobi & Kemi','Entertainment Update','Advert Break','Tobi & Kemi Conversation','City News','Music Introduction','Pass It Round','Listener Shout-Outs','Weather & Sign-Off']
      .every((t,i,arr)=>{ const idx=seq.findIndex(x=>x.includes(t)); return idx>=0 && (i===0 || idx>seq.findIndex(x=>x.includes(arr[i-1]))); }),
    seq.slice(0,12).join(' | '));
  check(`channel ${ch + 1} rotates song/news/advert/show-or-presenter`,
    ['song', 'news', 'advert'].every(k => seq.some(s => s.includes(`|${k}|`))) &&
    seq.some(s => /\|(show|presenter)\|/.test(s)));
  if (ch === 0) check('Bless presenter talk wraps song', seq.some((s,i)=>s.includes('Tobi & Kemi talk — Bless') && (seq[i+1]||'').includes('♪ Bless — Dah Boy') && (seq[i+2]||'').includes('Tobi & Kemi talk after Bless')));
  if (ch === 0) check('Money presenter talk wraps song', seq.some((s,i)=>s.includes('Tobi & Kemi talk — Money') && (seq[i+1]||'').includes('♪ Money — Dah Boy') && (seq[i+2]||'').includes('Tobi & Kemi talk after Money')));
  if (ch === 0) check('Happy Hour presenter talk wraps song', seq.some((s,i)=>s.includes('Tobi & Kemi talk — Happy Hour') && (seq[i+1]||'').includes('♪ Happy Hour — The White') && (seq[i+2]||'').includes('Tobi & Kemi talk after Happy Hour')));
  check(`channel ${ch + 1} no back-to-back repeat`, seq.every((s, i) => i === 0 || s !== seq[i - 1]));
  check(`channel ${ch + 1} presenter intro before song`,
    seq.some((s, i) => /talk —/.test(s) && /♪/.test(seq[i + 1] || '')));
  check(`channel ${ch + 1} back-announce after song`,
    seq.some((s, i) => /♪/.test(s) && /talk after/.test(seq[i + 1] || '')));
  if (ch === 1) {
    check('Highlife own Golden Morning episode + hosts', seq.some(s => s.includes('Golden Morning Ep.001 — Opening with Uncle Bayo & Mama Nkechi')));
    check('Highlife own song talk, no Tobi/Kemi, no Money', seq.some(s => s.includes('Uncle Bayo & Mama Nkechi talk —')) &&
      !seq.some(s => /Tobi|Kemi|♪ Money/.test(s)));
  }
  if (ch === 2) {
    check('Street own Morning episode + hosts', seq.some(s => s.includes('Street Wave Morning Ep.001 — Opening with DJ Kolo & Zara')));
    check('Street own song talk, no Tobi/Kemi, no Bless', seq.some(s => s.includes('DJ Kolo & Zara talk —')) &&
      !seq.some(s => /Tobi|Kemi|♪ Bless/.test(s)));
  }
  if (ch < 2) { await ev(() => window.__game.changeRadioChannel(1)); await page.waitForTimeout(1600); }
}
// Time-of-day blocks: shows correlate with game time.
await ev(() => window.__game.changeRadioChannel(1)); await page.waitForTimeout(1600);
for (const [hour, block, jingle] of [[9,'morning','Morning'],[14,'afternoon','Afternoon Jingle'],[18,'evening','Evening Jingle'],[21,'night','Night Jingle']]) {
  await ev(h => { window.__game.setHour(h); window.__game.radioNext(); }, hour);
  await page.waitForTimeout(400);
  const info = await ev(() => window.__game.radioInfo());
  check(`game time ${hour}:00 -> ${block} block`, info.block === block && (info.segment || '').includes(jingle),
    `${info.block} | ${info.segment}`);
}
check('zero page errors', errors.length === 0, errors.join('; '));
await browser.close();
const failed = results.filter(r => !r[1]);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
