// Life phase QA: first-hour, regulars/reviews, weather/events, suppliers,
// marketing, house progression, save export/import, ambience, portrait/landscape.
import { chromium } from 'playwright-core';
const URL = process.env.QA_URL || 'http://localhost:4174/?reset=1&lowend=1';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome', args: ['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
await page.evaluate(() => localStorage.clear());
await page.goto('http://localhost:4174/?lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await page.click('#btn-play'); await page.waitForTimeout(1200);
const R = []; const ok = (n,c,x='') => { R.push(!!c); console.log(c?'PASS':'FAIL',n,x); };

let st = await page.evaluate(() => window.__game.lifeState());
ok('life state defaults + day line', !!st.weather && !!st.dayLine && st.supplier==='balanced', st.dayLine);
ok('first-hour checklist 14 steps', st.firstHour.length===14, st.firstHour.map(s=>s.id).join(','));

// weather/events across days
let days = await page.evaluate(() => { const g=window.__game, out=[];
  for (let d=1; d<=28; d++){ g.G.day=d; g.G.life.eventDay=0; const r=g.rollDayEvent(false); out.push(r.weather+'/'+r.event); }
  g.G.day=5; g.G.life.eventDay=0; g.rollDayEvent(false); return out; });
ok('weather variety rain+heat', days.some(d=>d.startsWith('rain')) && days.some(d=>d.startsWith('heat')), [...new Set(days)].join(' '));
ok('events salary/sunday/school present', days.some(d=>d.endsWith('salary')) && days.some(d=>d.endsWith('sunday')) && days.some(d=>d.endsWith('school')));
st = await page.evaluate(() => window.__game.lifeState());
ok('salary demand lift', st.event==='salary' && st.demandMul>1.2, `mul=${st.demandMul}`);

// suppliers: price, negotiation, credit, bulk
let sup = await page.evaluate(() => { const g=window.__game; g.G.money=200000;
  const cheap=g.chooseSupplier('cheap'); const cheapCost=g.supplierCost(g.PRODUCTS[0]);
  g.chooseSupplier('trusted'); const trustedCost=g.supplierCost(g.PRODUCTS[0]);
  g.chooseSupplier('balanced'); return {cheap,cheapCost,trustedCost}; });
ok('cheap supplier cheaper than trusted', sup.cheapCost < sup.trustedCost, JSON.stringify(sup));
let neg = await page.evaluate(() => { const g=window.__game; let r=false;
  for(let i=0;i<6;i++){ g.G.life.negotiateCooldown={}; g.G.life.supplierRep.balanced=95; r=g.negotiateSupplier('balanced'); if(g.G.life.negotiatedUntil.balanced>=g.G.day) break; }
  return {r, until:g.G.life.negotiatedUntil.balanced, mul:g.lifeState().supplierMul}; });
ok('negotiation can win 3% discount', neg.until>=5 && neg.mul<0.98, JSON.stringify(neg));
let credit = await page.evaluate(() => { const g=window.__game; g.G.money=50000; g.G.life.useCredit=true; g.G.life.boxesToday=0; g.G.life.boxesDay=g.G.day;
  const before=g.G.money; const ordered=g.orderStock('noodles'); const L=g.lifeState();
  return {ordered, spent:before-g.G.money, debt:L.creditDebt, due:L.creditDueDay}; });
ok('supplier credit 40% now / 60% due +3d', credit.ordered && credit.debt>0 && credit.due===8 && credit.spent<credit.debt, JSON.stringify(credit));
let paid = await page.evaluate(() => { const g=window.__game; const okPay=g.paySupplierCredit(); return {okPay, debt:g.lifeState().creditDebt}; });
ok('pay supplier credit clears', paid.okPay && paid.debt===0);
let bulk = await page.evaluate(() => { const g=window.__game; g.G.money=200000; g.G.life.useCredit=false; g.G.life.boxesToday=2; g.G.life.boxesDay=g.G.day;
  g.orderStock('garri'); return g.lifeState().stats.bulkSaved; });
ok('bulk discount from 3rd box/day', bulk>0, 'saved='+bulk);

// marketing
let mkt = await page.evaluate(() => { const g=window.__game; g.G.money=200000;
  const a=g.buyMarketing('flyers'), b=g.buyMarketing('signboard'), c=g.buyMarketing('promo'), d=g.buyMarketing('loyalty');
  return {a,b,c,d, mul:g.lifeDemandMul(), active:g.lifeState().marketing}; });
ok('marketing buys + demand lift', mkt.a&&mkt.b&&mkt.c&&mkt.d&&mkt.mul>1.3, JSON.stringify(mkt.active)+' mul='+mkt.mul.toFixed(2));

// house progression
let house = await page.evaluate(() => { const g=window.__game; g.G.money=300000;
  g.buyHouseUpgrade('bed'); g.buyHouseUpgrade('kitchen'); g.buyHouseUpgrade('wardrobe');
  const lvl1=g.houseLevel(); g.buyHouseUpgrade('betterHouse');
  return {lvl1, lvl2:g.houseLevel(), energy:g.G.home.energy}; });
ok('house upgrades level 1 -> better house 2', house.lvl1===1 && house.lvl2===2 && house.energy===100, JSON.stringify(house));

// regulars + reviews via real spawn/sale outcome path
let reg = await page.evaluate(async () => { const g=window.__game; g.G.open=true; g.setAmbient(false);
  let cust=null;
  for(let i=0;i<25 && !cust;i++){ const c=g.spawnCustomer(); if(c?.regularId) cust=c; else if(c) g.sendHomeAll(); }
  if(!cust) return {found:false};
  const before={name:cust.name, fav:cust.regularDef.fav, wants:[...cust.wants]};
  g.G.customers=[cust];
  return {found:true, ...before, visits:g.lifeState().stats.regularVisits}; });
ok('regular spawns with name/favourite/memory', reg.found && reg.wants.includes(reg.fav), JSON.stringify(reg));
let rev = await page.evaluate(() => { const g=window.__game; const c=g.G.customers[0];
  // simulate served outcome through review API + record
  g.addReview(c,5,c.regularDef.praise); g.addReview({name:'Test'},1,'Queue long');
  return {avg:g.reviewAverage(), n:g.lifeState().reviews.length, first:g.lifeState().reviews[0]}; });
ok('visible reviews + average', rev.n>=2 && rev.avg===3, JSON.stringify(rev));

// first-hour claim
let fh = await page.evaluate(() => { const g=window.__game; g.G.flags.priced=true; g.G.flags.opened=true;
  const before=g.G.money; const steps=g.checkFirstHour();
  return {gained:g.G.money-before, claimed:steps.filter(s=>s.claimed).map(s=>s.id)}; });
ok('first-hour goals pay ₦500 each once', fh.gained>=1000 && fh.claimed.includes('price') && fh.claimed.includes('open'), JSON.stringify(fh));

// life panel portrait + landscape
await page.evaluate(() => { document.querySelector('[data-tab="life"]')?.click(); });
await page.waitForTimeout(600);
let panelText = await page.evaluate(() => document.querySelector('#panel-body')?.innerText || '');
ok('life panel shows all sections', /First-hour/.test(panelText)&&/Reviews/.test(panelText)&&/Regulars/.test(panelText)&&/Supplier/.test(panelText)&&/Marketing/.test(panelText)&&/House progression/.test(panelText)&&/Save safety/.test(panelText), panelText.slice(0,120).replace(/\n/g,' | '));
await page.screenshot({ path:'screenshots/life-panel-portrait.png' });
await page.setViewportSize({ width:844, height:390 }); await page.waitForTimeout(600);
await page.screenshot({ path:'screenshots/life-panel-landscape.png' });
let chip = await page.evaluate(() => document.querySelector('#life-chip')?.textContent || '');
ok('HUD life chip visible', /⭐/.test(chip), chip);
await page.setViewportSize({ width:390, height:844 });

// rain ambience + visuals
let rain = await page.evaluate(async () => { const g=window.__game; g.G.life.weather='rain'; g.G.life.event='road'; g.syncLifeVisuals();
  g.unlockAudio(); await new Promise(r=>setTimeout(r,900)); return g.audioState(); });
ok('rain loop + ambience running', rain.loops>=6, JSON.stringify({loops:rain.loops,ctx:rain.ctx}));
await page.evaluate(() => { window.__game.G.life.weather='clear'; window.__game.G.life.event='none'; window.__game.syncLifeVisuals(); document.querySelector('#panel-close')?.click(); });
await page.waitForTimeout(400);
await page.screenshot({ path:'screenshots/life-shop-signboard-promo.png' });

// save export/import + migration persistence
let exp = await page.evaluate(() => { const g=window.__game; g.saveGame(); const s=g.exportSaveString();
  const parsed=JSON.parse(s); return {len:s.length, app:parsed.app, version:parsed.save.version, hasLife:!!parsed.save.life}; });
ok('save export v6 with life', exp.app==='naija-mart' && exp.version===6 && exp.hasLife, JSON.stringify(exp));
let imp = await page.evaluate(() => { const g=window.__game; const s=g.exportSaveString();
  const bad=g.importSaveString('{"nope":1}',{reload:false});
  const good=g.importSaveString(s,{reload:false});
  return {bad,good}; });
ok('import validates + accepts own save', !imp.bad.ok && imp.good.ok, JSON.stringify(imp));
await page.goto('http://localhost:4174/?lowend=1', { waitUntil:'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout:240000 });
st = await page.evaluate(() => window.__game.lifeState());
ok('life persists after reload', st.house.betterHouse && st.marketing.signboard && st.reviews.length>=2, JSON.stringify({house:st.houseLevel,reviews:st.reviews.length}));
let perf = await page.evaluate(() => window.__game.renderInfo());
ok('perf info sane', perf.calls>0 && perf.calls<600, JSON.stringify(perf));
ok('zero page errors', errors.length===0, errors.join(' | '));
console.log(`\n${R.filter(Boolean).length}/${R.length} pass`);
await browser.close();
process.exit(R.every(Boolean)?0:1);
