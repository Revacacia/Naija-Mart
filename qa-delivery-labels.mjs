// Delivery disappointments + product label facing QA (shelf + conveyor).
import { chromium } from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
let pass=0,fail=0;const check=(n,ok,x='')=>{console.log(`${ok?'PASS':'FAIL'} ${n} ${x}`);ok?pass++:fail++;if(!ok)process.exitCode=1;};
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
const page=await ctx.newPage();const errors=[];
page.on('pageerror',e=>errors.push(String(e.stack||e)));
const ev=(fn,arg)=>page.evaluate(fn,arg);
await page.goto('http://localhost:4174/?reset=1&lowend=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);g.G.money+=400000;
 g.buyFurniture('checkout');g.setPlacement(3.4,4.2,0);g.confirmPlacement();
 g.buyFurniture('shelf');g.setPlacement(-2.5,-1.2,0);g.confirmPlacement();
 g.buyLicence('bags');g.buyLicence('toys');
 g.stockProduct('shelf','noodles',10);g.stockProduct('shelf','milk',10);
 g.G.shopLock='unlocked';g.setStoreOpen(true);g.setHour(10);g.teleport(-2.5,2.6,0);g.player.pitch=-0.08;});
await page.waitForTimeout(1200);
await page.screenshot({path:'screenshots/labels-shelf-portrait.png'});
check('shelf stocked for label shot',await ev(()=>window.__game.G.furniture.some(f=>f.type==='shelf')));

// conveyor: customer with mixed basket incl licence product
await ev(()=>{const g=window.__game;g.stockProduct('shelf','backpack',4);
 const c=g.spawnCustomer(['noodles']);g.giveBasketItems(['noodles','milk','backpack']);
 c.pos.set(3.4,0,6.2);c.state='queue';c.path=[];g.setCustSpeed(6);g.startCheckout(c);});
await page.waitForFunction(()=>window.__game.G.checkout?.phase==='scan',null,{timeout:120000}).catch(()=>{});
let co=await ev(()=>{const g=window.__game;g.teleport(2.3,2.2,Math.PI-0.25);g.player.pitch=-0.32;
 return{phase:g.G.checkout?.phase,items:g.G.checkout?.conveyorMeshes.length,
  rots:g.G.checkout?.conveyorMeshes.map(m=>+m.rotation.y.toFixed(2))};});
await page.waitForTimeout(900);
await page.screenshot({path:'screenshots/labels-conveyor-portrait.png'});
check('conveyor items upright, label rotation = checkout rot',co.phase==='scan'&&co.items===3&&co.rots.every(r=>Math.abs(r)<0.01),JSON.stringify(co));
await ev(()=>{const g=window.__game;if(g.G.checkout)g.cancelCheckout?.(g.G.checkout.customer);});

// delivery issues: force each type, order, fast-forward, resolve differently
async function forcedOrder(type,product){
 await ev(([t,p])=>{const g=window.__game;g.forceDeliveryIssue(t);g.orderStock(p);g.fastForwardDelivery();},[type,product]);
 await page.waitForFunction(()=>window.__game.deliveryState().issues.some(i=>!i.resolved),null,{timeout:90000}).catch(()=>{});
 await page.waitForTimeout(2500);
 return ev(()=>window.__game.deliveryState());
}
let d=await forcedOrder('wrong','garri');
let issue=d.issues.find(i=>!i.resolved);
check('wrong item issue + excuse',issue?.type==='wrong'&&!!issue.wrongId&&/Driver/.test(issue.excuse),JSON.stringify(issue));
let m0=await ev(()=>window.__game.G.money);
await ev(id=>window.__game.resolveDeliveryIssue(id,'refund'),issue.id);
let m1=await ev(()=>window.__game.G.money);
check('wrong -> refund returns paid',m1-m0===issue.paid,`${m0}->${m1} paid=${issue.paid}`);

d=await forcedOrder('short','rice');
issue=d.issues.find(i=>!i.resolved);
check('short/damaged issue',issue?.type==='short'&&issue.missing>=1,JSON.stringify(issue));
await ev(id=>window.__game.resolveDeliveryIssue(id,'replacement'),issue.id);
let pend=await ev(()=>window.__game.G.pendingOrders.map(o=>({id:o.id,qty:o.qty,replacement:!!o.replacement})));
check('short -> free replacement of missing qty',pend.some(o=>o.id==='rice'&&o.qty===issue.missing),JSON.stringify(pend));

d=await forcedOrder('price','bread');
issue=d.issues.find(i=>!i.resolved);
check('price change issue',issue?.type==='price'&&issue.extra>0,JSON.stringify(issue));
m0=await ev(()=>window.__game.G.money);
await ev(id=>window.__game.resolveDeliveryIssue(id,'accept'),issue.id);
m1=await ev(()=>window.__game.G.money);
check('price -> pay extra releases box',m0-m1===issue.extra,`${m0}->${m1} extra=${issue.extra}`);
d=await ev(()=>window.__game.deliveryState());
check('delivery stats tracked',d.stats.wrong>=1&&d.stats.short>=1&&d.stats.price>=1&&d.stats.refunds>=1&&d.stats.replacements>=1,JSON.stringify(d.stats));
check('supplier market prices vary',await ev(()=>{const s=window.__game.supplierState();return s.some(x=>x.mul!==1)&&s.every(x=>x.today>0);}));
check('no page errors',errors.length===0,errors.slice(0,2).join(' | '));
console.log(`\nDELIVERY+LABELS QA: ${pass} pass, ${fail} fail`);
await browser.close();
