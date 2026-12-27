// Phone bugs Dec 26: rain indoors, bus look, single road, kitchen meal.
import { chromium } from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
let pass=0,fail=0;
const check=(n,ok,x='')=>{console.log(`${ok?'PASS':'FAIL'} ${n} ${x}`);ok?pass++:fail++;if(!ok)process.exitCode=1;};
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
const page=await ctx.newPage();const errors=[];
page.on('pageerror',e=>errors.push(String(e.stack||e)));
const ev=(fn,arg)=>page.evaluate(fn,arg);
await page.goto('http://localhost:4174/?reset=1&lowend=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);
  g.G.money+=300000;g.setPowerProfile('stable',[]);g.setHour(10);
  g.G.shopLock='unlocked';g.setStoreOpen(false);g.buildDanfoCorridor();g.unlockAudio?.();});
await page.waitForTimeout(1000);
// ---- crowded store: customers disperse, pick, queue, no stuck cluster
await ev(()=>{const g=window.__game;g.G.money+=500000;
  if(!g.G.furniture.length){
    g.buyFurniture('checkout');g.setPlacement(5.4,4.6,0);g.confirmPlacement();
    g.buyFurniture('shelf');g.setPlacement(-4.5,-2.5,0);g.confirmPlacement();
    g.buyFurniture('shelf');g.setPlacement(1.5,-2.5,0);g.confirmPlacement();
    g.buyFurniture('fridge');g.setPlacement(-4,-6.9,0);g.confirmPlacement();
    g.buyFurniture('produce');g.setPlacement(4,-6.5,0);g.confirmPlacement();
    g.stockProduct('shelf','noodles',20);g.stockProduct('shelf','garri',20);
    g.stockProduct('shelf','rice',20);g.stockProduct('fridge','milk',20);
    g.stockProduct('produce','bread',20);g.stockProduct('fridge','apple',20);
  }
  g.teleport(8.5,6.5,0);g.setStoreOpen(true);g.sendHomeAll();});
await page.waitForTimeout(1500);
let crowd=await ev(()=>{const g=window.__game;
  // stock shelves broadly via direct stock helper if present
  const kinds=['noodles','garri','bread','milk','rice','apple'];
  let spawned=0;
  for(let i=0;i<8;i++){ if(g.spawnCustomer([kinds[i%kinds.length],kinds[(i+2)%kinds.length]])) spawned++; }
  g.setCustSpeed(2.2);
  return {spawned,customers:g.G.customers.length};});
console.log('CROWD SPAWN',JSON.stringify(crowd));
check('crowd spawned',crowd.spawned>=6,JSON.stringify(crowd));
let crowdStats={picked:0,queued:0,minPair:99,states:{}};
for(let t=0;t<24;t++){
  await page.waitForTimeout(2000);
  crowdStats=await ev(()=>{const g=window.__game;const cs=g.customerStates();
    const active=cs.filter(c=>!['gone','leaving'].includes(c.state));
    return {n:active.length,picked:active.filter(c=>c.basket.length>0).length,
      queued:active.filter(c=>['queue','toQueue'].includes(c.state)).length,
      states:Object.fromEntries([...new Set(active.map(c=>c.state))].map(st=>[st,active.filter(c=>c.state===st).length])),
      gaps:g.bodyGaps()};});
  console.log('CROWD',t,JSON.stringify(crowdStats));
  if(crowdStats.picked>=4&&crowdStats.queued>=3)break;
}
check('crowd picks goods independently',crowdStats.picked>=4,JSON.stringify(crowdStats));
check('crowd queues for checkout',crowdStats.queued>=3,JSON.stringify(crowdStats));
check('no stuck cluster (body gaps)',crowdStats.gaps.minPair>0.35,JSON.stringify(crowdStats.gaps));
await page.screenshot({path:'screenshots/crowded-store.png'});
// supplier panel plain + collapsible
await ev(()=>{const g=window.__game;g.setCustSpeed(1);});
await page.evaluate(()=>{document.querySelector('[data-tab="life"]')?.click();});
await page.waitForTimeout(600);
let panel=await ev(()=>({text:document.querySelector('#panel-body')?.innerText?.slice(0,900),
  heads:[...document.querySelectorAll('.life-head')].map(e=>e.textContent),
  close:document.querySelector('#panel-close')?.textContent}));
console.log('LIFE PANEL',JSON.stringify(panel));
check('life panel collapsible heads',panel.heads.length>=5,JSON.stringify(panel.heads));
check('supplier plain short text',/ASK 3% OFF/.test(panel.text)&&!/reliability|credit limit|price x/.test(panel.text),panel.text?.slice(0,300));
check('big close button',/CLOSE/.test(panel.close||''),panel.close);
await page.screenshot({path:'screenshots/life-panel-plain.png'});

check('no page errors',errors.length===0,errors.join(' | ').slice(0,500));
console.log(`RESULT ${pass} pass ${fail} fail`);
await browser.close();
