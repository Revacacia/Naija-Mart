// QA: other stations own scripts/songs, findable bus stop + guidance
// home, realistic competitor products. Screenshots for visual check.
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const results = [];
const check = (n, ok, x = '') => { results.push([n, !!ok]); console.log(ok ? 'PASS' : 'FAIL', n, x); };

// station scripts on disk
for (const f of ['docs/radio/highlife-gold-episode-001.md', 'docs/radio/street-wave-episode-001.md',
                 'scripts/generate-radio-highlife.py', 'scripts/generate-radio-street.py'])
  check(`script file ${f}`, fs.existsSync(f));
const main = fs.readFileSync('src/main.js', 'utf8');
check('Highlife own hosts in UI', main.includes('Golden Morning Ep.001 — Opening with Uncle Bayo & Mama Nkechi'));
check('Street own hosts in UI', main.includes('Street Wave Morning Ep.001 — Opening with DJ Kolo & Zara'));
check('bus guidance prompt in code', main.includes('follow yellow dots west to the shelter'));

const browser = await chromium.launch({ executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 } });
const errors = []; page.on('pageerror', e => errors.push(e.stack || e.message));
await page.goto('http://localhost:4174/?reset=1');
await page.waitForFunction(() => window.__game && window.__modelsReady, null, { timeout: 60000 });
const ev = (f, arg) => page.evaluate(f, arg);
await ev(() => { const g = window.__game; document.getElementById('btn-play').click(); g.finishTutorial();
  g.G.money = 900000; g.buyFurniture('checkout'); g.setPlacement(6.5, 5.2, Math.PI); g.confirmPlacement(); g.buyAsset('radio'); });
await page.waitForTimeout(1500);

// each station: own episode scenes in order + own song talk
const stationChecks = [
  [1, 'Highlife Gold', ['Golden Morning Ep.001 — Opening', 'Golden Memories', 'Advert Break',
     'Bayo & Nkechi Conversation', 'News & Weather', 'Music Introduction', '♪ Bless — Dah Boy',
     'Shout-Outs & Sign-Off'], /Uncle Bayo & Mama Nkechi talk —/, /Tobi|Kemi|♪ Money/],
  [2, 'Street Wave', ['Street Wave Morning Ep.001 — Opening', 'Street Check', 'Advert Break',
     'Kolo & Zara Conversation', 'News & Traffic', 'Music Introduction', '♪ Happy Hour — The White',
     'Shout-Outs & Sign-Off'], /DJ Kolo & Zara talk —/, /Tobi|Kemi|♪ Bless/],
];
for (const [ch, name, scenes, talkRe, bannedRe] of stationChecks) {
  await ev(c => { const g = window.__game; g.G.assets.radioChannel = c; g.setHour(9); }, ch);
  await ev(() => window.__game.changeRadioChannel(0));
  await page.waitForTimeout(1800);
  const seq = [];
  for (let i = 0; i < 34; i++) {
    const info = await ev(() => window.__game.radioInfo());
    seq.push(`${info.channel}|${info.kind}|${info.segment}`);
    await ev(() => window.__game.radioNext());
    await page.waitForTimeout(250);
  }
  console.log(name, seq.join(' | '));
  check(`${name} own episode scene order`,
    scenes.every((t, i, arr) => { const idx = seq.findIndex(x => x.includes(t));
      return idx >= 0 && (i === 0 || idx > seq.findIndex(x => x.includes(arr[i - 1]))); }));
  check(`${name} own presenter song talk`, seq.some((s, i) => talkRe.test(s) && /♪/.test(seq[i + 1] || '')) &&
    seq.some((s, i) => /♪/.test(s) && /talk after/.test(seq[i + 1] || '')));
  check(`${name} no other station hosts/songs`, !seq.some(s => bannedRe.test(s)));
  check(`${name} no back-to-back repeat`, seq.every((s, i) => i === 0 || s !== seq[i - 1]));
}
// time-of-day shows on other stations
for (const [ch, hour, label] of [[1, 14, 'Golden Classics'], [1, 18, 'Golden Drive'], [1, 21, 'Golden Memories at Night'],
                                  [2, 14, 'Street Requests'], [2, 18, 'Street Drive'], [2, 21, 'Outside Tonight on Street Wave']]) {
  await ev(([c, h]) => { const g = window.__game; g.G.assets.radioChannel = c; g.setHour(h); }, [ch, hour]);
  await ev(() => window.__game.changeRadioChannel(0));
  await page.waitForTimeout(1500);
  const seq = [];
  for (let i = 0; i < 6; i++) {
    seq.push((await ev(() => window.__game.radioInfo())).segment || '');
    await ev(() => window.__game.radioNext());
    await page.waitForTimeout(250);
  }
  check(`station ${ch} ${hour}:00 own show`, seq.some(s => s.includes(label)), seq.join(' | '));
}

// bus stop findable: locked shop, guidance prompt with arrow + distance,
// walk the dot path west, ride home
await ev(() => { const g = window.__game; g.G.shopLock = 'locked'; g.G.open = false;
  g.G.assets.radio = true; g.G.assets.radioOn = true; g.setHour(11);
  g.teleport(0.8, 11.2, -Math.PI / 2); });
await page.waitForTimeout(900);
let radioLock = await ev(() => window.__game.radioInfo());
check('lockdown: every radio speaker off', radioLock.lockdown && radioLock.speakersOff && !radioLock.playing &&
  radioLock.speakerLeds.every(v => v <= 0.05), JSON.stringify(radioLock));
await page.waitForTimeout(600);
let prompt = await ev(() => window.__game.prompt());
console.log('bus guidance prompt:', prompt);
check('locked shop guidance to bus stop', /Bus stop/.test(prompt) && /yellow dots/.test(prompt) && /\d+m/.test(prompt), prompt);
await page.screenshot({ path: 'screenshots/bus-stop-from-door.png' });
await ev(() => window.__game.teleport(-5.5, 10.6, -Math.PI / 2));
await page.waitForTimeout(600);
await page.screenshot({ path: 'screenshots/bus-stop-shelter.png' });
await ev(() => window.__game.teleport(-8.7, 9.9, Math.PI));
await page.waitForTimeout(400);
prompt = await ev(() => window.__game.prompt());
check('at bus stop ride prompt', /Bus go home/.test(prompt), prompt);
const rode = await ev(() => window.__game.rideBus(true));
await page.waitForFunction(() => window.__game.G.atHome, null, { timeout: 60000 }).catch(() => {});
const home = await ev(() => ({ atHome: window.__game.G.atHome, x: window.__game.player.pos.x }));
check('bus ride home works', rode && home.atHome, JSON.stringify(home));
await ev(() => { const g = window.__game; g.G.atHome = false; g.G.busT = 0; g.G.shopLock = 'unlocked'; g.setHour(11); g.teleport(0.8, 11.2, 0); });

// home camera: look around works even if checkout lock leaked home
await ev(() => { const g = window.__game; g.G.lockedCheckout = true; g.placeHomeSpawn(); });
await page.waitForTimeout(600);
const yaw0 = await ev(() => window.__game.cameraState().yaw);
await page.mouse.move(900, 400); await page.mouse.down();
await page.mouse.move(650, 330, { steps: 12 }); await page.mouse.up();
await page.waitForTimeout(500);
const homeCtl = await ev(() => window.__game.cameraState());
check('home look-around camera works', Math.abs(homeCtl.yaw - yaw0) > 0.3 && !homeCtl.lockedCheckout,
  JSON.stringify({ yaw0, ...homeCtl }));
await page.screenshot({ path: 'screenshots/home-look-around.png' });
const spawn = await ev(() => { const g = window.__game; g.placeHomeSpawn();
  return { spawn: g.homeSpawn(), pos: g.state().player, prompt: g.prompt() }; });
check('single home spawn, bed in view direction', Math.abs(spawn.pos.x - spawn.spawn.x) < 0.05 &&
  Math.abs(spawn.pos.z - spawn.spawn.z) < 0.05, JSON.stringify(spawn));
await page.waitForTimeout(500);
await page.screenshot({ path: 'screenshots/home-spawn-bed.png' });
const signPos = await ev(() => ({ shop: window.__game.busSignPos(), home: window.__game.homeBusSignPos() }));
check('bus sign before bench (shop + home)',
  signPos.shop.x > signPos.shop.benchX + 1.5 && signPos.home.z < signPos.home.benchZ - 1.5,
  JSON.stringify(signPos));
await ev(() => { const g = window.__game; g.G.atHome = false; g.teleport(-3.5, 10.6, -Math.PI / 2); });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/bus-sign-before-bench.png' });

// generator toggle: start, turn OFF at the gen, fuel stops burning
await ev(() => { const g = window.__game; g.G.genOwned = true; g.G.fuel = 5; g.G.powerOut = true;
  const gp = g.genPos(); g.teleport(gp.x - 1.2, gp.z, Math.PI / 2); });
await page.waitForTimeout(400);
prompt = await ev(() => window.__game.prompt());
check('gen start prompt', /Start generator/.test(prompt), prompt);
await ev(() => window.__game.interact());
await page.waitForTimeout(1800);
let gen = await ev(() => window.__game.genState());
check('generator started', gen.on, JSON.stringify(gen));
prompt = await ev(() => window.__game.prompt());
check('gen turn-off prompt while running', /Turn OFF generator/.test(prompt), prompt);
const fuelBefore = gen.fuel;
await ev(() => window.__game.interact());
await page.waitForTimeout(1500);
gen = await ev(() => window.__game.genState());
check('generator turned OFF, fuel not burning', !gen.on && gen.fuel >= fuelBefore - 0.02, JSON.stringify(gen));
prompt = await ev(() => window.__game.prompt());
check('gen start prompt again after off', /Start generator/.test(prompt), prompt);
await ev(() => { window.__game.G.powerOut = false; });

// competitor realistic products
await ev(() => window.__game.cityCompleteNext('shop'));
await page.waitForFunction(() => window.__allModelsReady, null, { timeout: 90000 }).catch(() => {});
await page.waitForTimeout(2500);
let comp = await ev(() => window.__game.competitorState());
console.log('competitor', JSON.stringify(comp));
check('competitor product slots filled', comp.productSlots >= 60, `${comp.productSlots} slots`);
check('competitor products are real GLB models', comp.realProducts >= 60, `${comp.realProducts} real`);
check('competitor all 8 product kinds', comp.productKinds.length === 8, comp.productKinds.join(','));
await ev(() => { const g = window.__game; const plots = [[-13.5,24.6],[-4.5,24.6],[4.5,24.6],[13.5,24.6]];
  const [x, z] = plots[g.competitorState().plot]; g.teleport(x - 1.5, z - 4.6, Math.PI); });
await page.waitForTimeout(1200);
await page.screenshot({ path: 'screenshots/mama-t-real-products-street.png' });
await ev(() => { const g = window.__game; const plots = [[-13.5,24.6],[-4.5,24.6],[4.5,24.6],[13.5,24.6]];
  const [x, z] = plots[g.competitorState().plot]; g.teleport(x - 0.4, z + 0.2, Math.PI); });
await page.waitForTimeout(1200);
comp = await ev(() => window.__game.competitorState());
check('inside competitor with real products', comp.inside && comp.realProducts >= 60);
await page.screenshot({ path: 'screenshots/mama-t-real-products-interior.png' });
// landlord vs shark distinct models/clothes + crate not giant
const npc = await ev(() => { const g = window.__game; g.G.rent.owed = 9000; g.spawnLandlord();
  const crate = g.makeFurnitureCrateMesh('shelf');
  let maxY = 0; crate.traverse(o => { if (o.isMesh) maxY = Math.max(maxY, o.position.y); });
  return { npc: g.npcState(), crateTop: maxY }; });
check('landlord distinct model + agbada outfit', npc.npc.landlord?.model === 'human-male-adult-04' && npc.npc.landlord?.outfit === 'landlord', JSON.stringify(npc));
check('furniture crate not giant', npc.crateTop < 1.2, JSON.stringify(npc));
await ev(() => { const g = window.__game; const l = g.npcState(); g.teleport(0.8, 13.2, 0); });
await page.waitForTimeout(1500);
await page.screenshot({ path: 'screenshots/landlord-agbada.png' });

// terminal cash screen: register + ₦10-minimum notes, no coins
const payUi = await ev(() => { const g = window.__game;
  g.G.checkout = { phase: 'pay', method: 'cash', total: 2350, received: 3000, giving: [500, 100], items: [], customer: null };
  document.getElementById('pay').classList.remove('hidden');
  g.renderChangePanel();
  return { denoms: [...document.querySelectorAll('#pay-denoms .denom')].map(b => b.dataset.value),
    coins: document.querySelectorAll('#pay-denoms .denom.coin').length,
    screen: document.querySelector('.register-screen')?.textContent || '' };
});
check('terminal cash screen notes only from ₦10', payUi.denoms.length === 7 && payUi.coins === 0 && payUi.denoms[6] === '10' &&
  /CASH PAYMENT/.test(payUi.screen) && /CHANGE:/.test(payUi.screen) && /GIVING:/.test(payUi.screen),
  JSON.stringify(payUi));
await page.screenshot({ path: 'screenshots/terminal-cash-screen.png' });
await ev(() => { window.__game.G.checkout = null; document.getElementById('pay').classList.add('hidden'); });

check('zero page errors', errors.length === 0, errors.join('; '));
await browser.close();
const failed = results.filter(r => !r[1]);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
