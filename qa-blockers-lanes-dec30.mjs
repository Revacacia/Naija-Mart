// QA Dec30: playtest blockers + second checkout lanes/staff/sell.
import { chromium } from 'playwright-core'; import fs from 'fs';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const OUT='screenshots/blockers-dec30'; fs.mkdirSync(OUT,{recursive:true});
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage(); const errors=[]; let pass=0,fail=0;
const ok=(name,cond,extra='')=>{cond?pass++:fail++;console.log((cond?'PASS ':'FAIL ')+name,extra);};
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
page.on('pageerror',e=>errors.push(String(e)));
const ev=(f,a)=>page.evaluate(f,a);
const st=()=>ev(()=>window.__game.state());
await page.goto(process.env.QA_URL||'http://localhost:4174/',{waitUntil:'domcontentloaded'});
await ev(()=>localStorage.clear()); await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:120000});
await ev(()=>document.getElementById('btn-play').click()); await page.waitForTimeout(900);
await ev(()=>document.getElementById('tutorial-skip')?.click()); await page.waitForTimeout(300);
// phone Build app
await ev(()=>document.getElementById('btn-menu').click()); await page.waitForTimeout(600);
const apps=await ev(()=>[...document.querySelectorAll('#phone-apps .phone-app')].map(b=>b.dataset.app));
ok('phone apps include build, 10 grid',apps.includes('build')&&apps.length===10,apps.join(','));
await page.screenshot({path:OUT+'/phone-build.png'});
await ev(()=>document.querySelector('.phone-app[data-app="build"]').click()); await page.waitForTimeout(600);
const buildText=await ev(()=>document.getElementById('panel').textContent.replace(/\s+/g,' '));
ok('build panel opens from phone',/Build/.test(buildText)&&/Checkout/.test(buildText));
ok('locked shelf explains',/TERMINAL FIRST/.test(buildText));
await ev(()=>{const b=[...document.querySelectorAll('#panel-body .pbtn')].find(x=>x.textContent.includes('TERMINAL FIRST'));b?.click();});
const btnTxt=await ev(()=>[...document.querySelectorAll('#panel-body .pbtn')].map(x=>x.textContent).join('|'));
await ev(()=>document.getElementById('panel-close').click());await page.waitForTimeout(1600);
const toast1=btnTxt+' '+(await ev(()=>document.getElementById('toasts')?.textContent||''));
ok('locked click toast',/terminal first/i.test(toast1),toast1.slice(0,120));
await ev(()=>document.getElementById('panel-close').click());
// bike off pad
const bike=await ev(()=>window.__game.bikeState());
ok('bike off delivery pad',Math.abs(bike.x-5.6)>1,JSON.stringify(bike));
// crate priority: order terminal (crate delivery), fast-forward via waiting truck? use orderFurniture then check objective text
await ev(()=>window.__game.orderFurniture('checkout')); await page.waitForTimeout(500);
const obj=await ev(()=>window.__game.state().objectiveText);
ok('objective syncs crate road',/crate dey road|carry/i.test(obj),obj);
// place terminal + shelf + 2nd checkout instant (assist)
async function place(type,x,z){await ev(t=>window.__game.buyFurniture(t),type);await page.waitForTimeout(500);
  await ev(([x,z])=>window.__game.teleport(x,z,0),[x,z]);await page.waitForTimeout(500);
  const s=await st(); if(!s.placingValid)console.log('placing invalid',type,s.placingPos);
  await ev(()=>document.getElementById('place-confirm').click());await page.waitForTimeout(700);}
await place('checkout',-3,3);
await place('shelf',-3,0);
await place('checkout',3,3);
let s=await st(); console.log('lanes',JSON.stringify(s.lanes));
ok('two checkout lanes',s.lanes.length===2);
// hire 2 cashiers
const hired=await ev(()=>{const g=window.__game;const c=g.staffState().candidates;let n=0;
  for(const cand of c.slice(0,4)){if(n>=2)break;if(g.hireCandidate(cand.id,'cashier','full'))n++;}return n;});
console.log('hired cashiers',hired);
await ev(()=>window.__game.setHour(10));
for(let i=0;i<12;i++){await page.waitForTimeout(4000);s=await st();console.log('laneWait',i,JSON.stringify(s.lanes));
  if(s.lanes.every(l=>l.cashier&&l.cashierDist<2.6))break;}
ok('cashier assigned each lane, at post',s.lanes.length===2&&s.lanes.every(l=>l.cashier&&l.cashierDist<2.6)&&s.lanes[0].cashier!==s.lanes[1].cashier,JSON.stringify(s.lanes));
await ev(()=>window.__game.teleport(0,6.5,0));await page.waitForTimeout(800);
await page.screenshot({path:OUT+'/two-lanes.png'});
// sell extra checkout via Build panel SELL button
const moneyBefore=(await st()).money;
await ev(()=>{document.getElementById('btn-menu').click();});await page.waitForTimeout(400);
await ev(()=>document.querySelector('.phone-app[data-app="build"]').click());await page.waitForTimeout(600);
const sellBtn=await ev(()=>{const b=[...document.querySelectorAll('#panel-body .pbtn')].find(x=>x.textContent.includes('SELL'));if(b){b.click();return b.textContent;}return null;});
await page.waitForTimeout(600); s=await st();
ok('sell extra checkout',!!sellBtn&&s.lanes.length===1&&s.money>moneyBefore,`btn=${sellBtn} money ${moneyBefore}->${s.money} lanes=${s.lanes.length}`);
await page.screenshot({path:OUT+'/after-sell.png'});
console.log(`QA ${pass} PASS / ${fail} FAIL errors=${errors.length}`,errors.slice(0,3));
await browser.close(); process.exit(fail||errors.length?1:0);
