import { chromium } from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const base=process.env.QA_BASE||'http://localhost:5173';
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
let pass=0,fail=0;const errors=[];
const check=(n,ok,x='')=>{console.log(`${ok?'PASS':'FAIL'} ${n} ${x}`);ok?pass++:fail++;if(!ok)process.exitCode=1;};
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage();
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('pageerror',e=>errors.push(String(e)));
await page.goto(base+'/?reset=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__modelsReady,null,{timeout:240000});
await page.evaluate(()=>{const g=window.__game;document.querySelector('#btn-play').click();g.finishTutorial?.();});
await page.waitForTimeout(500);
let st=await page.evaluate(()=>{const g=window.__game,s=g.state();return{open:s.open,hour:s.hour,customers:s.customers,atHome:g.G.atHome,ambient:g.G.ambient,spawnT:g.G.spawnT,lock:g.G.shopLock};});
console.log('START',JSON.stringify(st));
// Open via the real HUD button, like a player
const t0=Date.now();
const spawnAtOpen=await page.evaluate(()=>{document.querySelector('#btn-open').click();return window.__game.G.spawnT;});
console.log('SPAWNT at open',spawnAtOpen);
check('first open pulls customer soon but not instantly (4-8 game-s day1)',spawnAtOpen>=4&&spawnAtOpen<=8,String(spawnAtOpen));
let firstMs=-1;
for(let i=0;i<90;i++){await page.waitForTimeout(1000);
  st=await page.evaluate(()=>{const g=window.__game,s=g.state();return{open:s.open,hour:s.hour,customers:s.customers,atHome:g.G.atHome,spawnT:+g.G.spawnT.toFixed(1)};});
  if(st.customers>0){firstMs=Date.now()-t0;break;}}
console.log('FIRST',firstMs,JSON.stringify(st));
check('first customer arrives after opening (headless slow)',firstMs>0,String(firstMs));
// Buying: stocked shelf + reduced price; customer wanting unstocked
// rice must substitute stocked noodles, not leave empty.
await page.evaluate(()=>{const g=window.__game;
  g.buyFurniture('checkout');g.setPlacement(5.4,4.6,0);g.confirmPlacement();
  g.buyFurniture('shelf');g.setPlacement(-3,-2,0);const shelf=g.confirmPlacement();
  shelf.rows[0].product='noodles';shelf.rows[0].qty=10;
  const p=g.PRODUCTS.find(p=>p.id==='noodles');p.price=Math.round(p.fair*0.8);
  g.setCustSpeed(6);g.spawnCustomer(['rice']);});
let bought=false;
for(let attempt=0;attempt<5&&!bought;attempt++){
  for(let i=0;i<40;i++){await page.waitForTimeout(1000);
    bought=await page.evaluate(()=>window.__game.G.customers.some(c=>c.basket.length>0||c.state==='queue'||c.state==='toQueue'));
    if(bought)break;}
  if(!bought)await page.evaluate(()=>{const g=window.__game;g.G.customers.length=0;g.spawnCustomer(['rice']);});
}
console.log('BOUGHT substitute',bought);
check('customer buys stocked goods (substitute)',bought);
// Late night: open at 22:30 must not be a silent zero forever
await page.evaluate(()=>{const g=window.__game;g.G.customers.length=0;g.setHour(22.5);g.G.spawnT=999;g.G.noCustT=149;g.ensureLifeState().pityUsed=0;g.ensureLifeState().pityDay=g.G.day;if(!g.G.open)document.querySelector('#btn-open').click();});
let late=0;
for(let i=0;i<30;i++){await page.waitForTimeout(1000);
  late=await page.evaluate(()=>window.__game.state().customers);
  if(late>0)break;}
console.log('LATE customers',late);
check('late-night open still gets a customer (no silent zero)',late>0,String(late));
// Balance: slow days exist, pity capped, substitute not guaranteed
const bal=await page.evaluate(()=>{const g=window.__game;let slow=0,busy=0,normal=0;
  for(let d=3;d<=202;d++){const m=g.marketMoodForDay(d);m==='slow'?slow++:m==='busy'?busy++:normal++;}
  const L=g.ensureLifeState();const keep=L.mood;
  L.mood='slow';const slowMul=g.moodMul(),slowPity=g.pityThreshold(),slowCap=g.pityCap();
  L.mood='normal';const normMul=g.moodMul();
  L.mood='busy';const busyMul=g.moodMul();L.mood=keep;
  const rice=g.PRODUCTS.find(p=>p.id==='rice'),noodles=g.PRODUCTS.find(p=>p.id==='noodles'),cola=g.PRODUCTS.find(p=>p.id==='cola');
  return{slow,busy,normal,slowMul,normMul,busyMul,slowPity,slowCap,
    subSame:g.substituteChance(rice,noodles),subDiff:g.substituteChance(rice,cola),
    day1:g.marketMoodForDay(1),tomorrow:g.tomorrowPreview()};});
console.log('BALANCE',JSON.stringify(bal));
check('slow and busy days both occur (~22% each)',bal.slow>=25&&bal.slow<=65&&bal.busy>=25&&bal.busy<=65,JSON.stringify(bal));
check('day1 normal for learning',bal.day1==='normal');
check('mood multipliers slow<normal<busy',bal.slowMul<bal.normMul&&bal.normMul<bal.busyMul);
check('slow pity longer + capped lower',bal.slowPity>=115&&bal.slowCap===2);
check('substitute likely same-cat, never guaranteed',bal.subSame>bal.subDiff&&bal.subSame<1&&bal.subDiff>0);
check('tomorrow preview for return hook',/Day \d+:/.test(bal.tomorrow),bal.tomorrow);
check('zero console errors',errors.length===0,errors.slice(0,3).join(' | '));
console.log(`RESULT ${pass} PASS / ${fail} FAIL`);
await browser.close();
