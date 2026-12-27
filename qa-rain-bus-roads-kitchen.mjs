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
let info=await ev(()=>window.__game.danfoRouteInfo());
console.log('ROUTE',JSON.stringify(info));
check('neighbourhood grid built',info.neighbourhoodStreets>=16&&info.neighbourhoodJunctions>=16,JSON.stringify(info));
check('danfo route unchanged 8 stops',info.length>195&&info.stops.length===8);

// ---- rain: house / shop / street
await ev(()=>{const g=window.__game;g.ensureLifeState().weather='rain';g.placeHomeSpawn();});
await page.waitForTimeout(900);
let rain=await ev(()=>window.__game.rainState());
console.log('RAIN HOUSE',JSON.stringify(rain));
check('rain: no drops inside house, rain still outside',rain.playerUnderRoof&&rain.indoorPts===0&&rain.visiblePts>20,JSON.stringify(rain));
await page.screenshot({path:'screenshots/rain-inside-house.png'});
await ev(()=>window.__game.teleport(0,4,0));
await page.waitForTimeout(700);
rain=await ev(()=>window.__game.rainState());
console.log('RAIN SHOP',JSON.stringify(rain));
check('rain: no drops inside shop',rain.playerUnderRoof&&rain.indoorPts===0,JSON.stringify(rain));
await ev(()=>window.__game.teleport(14,27,Math.PI));
await page.waitForTimeout(700);
rain=await ev(()=>window.__game.rainState());
console.log('RAIN STREET',JSON.stringify(rain));
check('rain: falls on street, not under roof',!rain.playerUnderRoof&&rain.visiblePts>100,JSON.stringify(rain));

// ---- stroll mart neighbourhood grid on foot
async function walkTo(x,z,timeout=45000){
  const t0=Date.now();await page.keyboard.down('KeyW');
  try{while(Date.now()-t0<timeout){
    const p=await ev(([tx,tz])=>{const g=window.__game;
      g.player.yaw=Math.atan2(tx-g.player.pos.x,-(tz-g.player.pos.z));
      return{x:g.player.pos.x,z:g.player.pos.z};},[x,z]);
    if(Math.hypot(p.x-x,p.z-z)<1.6)return p;
    await page.waitForTimeout(150);
  }}finally{await page.keyboard.up('KeyW');}
  return ev(()=>({x:window.__game.player.pos.x,z:window.__game.player.pos.z,timeout:true}));
}
await ev(()=>window.__game.teleport(5,13,Math.PI/2));
await page.waitForTimeout(400);
for(const [x,z,label] of [[14,20,'Adeola junction'],[14,38,'Adeola/Adeola St'],[38,38,'Palm junction'],[38,51,'Palm Close'],[26,46,'Unity pitch'],[54,38,'Unity Rd'],[54,20,'Unity north']]){
  const r=await walkTo(x,z);
  console.log('WALK',label,JSON.stringify(r));
  check(`stroll to ${label}`,!r.timeout&&Math.hypot(r.x-x,r.z-z)<2.2,JSON.stringify(r));
}
await page.screenshot({path:'screenshots/mart-neighbourhood-stroll.png'});
// house grid stroll
await ev(()=>window.__game.teleport(-116.2,-67.85,0));
await page.waitForTimeout(400);
for(const [x,z,label] of [[-128,-70.55,'Middle St'],[-128,-94,'South Avenue'],[-98,-94,'Church south']]){
  const r=await walkTo(x,z,35000);
  console.log('WALK HOME',label,JSON.stringify(r));
  check(`stroll home ${label}`,!r.timeout&&Math.hypot(r.x-x,r.z-z)<2.4,JSON.stringify(r));
}

await ev(()=>window.__game.teleport(-98,-58,0));
await page.waitForTimeout(300);
{ const r=await walkTo(-113,-44,35000);
  console.log('WALK HOME Church Close',JSON.stringify(r));
  check('stroll home Church Close',!r.timeout&&Math.hypot(r.x+113,r.z+44)<2.4,JSON.stringify(r)); }

// ---- kitchen single meal
await ev(()=>{const g=window.__game;g.ensureLifeState().weather='clear';g.placeHomeSpawn();
  g.G.home.hunger=40;g.G.home.mealReady=false;const m0=g.G.home.meals||0;window.__meals0=m0;
  g.teleport(-117.3,-77.4,0);});
await page.waitForTimeout(500);
await ev(()=>{const g=window.__game;for(let i=0;i<5;i++)g.interactHome('homeKitchen');});
await page.waitForTimeout(600);
let meal=await ev(()=>window.__game.mealState());
console.log('MEAL COOKING',JSON.stringify(meal));
check('cooking: pot only, one place',meal.phase==='cooking'&&meal.visibleFoodPlaces===1&&meal.potFood,JSON.stringify(meal));
await page.waitForFunction(()=>window.__game.mealState().phase==='ready',null,{timeout:30000});
meal=await ev(()=>window.__game.mealState());
console.log('MEAL READY',JSON.stringify(meal));
check('ready: cabinet plate only, hunger not yet',meal.cabinetPlate&&meal.visibleFoodPlaces===1&&meal.hunger<50,JSON.stringify(meal));
await page.screenshot({path:'screenshots/kitchen-meal-ready.png'});
let prompt=await ev(()=>{const g=window.__game;g.teleport(-117.3,-77.4,0);return g.prompt();});
console.log('KITCHEN PROMPT',prompt);
await ev(()=>{const g=window.__game;for(let i=0;i<5;i++)g.interactHome('homeKitchen');});
await page.waitForTimeout(600);
meal=await ev(()=>window.__game.mealState());
console.log('MEAL EATING',JSON.stringify(meal));
check('pickup/eat: held plate only, no duplicate',meal.phase==='eating'&&meal.heldPlate&&meal.visibleFoodPlaces===1,JSON.stringify(meal));
await page.waitForFunction(()=>window.__game.mealState().phase==='none',null,{timeout:30000});
meal=await ev(()=>({...window.__game.mealState(),mealsDelta:(window.__game.G.home.meals||0)-window.__meals0}));
console.log('MEAL DONE',JSON.stringify(meal));
check('eaten: nowhere, hunger up, one meal counted',meal.visibleFoodPlaces===0&&meal.hunger>=80&&meal.mealsDelta===1,JSON.stringify(meal));

// ---- bus free look (left-half drag must look, not joystick)
await ev(()=>{const g=window.__game;g.teleport(-8.7,11.15,0);g.G.money+=5000;});
await page.waitForTimeout(400);
check('call Danfo shop->home',await ev(()=>window.__game.rideBus(true)));
await page.waitForFunction(()=>window.__game.danfoState().riding,null,{timeout:90000});
const yaw0=await ev(()=>window.__game.player.yaw);
await ev(()=>{const g=window.__game;g.simulateControl('down',7,60,600,'touch');
  g.simulateControl('move',7,160,560,'touch');g.simulateControl('move',7,280,500,'touch');});
await page.waitForTimeout(300);
let look=await ev(()=>({yaw:window.__game.player.yaw,pitch:window.__game.player.pitch,
  joy:window.__game.controlsState().joyActive,riding:window.__game.danfoState().riding}));
console.log('BUS LOOK',JSON.stringify(look),'yaw0',yaw0);
check('bus: left-half drag looks around, no joystick steal',look.riding&&Math.abs(look.yaw-yaw0)>0.5&&!look.joy,JSON.stringify(look));
await ev(()=>window.__game.simulateControl('up',7,280,500,'touch'));
await page.screenshot({path:'screenshots/bus-look-around.png'});
await ev(()=>window.__game.danfoRequestAlight());
for(let i=0;i<50;i++){const st=await ev(()=>window.__game.stepBus(2));if(!st.riding&&st.phase!=='alighting')break;}
let dn=await ev(()=>({danfo:window.__game.danfoState(),player:window.__game.state().player}));
console.log('BUS ALIGHT',JSON.stringify(dn));
check('bus ride still completes/alights',!dn.danfo.riding,JSON.stringify(dn.danfo));

// ---- rival shops: enter, loiter tease, buy stops it, shift work
await ev(()=>{const g=window.__game;g.teleport(6,28,Math.PI/2);g.G.money+=20000;g.G.home.hunger=40;});
await page.waitForTimeout(1200);
let rival=await ev(()=>window.__game.rivalState());
console.log('RIVALS',JSON.stringify(rival.map(r=>({id:r.id,inside:r.inside,owner:r.ownerSpawned}))));
check('4 rival shops, inside FreshMart, owner spawned',rival.length===4&&rival[0].inside&&rival[0].ownerSpawned,JSON.stringify(rival[0]));
check('rival prices present',Object.keys(rival[0].prices).length>=6);
await page.screenshot({path:'screenshots/rival-freshmart.png'});
// loiter: advance real loiter logic in chunks
await ev(()=>{const g=window.__game;for(let i=0;i<14;i++)g.updateRivalShops(1);});
rival=await ev(()=>window.__game.rivalState());
console.log('RIVAL LOITER',JSON.stringify(rival[0]));
check('loiter stage 1 teasing after ~12s',rival[0].stage>=1,JSON.stringify(rival[0]));
const money0=await ev(()=>window.__game.G.money);
await ev(()=>{const g=window.__game;g.interact();}); // open panel
await page.waitForTimeout(500);
await page.screenshot({path:'screenshots/rival-panel.png'});
check('buy at rival stops teasing',await ev(()=>window.__game.buyRivalItem('bread')));
rival=await ev(()=>({r:window.__game.rivalState()[0],money:window.__game.G.money,hunger:window.__game.G.home.hunger}));
console.log('RIVAL BUY',JSON.stringify(rival));
check('buy: paid, hunger up, stage reset',rival.money<money0&&rival.hunger>40&&rival.r.stage===0&&rival.r.bought,JSON.stringify(rival));
await ev(()=>{const g=window.__game;for(let i=0;i<20;i++)g.updateRivalShops(1);});
rival=await ev(()=>window.__game.rivalState());
check('no teasing after buying',rival[0].stage===0,JSON.stringify(rival[0]));
// shift
check('take rival shift',await ev(()=>window.__game.startRivalShift('freshmart')));
let shift=await ev(()=>window.__game.rivalShiftState());
console.log('SHIFT START',JSON.stringify(shift));
check('shift has task+pay',!!shift&&shift.total===4&&!!shift.taskPos,JSON.stringify(shift));
// slow banter
await ev(()=>{const g=window.__game;for(let i=0;i<20;i++)g.updateRivalShift(1);});
shift=await ev(()=>window.__game.rivalShiftState());
console.log('SHIFT SLOW',JSON.stringify(shift));
check('slow work boss banter stage>=1',shift.slowStage>=1&&shift.mistakes>=1,JSON.stringify(shift));
const money1=await ev(()=>window.__game.G.money);
for(let i=0;i<4;i++){
  shift=await ev(()=>window.__game.rivalShiftState());
  if(!shift)break;
  await ev(([x,z])=>window.__game.teleport(x,z,0),[shift.taskPos.x,shift.taskPos.z]);
  await page.waitForTimeout(250);
  const pr=await ev(()=>window.__game.prompt());
  console.log('TASK PROMPT',pr);
  await ev(()=>window.__game.interact());
  await page.waitForTimeout(250);
}
shift=await ev(()=>({shift:window.__game.rivalShiftState(),money:window.__game.G.money}));
console.log('SHIFT DONE',JSON.stringify(shift),'moneyDelta',shift.money-money1);
check('shift complete, paid with bonus',!shift.shift&&shift.money-money1>=2000,JSON.stringify(shift));
// leave mid-shift dock
await ev(()=>window.__game.startRivalShift('freshmart'));
shift=await ev(()=>window.__game.rivalShiftState());
await ev(([x,z])=>window.__game.teleport(x,z,0),[shift.taskPos.x,shift.taskPos.z]);
await page.waitForTimeout(200);
await ev(()=>window.__game.interact());
await page.waitForTimeout(200);
await ev(()=>window.__game.teleport(14,28,0));
await page.waitForTimeout(600);
shift=await ev(()=>window.__game.rivalShiftState());
check('leaving mid-shift ends shift (dock)',!shift,JSON.stringify(shift));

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
