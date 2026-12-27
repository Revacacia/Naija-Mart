import { chromium } from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const page=await (await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2})).newPage();
await page.goto('http://localhost:4174/?reset=1&lowend=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await page.evaluate(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);g.G.money+=300000;
g.buyFurniture('checkout');g.setPlacement(4.8,4.2,0);g.confirmPlacement();
g.buyFurniture('shelf');g.setPlacement(-3.4,-1.2,0);g.confirmPlacement();
g.G.furniture.find(f=>f.type==='shelf').rows[0]={product:'garri',qty:12};
g.setPowerProfile('stable',[]);g.setHour(9);g.setStoreOpen(true);
for(const role of ['cashier','stocker','cleaner','security']){
 const cand=g.G.staff.candidates.find(c=>c.preferred===role);g.hireCandidate(cand.id,role,'full');}});
await page.waitForFunction(()=>window.__game.staffState().actors.length>=4,null,{timeout:60000});
await page.waitForTimeout(5000);
await page.evaluate(()=>{const g=window.__game;const spots={cashier:-2.55,stocker:-0.85,cleaner:0.85,security:2.55};
for(const a of g.staffActors()){a.pos.set(spots[a.rec.role],0,1.6);a.path=[];a.obj.rotation.y=0;a.state='break';a.timer=999;
a.working=a.rec.role==='security'?'watch':null;}
g.teleport(0,4.9,0);g.player.pitch=-0.03;});
await page.waitForTimeout(1000);
await page.screenshot({path:'screenshots/staff-lineup.png'});
console.log('SHOT staff-lineup');
await browser.close();
