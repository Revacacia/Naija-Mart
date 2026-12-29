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
check('opening pulls first customer in seconds (spawnT<=2.5)',spawnAtOpen<=2.5,String(spawnAtOpen));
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
for(let i=0;i<60;i++){await page.waitForTimeout(1000);
  bought=await page.evaluate(()=>window.__game.G.customers.some(c=>c.basket.length>0||c.state==='queue'||c.state==='toQueue'));
  if(bought)break;}
console.log('BOUGHT substitute',bought);
check('customer buys stocked goods (substitute)',bought);
// Late night: open at 22:30 must not be a silent zero forever
await page.evaluate(()=>{const g=window.__game;g.G.customers.length=0;g.setHour(22.5);g.G.spawnT=999;g.G.noCustT=74;if(!g.G.open)document.querySelector('#btn-open').click();});
let late=0;
for(let i=0;i<30;i++){await page.waitForTimeout(1000);
  late=await page.evaluate(()=>window.__game.state().customers);
  if(late>0)break;}
console.log('LATE customers',late);
check('late-night open still gets a customer (no silent zero)',late>0,String(late));
check('zero console errors',errors.length===0,errors.slice(0,3).join(' | '));
console.log(`RESULT ${pass} PASS / ${fail} FAIL`);
await browser.close();
