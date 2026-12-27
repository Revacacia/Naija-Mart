// Progression QA: milestones, expansion gate/unlock/buy, superstore wing.
import { chromium } from 'playwright-core';
const URL = process.env.QA_URL || 'http://localhost:4174/?reset=1&lowend=1';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome', args: ['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 420, height: 780 } });
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
await page.evaluate(() => localStorage.clear()); await page.goto('http://localhost:4174/?lowend=1', { waitUntil: 'domcontentloaded' }); // no reset: persistence check
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await page.click('#btn-play');
await page.waitForTimeout(1500);
const R = [];
const ok = (name, cond, extra='') => { R.push([!!cond, name, extra]); console.log(cond?'PASS':'FAIL', name, extra); };

let st = await page.evaluate(() => { const g=window.__game; g.G.money=500000; g.G.furniture.push({id:'co',type:'checkout',x:5,z:4,rot:0,stock:{}}); return g.progressionState(); });
ok('starts locked 0 points', st.points===0 && !st.expansion.unlocked && !st.superstore.unlocked, JSON.stringify(st.expansion));
let buy = await page.evaluate(() => window.__game.buyAsset('expansion'));
ok('expansion buy blocked before unlock (no money taken)', buy===false && await page.evaluate(()=>window.__game.G.money)===500000);
await page.waitForTimeout(500);
let goalsText = await page.evaluate(() => document.querySelector('#panel-body')?.innerText || '');
ok('locked buy opens GOALS with requirements/benefits', /Milestone points/.test(goalsText) && /Expansion locked/.test(goalsText) && /staff cap/.test(goalsText), goalsText.slice(0,160).replace(/\n/g,' | '));

// earn via mixed routes: sales/service + licence + staff + reputation
st = await page.evaluate(() => { const g=window.__game;
  g.G.progress.lifetimeSales=52000; g.G.progress.lifetimeServed=12; g.G.reputation=66;
  g.buyLicence('bags');
  const cands=g.G.staff.candidates; g.hireCandidate(cands[0].id); g.hireCandidate(cands[1].id);
  return g.checkMilestones(false); });
ok('mixed milestones give 7 points + expansion unlock', st.points===7 && st.expansion.unlocked, `points=${st.points} `+st.milestones.filter(m=>m.claimed).map(m=>m.id).join(','));
ok('milestone rewards paid', await page.evaluate(()=>window.__game.G.money) > 500000-12000, 'money='+await page.evaluate(()=>window.__game.G.money));

buy = await page.evaluate(() => window.__game.buyAsset('expansion'));
st = await page.evaluate(() => window.__game.progressionState());
ok('expansion buys when player chooses', buy===true && st.expansion.owned && st.staffMax===10, JSON.stringify({staffMax:st.staffMax,maxCustomers:st.maxCustomers}));
let place = await page.evaluate(() => window.__game.placementValid('shelf', -4, -11, 0));
let placeWingBefore = await page.evaluate(() => window.__game.placementValid('shelf', -9, -11, 0));
ok('back room shelf placement works, wing still closed', place===true && placeWingBefore===false, `${place}/${placeWingBefore}`);

buy = await page.evaluate(() => window.__game.buyAsset('superstore'));
ok('superstore blocked before 12 points', buy===false);
st = await page.evaluate(() => { const g=window.__game;
  g.G.progress.lifetimeSales=160000; g.G.progress.lifetimeServed=80;
  g.buyLicence('toys');
  const cands=g.G.staff.candidates; g.hireCandidate(cands[0].id); g.hireCandidate(cands[1].id);
  return g.checkMilestones(false); });
ok('later milestones unlock superstore (12+ points)', st.points>=12 && st.superstore.unlocked, `points=${st.points}`);
buy = await page.evaluate(() => window.__game.buyAsset('superstore'));
st = await page.evaluate(() => window.__game.progressionState());
let placeWing = await page.evaluate(() => window.__game.placementValid('shelf', -9, -11, 0));
ok('superstore wing buys: wider floor, staff cap 12', buy===true && st.superstore.owned && st.staffMax===12 && placeWing===true,
   JSON.stringify({staffMax:st.staffMax,maxCustomers:st.maxCustomers,placeWing}));

// persistence
await page.evaluate(() => window.__game.saveGame());
await page.goto('http://localhost:4174/?lowend=1', { waitUntil: 'domcontentloaded' }); // no reset: persistence check
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
st = await page.evaluate(() => window.__game.progressionState());
ok('progression + expansions persist after reload', st.expansion.owned && st.superstore.owned && st.points>=12 && st.lifetimeSales===160000, JSON.stringify({points:st.points,sales:st.lifetimeSales}));
await page.screenshot({ path: 'screenshots/progression-goals-portrait.png' });
console.log(`\n${R.filter(r=>r[0]).length} pass / ${R.filter(r=>!r[0]).length} fail; pageerrors: ${errors.length}`, errors.slice(0,3));
await browser.close();
process.exit(R.some(r=>!r[0]) || errors.length ? 1 : 0);
