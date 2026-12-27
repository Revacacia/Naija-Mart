// Radio v7-v11 QA: timeless scripts (no episode/debut), expanded segment
// counts/durations, shuffled no-repeat rotation over several days,
// segment advance + channel change, lockdown off. Preview must be running.
import { chromium } from 'playwright-core';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const results = [];
const check = (n, ok, x = '') => { results.push([n, !!ok]); console.log(ok ? 'PASS' : 'FAIL', n, x); };
const dur = (f) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }));

// ---- static: manifest, transcripts, audio validity ----
const manifest = JSON.parse(readFileSync('docs/radio/radio-v7-manifest.json', 'utf8'));
const segs = manifest.segments || manifest.newSegments || [];
check('manifest has >=60 new segments', segs.length >= 60, `n=${segs.length}`);
const transcripts = segs.map((s) => (s.transcript || '').trim().toLowerCase());
check('transcripts unique', new Set(transcripts).size === transcripts.length,
  `${new Set(transcripts).size}/${transcripts.length}`);
const badWords = /first episode|episode one|episode 001|ep\.001|debut|first show|first golden morning|welcome to the first/i;
check('no episode/debut refs in new transcripts', !transcripts.some((t) => badWords.test(t)));
let totalSec = 0, totalBytes = 0, missing = 0, invalid = 0;
const perStation = {}, perKind = {};
for (const s of segs) {
  const f = `public/audio/radio/${s.file}.mp3`;
  if (!existsSync(f)) { missing++; continue; }
  const d = dur(f);
  if (!(d > 2)) invalid++;
  totalSec += d; totalBytes += statSync(f).size;
  perStation[s.channel] = (perStation[s.channel] || 0) + 1;
  perKind[s.kind] = (perKind[s.kind] || 0) + 1;
}
console.log('RADIO V7 new:', JSON.stringify({ count: segs.length, minutes: +(totalSec / 60).toFixed(2),
  mib: +(totalBytes / 1048576).toFixed(2), perStation, perKind }));
check('all new audio files exist + valid duration', missing === 0 && invalid === 0, `missing=${missing} invalid=${invalid}`);
check('each station >=18 new segments', [0, 1, 2].every((c) => (perStation[c] || 0) >= 18), JSON.stringify(perStation));

// ---- static v8: artist talk + Number 1 ----
const manifest8 = JSON.parse(readFileSync('docs/radio/radio-v8-manifest.json', 'utf8'));
const segs8 = manifest8.segments || [];
check('v8 manifest has 39 artist-talk segments', segs8.length === 39, `n=${segs8.length}`);
const tr8 = segs8.map((x) => (x.transcript || '').trim().toLowerCase());
check('v8 transcripts unique + timeless', new Set(tr8).size === tr8.length && !tr8.some((t) => badWords.test(t)),
  `${new Set(tr8).size}/${tr8.length}`);
let sec8 = 0, miss8 = 0;
for (const x of segs8) { const f = `public/audio/radio/${x.file}.mp3`;
  if (!existsSync(f)) { miss8++; continue; } const d = dur(f); if (!(d > 2)) miss8++; sec8 += d; }
console.log('RADIO V8 artist-talk:', JSON.stringify({ count: segs8.length, minutes: +(sec8 / 60).toFixed(2) }));
check('v8 audio files exist + valid', miss8 === 0, `bad=${miss8}`);
const fiveSongs = ['songPass', 'songNumberOne', 'songBless', 'songMoney', 'songHappy'];
check('artist intro+back for 5 songs x 3 stations', [0, 1, 2].every((c) => fiveSongs.every((sk) =>
  ['intro', 'back'].every((lt) => segs8.some((x) => x.channel === c && x.songKey === sk && x.linkType === lt)))));
check('cross-song Not So Really talk x2 per station', [0, 1, 2].every((c) =>
  segs8.filter((x) => x.channel === c && !x.songKey && /number 1/.test(x.transcript.toLowerCase()) &&
    /pass it round/.test(x.transcript.toLowerCase())).length >= 2));
check('Number 1 song file valid ~174s', existsSync('public/audio/radio/song-number-one.mp3') &&
  Math.abs(dur('public/audio/radio/song-number-one.mp3') - 173.92) < 2,
  existsSync('public/audio/radio/song-number-one.mp3') ? `${dur('public/audio/radio/song-number-one.mp3').toFixed(1)}s` : 'missing');

// ---- static v9: Do or Die artist talk ----
const manifest9 = JSON.parse(readFileSync('docs/radio/radio-v9-manifest.json', 'utf8'));
const segs9 = manifest9.segments || [];
check('v9 manifest has 18 artist-talk segments', segs9.length === 18, `n=${segs9.length}`);
const tr9 = segs9.map((x) => (x.transcript || '').trim().toLowerCase());
check('v9 transcripts unique + timeless', new Set(tr9).size === tr9.length && !tr9.some((x) => badWords.test(x)),
  `${new Set(tr9).size}/${tr9.length}`);
let sec9 = 0, miss9 = 0;
for (const x of segs9) { const f = `public/audio/radio/${x.file}.mp3`;
  if (!existsSync(f)) { miss9++; continue; } const d = dur(f); if (!(d > 2)) miss9++; sec9 += d; }
console.log('RADIO V9 artist-talk:', JSON.stringify({ count: segs9.length, minutes: +(sec9 / 60).toFixed(2) }));
check('v9 audio files exist + valid', miss9 === 0, `bad=${miss9}`);
check('Do or Die 2 intro + 2 back variants x 3 stations', [0, 1, 2].every((c) =>
  ['intro', 'back'].every((lt) => segs9.filter((x) => x.channel === c && x.songKey === 'songDoOrDie' && x.linkType === lt).length === 2)));
check('cross-song The White talk x2 per station', [0, 1, 2].every((c) =>
  segs9.filter((x) => x.channel === c && !x.songKey && /do or die/.test(x.transcript.toLowerCase()) &&
    /happy hour/.test(x.transcript.toLowerCase())).length >= 2));
check('Do or Die song file valid ~160s', existsSync('public/audio/radio/song-do-or-die.mp3') &&
  Math.abs(dur('public/audio/radio/song-do-or-die.mp3') - 160.08) < 2,
  existsSync('public/audio/radio/song-do-or-die.mp3') ? `${dur('public/audio/radio/song-do-or-die.mp3').toFixed(1)}s` : 'missing');

// ---- static v10: 4U artist talk ----
const manifest10 = JSON.parse(readFileSync('docs/radio/radio-v10-manifest.json', 'utf8'));
const segs10 = manifest10.segments || [];
check('v10 manifest has 18 artist-talk segments', segs10.length === 18, `n=${segs10.length}`);
const tr10 = segs10.map((x) => (x.transcript || '').trim().toLowerCase());
check('v10 transcripts unique + timeless', new Set(tr10).size === tr10.length && !tr10.some((x) => badWords.test(x)),
  `${new Set(tr10).size}/${tr10.length}`);
let sec10 = 0, miss10 = 0;
for (const x of segs10) { const f = `public/audio/radio/${x.file}.mp3`;
  if (!existsSync(f)) { miss10++; continue; } const d = dur(f); if (!(d > 2)) miss10++; sec10 += d; }
console.log('RADIO V10 artist-talk:', JSON.stringify({ count: segs10.length, minutes: +(sec10 / 60).toFixed(2) }));
check('v10 audio files exist + valid', miss10 === 0, `bad=${miss10}`);
check('4U 2 intro + 2 back variants x 3 stations', [0, 1, 2].every((c) =>
  ['intro', 'back'].every((lt) => segs10.filter((x) => x.channel === c && x.songKey === 'song4U' && x.linkType === lt).length === 2)));
check('no wrong titles anywhere in radio text', !/do or due/i.test(
  [readFileSync('src/main.js', 'utf8'), JSON.stringify(manifest9), JSON.stringify(manifest10)].join(' ')));
check('4U song file valid ~168s', existsSync('public/audio/radio/song-4u.mp3') &&
  Math.abs(dur('public/audio/radio/song-4u.mp3') - 168.4) < 2,
  existsSync('public/audio/radio/song-4u.mp3') ? `${dur('public/audio/radio/song-4u.mp3').toFixed(1)}s` : 'missing');

// ---- static v11: Burst Brain artist talk ----
const manifest11 = JSON.parse(readFileSync('docs/radio/radio-v11-manifest.json', 'utf8'));
const segs11 = manifest11.segments || [];
check('v11 manifest has 18 artist-talk segments', segs11.length === 18, `n=${segs11.length}`);
const tr11 = segs11.map((x) => (x.transcript || '').trim().toLowerCase());
check('v11 transcripts unique + timeless', new Set(tr11).size === tr11.length && !tr11.some((x) => badWords.test(x)),
  `${new Set(tr11).size}/${tr11.length}`);
let sec11 = 0, miss11 = 0;
for (const x of segs11) { const f = `public/audio/radio/${x.file}.mp3`;
  if (!existsSync(f)) { miss11++; continue; } const d = dur(f); if (!(d > 2)) miss11++; sec11 += d; }
console.log('RADIO V11 artist-talk:', JSON.stringify({ count: segs11.length, minutes: +(sec11 / 60).toFixed(2) }));
check('v11 audio files exist + valid', miss11 === 0, `bad=${miss11}`);
check('Burst Brain 2 intro + 2 back variants x 3 stations', [0, 1, 2].every((c) =>
  ['intro', 'back'].every((lt) => segs11.filter((x) => x.channel === c && x.songKey === 'songBurstBrain' && x.linkType === lt).length === 2)));
check('cross-song NUL talk x2 per station', [0, 1, 2].every((c) =>
  segs11.filter((x) => x.channel === c && !x.songKey && /burst brain/.test(x.transcript.toLowerCase()) &&
    /4u|four you/.test(x.transcript.toLowerCase())).length >= 2));
check('Burst Brain song file valid ~172s', existsSync('public/audio/radio/song-burst-brain.mp3') &&
  Math.abs(dur('public/audio/radio/song-burst-brain.mp3') - 172.44) < 2,
  existsSync('public/audio/radio/song-burst-brain.mp3') ? `${dur('public/audio/radio/song-burst-brain.mp3').toFixed(1)}s` : 'missing');

// grep shipped radio text surfaces
const grepTargets = ['src/main.js', 'index.html'];
for (const d of ['docs/radio', 'scripts']) {
  for (const f of readdirSync(d)) if (/radio/.test(f)) grepTargets.push(`${d}/${f}`);
}
const hits = [];
for (const f of grepTargets) {
  const txt = readFileSync(f, 'utf8');
  if (badWords.test(txt)) hits.push(f);
}
check('no episode/debut refs in radio scripts/docs/UI', hits.length === 0, hits.join(','));

// total library before/after (101 files / 59.98min before v7)
const allMp3 = readdirSync('public/audio/radio').filter((f) => f.endsWith('.mp3'));
let allSec = 0;
for (const f of allMp3) allSec += dur(`public/audio/radio/${f}`);
console.log(`RADIO LIBRARY after: files=${allMp3.length} minutes=${(allSec / 60).toFixed(2)} (before 101 files / 59.98min)`);

// ---- browser: queue rotation simulation + playback advance/channel ----
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await page.evaluate(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.G.money += 200000; });

const sim = await page.evaluate(() => {
  const g = window.__game;
  const counts = g.radioCounts();
  const blocks = ['morning', 'afternoon', 'evening', 'night'];
  let sameSeqDays = 0, dupInQueue = 0, songAdjacency = 0, queues = 0, minRepeatGap = Infinity, numberOneUnits = 0, doOrDieUnits = 0, fourUUnits = 0, burstUnits = 0, artistTalkKeys = 0;
  const songKeys = ['songPass', 'songNumberOne', 'songBless', 'songMoney', 'songHappy', 'songDoOrDie', 'song4U', 'songBurstBrain', 'cruiseSong', 'blessRaw', 'happyRaw'];
  for (let ch = 0; ch < 3; ch++) for (const b of blocks) {
    const seqs = [];
    let history = [];
    for (let day = 1; day <= 5; day++) {
      const q = g.radioQueue(ch, b, day, 0, history);
      queues++;
      seqs.push(q.keys.join(','));
      const seen = new Map();
      q.keys.forEach((k, i) => {
        if (seen.has(k) && !songKeys.includes(k)) dupInQueue++;
        if (seen.has(k)) minRepeatGap = Math.min(minRepeatGap, i - seen.get(k));
        seen.set(k, i);
      });
      for (let i = 1; i < q.units.length; i++)
        if (q.units[i].type === 'song' && q.units[i - 1].type === 'song') songAdjacency++;
      numberOneUnits += q.units.filter((u) => u.songKey === 'songNumberOne').length;
      doOrDieUnits += q.units.filter((u) => u.songKey === 'songDoOrDie').length;
      fourUUnits += q.units.filter((u) => u.songKey === 'song4U').length;
      burstUnits += q.units.filter((u) => u.songKey === 'songBurstBrain').length;
      artistTalkKeys += q.keys.filter((k) => /Artist.*V(8|9|10|11)$/.test(k)).length;
      history = [...history, ...q.keys].slice(-48);
    }
    if (new Set(seqs).size < seqs.length) sameSeqDays++;
  }
  return { counts, queues, sameSeqDays, dupInQueue, songAdjacency, numberOneUnits, doOrDieUnits, fourUUnits, burstUnits, artistTalkKeys,
    minRepeatGap: minRepeatGap === Infinity ? null : minRepeatGap };
});
console.log('RADIO SIM', JSON.stringify(sim));
check('queue order varies across 5 days (no identical daily sequence)', sim.sameSeqDays === 0, `same=${sim.sameSeqDays}`);
check('no duplicate non-song segment inside a queue', sim.dupInQueue === 0, `dup=${sim.dupInQueue}`);
check('no back-to-back song units', sim.songAdjacency === 0, `adj=${sim.songAdjacency}`);
check('runtime segment keys expanded', sim.counts.segmentKeys >= 270, JSON.stringify(sim.counts));
check('Number 1 rotates in queues', sim.numberOneUnits >= 40, `units=${sim.numberOneUnits}`);
check('Do or Die rotates in queues', sim.doOrDieUnits >= 30, `units=${sim.doOrDieUnits}`);
check('4U rotates in queues', sim.fourUUnits >= 30, `units=${sim.fourUUnits}`);
check('Burst Brain rotates in queues', sim.burstUnits >= 30, `units=${sim.burstUnits}`);
check('artist-talk rotates in queues', sim.artistTalkKeys >= 100, `keys=${sim.artistTalkKeys}`);

// playback: buy radio, advance segments, change channel, lockdown off
await page.evaluate(() => {
  const g = window.__game;
  g.buyFurniture('checkout'); g.setPlacement(0, 4.2, 0); g.confirmPlacement();
  g.buyAsset('radio'); g.G.shopLock = 'unlocked'; g.setStoreOpen(true);
});
await page.waitForTimeout(2500);
let info = await page.evaluate(() => window.__game.radioInfo());
console.log('RADIO PLAY', JSON.stringify(info));
check('radio plays with queue', !!info.segment && info.queueLength > 10, JSON.stringify(info));
const firstKey = info.segKey;
await page.evaluate(() => window.__game.radioNext());
await page.waitForTimeout(1200);
info = await page.evaluate(() => window.__game.radioInfo());
check('segment advances', info.segKey && info.segKey !== firstKey, `${firstKey} -> ${info.segKey}`);
await page.evaluate(() => window.__game.changeRadioChannel(1));
await page.waitForTimeout(2500);
info = await page.evaluate(() => window.__game.radioInfo());
check('channel changes + plays', info.channelIdx === 1 && !!info.segment, JSON.stringify(info));
await page.evaluate(() => { window.__game.G.shopLock = 'locked'; });
await page.waitForTimeout(800);
info = await page.evaluate(() => window.__game.radioInfo());
check('lockdown speakers off', info.lockdown && info.speakersOff, JSON.stringify(info));

check('zero console/page errors', errors.length === 0, errors.slice(0, 5).join(' | '));
await browser.close();
const failed = results.filter((r) => !r[1]);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
