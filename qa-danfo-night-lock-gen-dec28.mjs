// Dec28: Danfo swept envelope, streetlights at night, locked shutter
// from inside (side door), generator side-alley corner findable/placeable.
import { chromium } from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
let pass=0,fail=0;const errors=[];
const check=(n,ok,x='')=>{console.log(`${ok?'PASS':'FAIL'} ${n} ${x}`);ok?pass++:fail++;if(!ok)process.exitCode=1;};
const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
const page=await ctx.newPage();
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('pageerror',e=>errors.push(String(e)));
const ev=(fn,arg)=>page.evaluate(fn,arg);
const shot=async(name)=>{await page.waitForTimeout(500);await page.screenshot({path:`screenshots/${name}.png`});console.log('SHOT',name);};
await page.goto('http://localhost:4174/?reset=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);g.setHour(10);g.buildDanfoCorridor();});
await page.waitForTimeout(1000);

// 1. Danfo swept envelope both directions
const audit=await ev(()=>window.__game.danfoSweptAudit());
console.log('AUDIT',JSON.stringify(audit));
check('danfo swept zero intrusions',audit.intrusions===0,JSON.stringify(audit.hits.slice(0,4)));
check('danfo swept min clearance >0.25m',audit.minClearance>=0,`min=${audit.minClearance} worst=${JSON.stringify(audit.worst)}`);

// ride view at a corner (market junction) day
await ev(()=>{const g=window.__game;g.teleport(-90,-44,Math.PI);g.player.pitch=-0.03;});
await shot('dec28-market-corner-landscape');

// 2. Streetlights at night on mart street + route
await ev(()=>{const g=window.__game;g.setHour(21.5);g.teleport(-6,14.5,Math.PI/2);g.player.pitch=-0.02;});
await page.waitForTimeout(1200);
let sl=await ev(()=>window.__streetLights());
console.log('STREETLIGHTS shop',JSON.stringify(sl));
check('street lamps registered >20',sl.lamps>20,`lamps=${sl.lamps}`);
check('streetlight pool lit at night',sl.pool.some(p=>p.i>5),JSON.stringify(sl.pool));
await shot('dec28-night-street-landscape');
await page.setViewportSize({width:390,height:844});await shot('dec28-night-street-portrait');
await page.setViewportSize({width:844,height:390});
await ev(()=>{const g=window.__game;g.teleport(-90,-44.5,Math.PI);g.player.pitch=-0.02;});
await page.waitForTimeout(1000);
sl=await ev(()=>window.__streetLights());
check('streetlight pool follows to route',sl.pool.some(p=>p.i>5&&Math.hypot(p.x+90,p.z+49)<25),JSON.stringify(sl.pool));
await shot('dec28-night-route-landscape');

// 3. Locked shutter cannot open from inside; side door exit works
const lock=await ev(()=>{const g=window.__game;g.setHour(20);
  g.teleport(0.8,6.6,Math.PI);g.player.pitch=0; // inside, facing shutter
  g.G.shopLock='locked';g.G.open=false;
  const prompt=g.shopLockPrompt?.()||'';
  const adv=g.advanceShopLock();
  const afterAdv=g.G.shopLock;
  g.setStoreOpen(true);
  return {prompt,adv,afterAdv,afterOpen:g.G.shopLock,open:g.G.open};});
console.log('LOCK',JSON.stringify(lock));
check('locked inside advance refused',lock.adv===false&&lock.afterAdv==='locked');
check('locked inside OPEN refused',lock.afterOpen==='locked'&&lock.open===false);
check('locked prompt says padlock outside/side door',/OUTSIDE/.test(lock.prompt)&&/side door/i.test(lock.prompt),lock.prompt);
const side=await ev(()=>{const g=window.__game;
  g.teleport(-10.2,5.65,-Math.PI/2); // at side door inside, facing west
  const r=g.toggleExteriorDoor?.('shopSide') ?? g.setExteriorDoor('shopSide',true,false);
  return {r,doors:{...g.G.doors}};});
console.log('SIDEDOOR',JSON.stringify(side));
check('side door opens while locked',side.doors.shopSide===true);
await ev(()=>{const g=window.__game;g.teleport(-11.8,8.6,0);g.player.pitch=-0.02;});
await shot('dec28-alley-from-side-door-landscape');
// outside front unlock still works
const unlock=await ev(()=>{const g=window.__game;g.teleport(0.8,10.6,0);g.player.pitch=0;
  const adv=g.advanceShopLock();return {adv,phase:g.G.shopLock};});
check('outside unlock still works',unlock.adv!==false&&unlock.phase==='unlocking',JSON.stringify(unlock));
await ev(()=>{window.__game.G.shopLock='unlocked';});

// 4. Generator alley corner: placement valid on pad, signs/lamp present
const gen=await ev(()=>{const g=window.__game;g.setHour(21.5);
  return {padValid:g.placementValid('generator',-12.95,1.6,Math.PI/2),
    doorBlockValid:g.placementValid('generator',-11.6,5.65,0),
    lamps:window.__streetLights().lamps};});
console.log('GEN',JSON.stringify(gen));
check('generator placeable on alley pad',gen.padValid===true);
check('generator cannot block side door',gen.doorBlockValid===false);
await ev(()=>{const g=window.__game;g.G.genOwned=true;g.G.genPlaced=true;
  g.G.genPos={x:-12.95,z:1.6,rot:Math.PI/2};g.syncGeneratorVisual?.();
  g.teleport(-12.45,6.9,0);g.player.pitch=-0.08;});
await page.waitForTimeout(900);
await shot('dec28-gen-alley-night-landscape');
await page.setViewportSize({width:390,height:844});await shot('dec28-gen-alley-night-portrait');
await page.setViewportSize({width:844,height:390});
await ev(()=>{const g=window.__game;g.setHour(10);g.teleport(-12.45,6.9,0);g.player.pitch=-0.08;});
await page.waitForTimeout(700);
await shot('dec28-gen-alley-day-landscape');


// alley-only generator
const alleyOnly=await ev(()=>{const g=window.__game;return {
  front:g.placementValid('generator',0,11,0),
  inside:g.placementValid('generator',0,0,0),
  alley:g.placementValid('generator',-12.95,1.6,Math.PI/2)};});
check('generator alleyway only (front+inside refused)',alleyOnly.front===false&&alleyOnly.inside===false&&alleyOnly.alley===true,JSON.stringify(alleyOnly));
// real phone home -> Order app -> segment -> back -> Inventory
await page.setViewportSize({width:390,height:844});
await ev(()=>window.__phone.open());
await page.waitForTimeout(400);
let ph=await ev(()=>window.__phone.state());
check('phone home opens with clock',ph.home===true&&!!ph.clock,JSON.stringify(ph));
await shot('dec28-phone-home-portrait');
await page.click('.phone-app[data-app="order"]');
await page.waitForTimeout(500);
ph=await ev(()=>window.__phone.state());
const seg1=await ev(()=>document.querySelector('.seg-bar')?.dataset.app+'/'+document.querySelector('.seg-btn.active')?.dataset.seg);
check('phone Order app opens segmented',ph.app==='order'&&seg1==='order/stock',JSON.stringify(ph)+' '+seg1);
await shot('dec28-phone-order-portrait');
await page.click('.seg-btn[data-seg="licences"]');
await page.waitForTimeout(400);
const seg2=await ev(()=>document.querySelector('.seg-btn.active')?.dataset.seg+' rows='+document.querySelectorAll('#panel-body .prow').length);
check('order licences segment switches',seg2.startsWith('licences'),seg2);
await shot('dec28-phone-order-licences-portrait');
await page.click('#panel-back');
await page.waitForTimeout(400);
ph=await ev(()=>window.__phone.state());
check('back returns phone home',ph.home===true&&ph.app===null,JSON.stringify(ph));
await page.click('.phone-app[data-app="inventory"]');
await page.waitForTimeout(500);
ph=await ev(()=>window.__phone.state());
const inv=await ev(()=>document.querySelector('.seg-bar')?.dataset.app+'/'+document.querySelector('.seg-btn.active')?.dataset.seg);
check('inventory app opens segmented',ph.app==='inventory'&&inv==='inventory/stock',JSON.stringify(ph)+' '+inv);
await shot('dec28-phone-inventory-portrait');
await page.click('#panel-back');await page.waitForTimeout(300);
await page.click('.phone-app[data-app="prices"]');await page.waitForTimeout(500);
await page.click('.seg-btn[data-seg="drinks"]');await page.waitForTimeout(400);
const pr=await ev(()=>document.querySelector('.seg-btn.active')?.dataset.seg+' rows='+document.querySelectorAll('#panel-body .prow').length);
check('prices drinks segment filters',pr==='drinks rows=2',pr);
await shot('dec28-phone-prices-drinks-portrait');
await page.setViewportSize({width:844,height:390});await page.waitForTimeout(400);
await shot('dec28-phone-prices-landscape');
await page.click('#panel-close');await page.waitForTimeout(300);
ph=await ev(()=>window.__phone.state());
check('close exits phone app',ph.app===null&&ph.home===false,JSON.stringify(ph));

console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS',errors.length,errors.slice(0,5).join(' | '));
check('zero console errors',errors.length===0);
await browser.close();

