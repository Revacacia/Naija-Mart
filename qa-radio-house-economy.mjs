// QA: radio rotation (no ID loop), new jingles/fictional ads, furnished
// house, economy rebalance break-even.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
const results = [];
const check = (n, ok, x = '') => { results.push([n, !!ok]); console.log(ok ? 'PASS' : 'FAIL', n, x); };
const dir = 'public/audio/radio';
const NEW = ['jingle-area-morning','jingle-area-drive','jingle-highlife-gold','jingle-street-wave','jingle-city-news','jingle-request-line',
  'advert-zobo-spark','advert-kuli-crunch','advert-yaji-fire','advert-golden-puffs','advert-tigernut-gold','advert-bubbla',
  'intro-city-dey-shine','intro-no-wahala','intro-palm-wine-evening','intro-golden-guitar','intro-wave-dey-move','intro-outside-tonight',
  'back-city-dey-shine','back-no-wahala','back-palm-wine-evening','back-golden-guitar','back-wave-dey-move','back-outside-tonight','show-talk-live'];
for (const f of NEW) {
  const p = `${dir}/${f}.mp3`;
  if (!fs.existsSync(p)) { check(`audio ${f}`, false, 'missing'); continue; }
  const dur = parseFloat(execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 ${p}`).toString());
  const vol = execSync(`ffmpeg -i ${p} -af volumedetect -f null - 2>&1 | grep mean_volume`).toString();
  const mean = parseFloat(vol.match(/-?[\d.]+(?= dB)/)?.[0] ?? -99);
  check(`audio ${f}`, dur > 3 && mean > -40, `${dur.toFixed(1)}s mean ${mean}dB`);
}
const browser = await chromium.launch({ executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 } });
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.goto('http://localhost:4174/?reset=1');
await page.waitForFunction(() => window.__game && window.__modelsReady, null, { timeout: 60000 });
const ev = f => page.evaluate(f);
await ev(() => { const g = window.__game; document.getElementById('btn-play').click(); g.finishTutorial();
  g.G.money = 900000; g.buyFurniture('checkout'); g.setPlacement(6.5, 5.2, Math.PI); g.confirmPlacement(); g.buyAsset('radio'); });
await page.waitForTimeout(1500);
// natural rotation: seek near end repeatedly, sequence must advance each time
const seq = [];
for (let i = 0; i < 24; i++) {
  const info = await ev(() => window.__game.radioInfo());
  seq.push(`${info.segIdx}:${info.kind}:${info.segment}`);
  await ev(() => window.__game.radioSeekEnd());
  await page.waitForTimeout(1600);
}
console.log('area seq', seq.join(' | '));
const idxs = seq.map(s => parseInt(s));
const uniq=[...new Set(idxs)];
check('radio advances, no ID loop', uniq.length>=8 && uniq.every((v,i)=>i===0||v===uniq[i-1]+1), idxs.join(','));
check('rotation includes show/song/news/advert/jingle',
  ['show','song','news','advert','jingle'].every(k => seq.some(s => s.includes(':'+k+':'))), seq.join(','));
// all channels rotate through kinds
for (const [name, kinds] of [['Highlife', ['song','news','advert']], ['Street Wave', ['song','news','advert']]]) {
  await ev(() => window.__game.changeRadioChannel(1));
  await page.waitForTimeout(1600);
  const s2 = [];
  for (let i = 0; i < 21; i++) {
    const info = await ev(() => window.__game.radioInfo());
    s2.push(`${info.channel}|${info.kind}|${info.segment}`);
    await ev(() => window.__game.radioNext());
    await page.waitForTimeout(350);
  }
  console.log(name, s2.join(' | '));
  check(`${name} rotation kinds`, kinds.every(k => s2.some(s => s.includes('|'+k+'|'))));
  check(`${name} no repeat segment back-to-back`, s2.every((s, i) => i === 0 || s !== s2[i-1]));
}
// economy
const eco = await ev(() => window.__game.economyState());
console.log('economy', JSON.stringify(eco));
check('rent lowered 9k/4d ext 1500', eco.rent === 9000 && eco.rentEvery === 4 && eco.extFee === 1500);
check('loan 15% longer terms', eco.loanOffers.every(o => Math.abs(o.repay / o.principal - 1.15) < 0.01 && o.days >= 4));
check('product margins >=40%', eco.products.every(p => p.margin >= 0.4), eco.products.map(p=>p.id+':'+p.margin).join(','));
check('furniture cheaper', eco.furniture.checkout === 8000 && eco.furniture.shelf === 5000 && eco.furniture.fridge === 9000);
check('gen/fuel cheaper', eco.gen === 9000 && eco.fuel === 550);
// break-even model: start 60k, terminal+shelf+stock ~20k, gross/day at
// 18 served x 2.2 items x avg margin ~470/item ~ 18.6k gross... use
// conservative 14 served: gross must cover rent/day 2250 + fuel ~800.
const avgMargin = eco.products.reduce((a,p)=>a+(p.price-p.cost),0)/eco.products.length;
const grossDay = 14 * 2.2 * avgMargin;
check('break-even: conservative gross/day > rent+fuel/day', grossDay > eco.rent/eco.rentEvery + 800,
  `gross ₦${Math.round(grossDay)} vs costs ₦${Math.round(eco.rent/eco.rentEvery+800)}`);
// house: teleport home, screenshot rooms, prompts
await ev(() => { const g = window.__game; g.G.atHome = true; g.teleport(-25.2, -10.2, 0); });
await page.waitForTimeout(1200);
await page.screenshot({ path: 'screenshots/house-living.png' });
await ev(() => window.__game.teleport(-31.7, -11.5, 0.6));
await page.waitForTimeout(900);
await page.screenshot({ path: 'screenshots/house-bedroom.png' });
await ev(() => window.__game.teleport(-27.5, -8.1, 2.35));
await page.waitForTimeout(900);
await page.screenshot({ path: 'screenshots/house-kitchen.png' });
const prompts = await ev(() => { const g = window.__game; const out = {};
  g.teleport(-25.2, -13.4, 0); out.tv = g.prompt();
  g.teleport(-24.4, -6.6, 0); out.kitchen = g.prompt();
  g.teleport(-31.7, -12.8, 0); out.sleep = g.prompt();
  return out; });
console.log('home prompts', JSON.stringify(prompts));
check('home TV prompt', /TV/.test(prompts.tv), prompts.tv);
check('home kitchen prompt', /Cook/.test(prompts.kitchen), prompts.kitchen);
check('home sleep prompt', /Sleep/.test(prompts.sleep), prompts.sleep);
// presenter flow: intro -> song -> back-announce in sequence (Area FM)
await ev(() => { const g=window.__game; if(g.radioInfo().channelIdx!==0)g.changeRadioChannel(1); });
await page.waitForTimeout(1600);
const flow=[];
for(let i=0;i<14;i++){ const info=await ev(()=>window.__game.radioInfo()); flow.push(info.segment);
  await ev(()=>window.__game.radioNext()); await page.waitForTimeout(300); }
console.log('presenter flow', flow.join(' | '));
check('presenter intro before song', flow.some((s,i)=>/Presenter intro/.test(s)&&/♪/.test(flow[i+1]||'')), flow.join(','));
check('back-announce after song', flow.some((s,i)=>/♪/.test(s)&&/Back-announce/.test(flow[i+1]||'')), flow.join(','));
// Mama T glass storefront: force competitor, view from street, enter
await ev(() => { window.__game.G.atHome=false; window.__game.cityCompleteNext('shop'); });
await page.waitForTimeout(2000);
const comp = await ev(() => window.__game.competitorState());
console.log('competitor', JSON.stringify(comp));
const plots=[[-13.5,24.6],[-4.5,24.6],[4.5,24.6],[13.5,24.6]];
const [px,pz]=plots[comp.plot];
await page.evaluate(([x,z])=>window.__game.teleport(x+0.5,z-7.5,0),[px,pz]);
await page.waitForTimeout(1000);
await page.screenshot({path:'screenshots/mama-t-storefront.png'});
await page.evaluate(([x,z])=>window.__game.teleport(x-0.4,z+0.2,Math.PI),[px,pz]);
await page.waitForTimeout(1000);
const comp2 = await ev(() => window.__game.competitorState());
check('Mama T enterable interior', comp.exists && comp2.inside, JSON.stringify(comp2));
await page.screenshot({path:'screenshots/mama-t-interior.png'});
const guide = await ev(() => { const g=window.__game; g.G.atHome=true; g.teleport(-28,-6.6,0); return g.prompt(); });
console.log('home guidance', guide);
check('home->shop guidance prompt', /bus stop/.test(guide) && /yellow dots/.test(guide) && /m:/.test(guide), guide);
check('zero page errors', errors.length === 0, errors.join('; '));
await browser.close();
const failed = results.filter(r => !r[1]);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
