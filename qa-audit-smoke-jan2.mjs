import { chromium } from 'playwright-core'; import fs from 'fs';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const OUT='screenshots/jan2-smart-people'; fs.mkdirSync(OUT,{recursive:true});
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage(); const errors=[];
page.on('pageerror',e=>errors.push(String(e)));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
const ev=(f,a)=>page.evaluate(f,a);
const shot=async n=>{await page.screenshot({path:`${OUT}/${n}.png`});console.log('shot',n);};
await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
await ev(()=>localStorage.clear()); await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000}).catch(()=>console.log('models timeout'));
await ev(()=>document.getElementById('btn-play').click()); await page.waitForTimeout(2500);
await ev(()=>{const g=window.__game; g.finishTutorial(); g.G.money=400000; g.G.dayT=60;
 g.buyFurniture('checkout'); g.setPlacement(5.4,4.6,0); g.confirmPlacement();
 g.buyFurniture('shelf'); g.setPlacement(-3,0,0); g.confirmPlacement();
 g.stockProduct('shelf','rice',20); g.setStoreOpen(true);
 const c=g.staffState().candidates.find(c=>c.preferred==='security');
 g.hireCandidate(c.id,'security','full');
 g.G.staff.roster.forEach(r=>{r.absenceCheckedDay=g.G.day; delete r.absentDay;}); g.G.dayT=60;});
await page.waitForFunction(()=>window.__game.staffState().actors.length>=1,null,{timeout:120000}).catch(()=>console.log('staff timeout'));
await ev(()=>window.__game.reportDisturbance(-3,2,'slip'));
await page.waitForTimeout(5000);
console.log('INVEST',JSON.stringify(await ev(()=>window.__game.smartPeopleState().security)));
await shot('06-investigation-fixed-portrait');
// movement feel: hold W
await page.keyboard.down('KeyW'); await page.waitForTimeout(2500); await page.keyboard.up('KeyW');
console.log('FEEL',JSON.stringify(await ev(()=>window.__game.movementFeel())));
console.log('PLAYER',JSON.stringify(await ev(()=>window.__game.state().player)));
await shot('07-store-street-portrait');
// areas audit teleports
for(const [name,x,z,yaw] of [['08-home',-120,-76,0],['09-street',0,17,1.57],['10-maryland-mall',138,34,0],['11-danfo-stop',0,12,3.14]]){
  await ev(([x,z,yaw])=>{const g=window.__game; g.teleport?g.teleport(x,z,yaw):(g.G.player&&(g.G.player.x=x));},[x,z,yaw]).catch(()=>{});
  await ev(([x,z,yaw])=>{const p=window.__game.player||window.__game.G.player; if(p){p.pos? (p.pos.x=x,p.pos.z=z,p.yaw=yaw):(p.x=x,p.z=z);}},[x,z,yaw]).catch(()=>{});
  await page.waitForTimeout(1800); await shot(name);
  console.log(name,JSON.stringify(await ev(()=>window.__game.state().player)));
}
await page.setViewportSize({width:844,height:390}); await page.waitForTimeout(1500);
await shot('12-audit-landscape');
console.log('ERRORS',errors.length,errors.slice(0,3));
await browser.close();
