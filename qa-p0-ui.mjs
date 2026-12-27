// P0 UI pass Dec 26: HUD hierarchy, title, closing, rival, prompts, queue.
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
await page.waitForTimeout(600);
let title=await ev(()=>{const r=document.querySelector('#btn-play').getBoundingClientRect();
 const cards=[...document.querySelectorAll('#howto > div')].length;
 const more=document.querySelector('#howto-more'); const tag=document.querySelector('#title-tag').innerText;
 return {cards,moreOpen:more.open,tagLen:tag.length,btn:{x:r.x,y:r.y,w:r.width,h:r.height},
  inView:r.top>=0&&r.bottom<=innerHeight};});
console.log('TITLE',JSON.stringify(title));
check('title 3 cards + collapsed howto',title.cards===3&&!title.moreOpen&&title.tagLen<180,JSON.stringify(title));
check('ENTER STORE in view portrait',title.inView,JSON.stringify(title.btn));
await page.screenshot({path:'screenshots/p0-title-portrait.png'});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);
 g.G.money+=500000;g.setPowerProfile('stable',[]);g.setHour(10);g.G.shopLock='unlocked';g.setStoreOpen(false);});
await page.waitForTimeout(900);
let hud=await ev(()=>{const vis=id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();
 return {display:getComputedStyle(e).display,x:r.x,y:r.y,w:r.width,h:r.height,text:e.innerText};};
 return {build:vis('btn-build'),order:vis('btn-order'),open:vis('btn-open'),menu:vis('btn-menu'),
  day:vis('day-chip'),cash:vis('money-chip'),objective:vis('objective'),
  objectiveText:document.querySelector('#objective-text').innerText,
  toasts:document.querySelectorAll('#toasts .toast').length};});
console.log('HUD',JSON.stringify(hud));
check('portrait top-right = menu + one primary (pass2)',hud.menu.display!=='none'&&hud.open.display!=='none'&&hud.build.display==='none'&&hud.order.display==='none',JSON.stringify(hud));
check('day+cash cluster left, clock not clipped',hud.day.x<90&&hud.cash.x>=-5&&hud.cash.x<60&&hud.day.w>70,JSON.stringify({day:hud.day,cash:hud.cash}));
check('objective one/two-line visible',hud.objective.display!=='none'&&hud.objective.h<70,hud.objectiveText);
check('one toast max',hud.toasts<=1,String(hud.toasts));
await page.screenshot({path:'screenshots/p0-hud-portrait.png'});
// setup shop + customers queue speed
await ev(()=>{const g=window.__game;
 g.buyFurniture('checkout');g.setPlacement(5.4,4.6,0);g.confirmPlacement();
 g.buyFurniture('shelf');g.setPlacement(-4.5,-2.5,0);g.confirmPlacement();
 g.buyFurniture('shelf');g.setPlacement(1.5,-2.5,0);g.confirmPlacement();
 g.stockProduct('shelf','noodles',20);g.stockProduct('shelf','garri',20);
 g.teleport(3.2,6.2,0.8);g.setStoreOpen(true);g.sendHomeAll();
 for(let i=0;i<5;i++)g.spawnCustomer([i%2?'garri':'noodles']);
 g.setCustSpeed(3);}); // headless dt cap compresses game time
let q={picked:0,queued:0,states:{}};
for(let t=0;t<18;t++){await page.waitForTimeout(1500);
 q=await ev(()=>{const cs=window.__game.customerStates().filter(c=>!['gone','leaving'].includes(c.state));
  return {picked:cs.filter(c=>c.basket.length).length,queued:cs.filter(c=>['queue','toQueue'].includes(c.state)).length,
   states:Object.fromEntries([...new Set(cs.map(c=>c.state))].map(s=>[s,cs.filter(c=>c.state===s).length]))};});
 console.log('QUEUE',t,JSON.stringify(q)); if(q.queued>=2)break;}
check('customers pick + queue at normal speed',q.picked>=2&&q.queued>=2,JSON.stringify(q));
await page.screenshot({path:'screenshots/p0-customers-queue.png'});
// checkout prompt
let coPrompt=await ev(()=>{const g=window.__game;const s=g.servePos();g.teleport(s.x,s.z,Math.atan2(5.4-s.x,4.6-s.z));
 return g.interactTargetInfo();});
await page.waitForTimeout(400);
coPrompt=await ev(()=>window.__game.interactTargetInfo());
console.log('CHECKOUT PROMPT',JSON.stringify(coPrompt));
check('checkout prompt scan/serve/ready not hold shelf',!/hold shelf/i.test(coPrompt.prompt)&&/checkout|serve|scan|collect|queue/i.test(coPrompt.prompt),coPrompt.prompt);
// closing guide collapsed + hidden in panel/rival context
await ev(()=>{const g=window.__game;g.setStoreOpen(false);g.startClosingGuide(true);});
await page.waitForTimeout(600);
let guide=await ev(()=>({visible:!document.querySelector('#closing-guide').classList.contains('hidden'),
 steps:getComputedStyle(document.querySelector('#closing-guide-steps')).display,
 h:document.querySelector('#closing-guide').getBoundingClientRect().height,
 now:document.querySelector('#closing-guide-now').innerText}));
console.log('GUIDE',JSON.stringify(guide));
check('closing guide collapsed one-step',guide.visible&&guide.steps==='none'&&guide.h<130,JSON.stringify(guide));
await page.screenshot({path:'screenshots/p0-closing-collapsed.png'});
await ev(()=>window.__game.openPanel('build'));
await page.waitForTimeout(700);
guide=await ev(()=>({visible:!document.querySelector('#closing-guide').classList.contains('hidden'),
 panel:!document.querySelector('#panel').classList.contains('hidden')}));
check('closing guide hidden while panel open',guide.panel&&!guide.visible,JSON.stringify(guide));
await ev(()=>document.querySelector('#panel-close').click());
// competitor title/tabs via rival teleport hook if available
let rival=await ev(()=>{const g=window.__game;const r=g.rivalShops?.()[0];
 if(r){g.teleport(r.x,r.z,0);} return r||null;});
await page.waitForTimeout(800);
let rivalPrompt=await ev(()=>window.__game.interactTargetInfo());
await ev(()=>window.__game.interact?.());
await page.waitForTimeout(700);
let rivalPanel=await ev(()=>({title:document.querySelector('#panel-title').innerText,
 tabs:[...document.querySelectorAll('#panel-tabs button')].filter(b=>getComputedStyle(b).display!=='none').map(b=>b.dataset.tab),
 body:document.querySelector('#panel-body').innerText.slice(0,200)}));
console.log('RIVAL',JSON.stringify({rival,rivalPrompt,rivalPanel}));
check('competitor title uses rival shop',/FRESHMART/.test(rivalPanel.title),rivalPanel.title);
check('competitor tabs only prices',JSON.stringify(rivalPanel.tabs)==='["prices"]',JSON.stringify(rivalPanel.tabs));
await page.screenshot({path:'screenshots/p0-competitor-panel.png'});
await ev(()=>document.querySelector('#panel-close').click());
// kitchen prompt
let kitchen=await ev(()=>{const g=window.__game;g.placeHomeSpawn?.();g.ensureHomeDetail?.();
 const h=g.homeSpawn();g.teleport(h.x+4.55,h.z+4.6,Math.PI);g.player.pitch=-0.25;return g.interactTargetInfo();});
await page.waitForTimeout(500);
kitchen=await ev(()=>window.__game.interactTargetInfo());
console.log('KITCHEN',JSON.stringify(kitchen));
check('kitchen prompt cook/food',/cook|food|chop/i.test(kitchen.prompt),kitchen.prompt);
await page.screenshot({path:'screenshots/p0-kitchen-prompt.png'});
// wardrobe: prompt only facing it, visible in hall; dining table present
let ward=await ev(()=>{const g=window.__game;const h=g.homeSpawn();
 g.teleport(h.x-1.6,h.z+2.25,-Math.PI/2);g.player.pitch=-0.1;return g.interactTargetInfo();});
await page.waitForTimeout(500);
ward=await ev(()=>window.__game.interactTargetInfo());
console.log('WARDROBE FACING',JSON.stringify(ward));
check('wardrobe prompt when facing wardrobe',/wardrobe/i.test(ward.prompt),ward.prompt);
await page.screenshot({path:'screenshots/p0-wardrobe.png'});
let wardAway=await ev(()=>{const g=window.__game;g.player.yaw=Math.PI/2;return g.interactTargetInfo();});
await page.waitForTimeout(400);
wardAway=await ev(()=>window.__game.interactTargetInfo());
check('no wardrobe prompt facing away/wall',!/wardrobe/i.test(wardAway.prompt),wardAway.prompt);
let dining=await ev(()=>{const g=window.__game;const h=g.homeSpawn();
 g.teleport(h.x+3.05,h.z+0.4,Math.PI);g.player.pitch=-0.35;return g.interactTargetInfo();});
await page.waitForTimeout(500);
await page.screenshot({path:'screenshots/p0-dining.png'});
console.log('DINING',JSON.stringify(dining));
// bus passengers spaced, conductor seated seat, player row clear
let bus=await ev(()=>{const g=window.__game;g.buildDanfoCorridor();g.buildDanfo();g.ensureDanfoPeople?.();
 const d=window.__danfoRef;return {passengers:d.passengers.map(c=>c.seat),conductor:d.conductor?.seat,driver:d.driver?.seat,people:d.people.length};});
console.log('BUS',JSON.stringify(bus));
check('bus 4 spaced passengers, player row clear',bus.passengers.length===4&&bus.passengers.every(s=>Math.abs(s.x+0.55)>0.5),JSON.stringify(bus));
// landscape HUD
await page.setViewportSize({width:844,height:390});
await ev(()=>{const g=window.__game;g.teleport(0,3.5,0);}); // inside shop: pass2 context-gates BUILD/ORDER to shop
await page.waitForTimeout(700);
hud=await ev(()=>{const vis=id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();
 return {display:getComputedStyle(e).display,x:r.x,y:r.y,w:r.width};};
 return {build:vis('btn-build'),order:vis('btn-order'),open:vis('btn-open'),objective:vis('objective')};});
check('landscape BUILD ORDER OPEN visible',[hud.build,hud.order,hud.open].every(v=>v.display!=='none'&&v.w>0),JSON.stringify(hud));
await page.screenshot({path:'screenshots/p0-hud-landscape.png'});
check('no page errors',errors.length===0,errors.join(' | ').slice(0,600));
console.log(`RESULT ${pass} pass ${fail} fail`);
await browser.close();
