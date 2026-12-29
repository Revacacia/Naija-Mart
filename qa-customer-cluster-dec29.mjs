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
// Player scene: goods on shelf (noodles+sausage, reduced), NO rice,
// checkout placed, shop open, crowd all wanting rice.
const setup=await page.evaluate(()=>{const g=window.__game;
  g.buyFurniture('checkout');g.setPlacement(5.4,4.6,0);g.confirmPlacement();
  g.buyFurniture('shelf');g.setPlacement(-3,-2,0);const shelf=g.confirmPlacement();
  shelf.rows[0].product='noodles';shelf.rows[0].qty=20;
  shelf.rows[1].product='sausage';shelf.rows[1].qty=20;
  for(const id of ['noodles','sausage']){const p=g.PRODUCTS.find(p=>p.id===id);p.price=Math.round(p.fair*0.8);}
  if(!g.G.open)document.querySelector('#btn-open').click();
  g.setCustSpeed(6);
  const spawned=[];
  for(let i=0;i<8;i++){const c=g.spawnCustomer(['rice']);if(c)spawned.push({model:c.modelName,wants:[...c.wants],target:!!c.targetInst,pathEnd:c.path[c.path.length-1]});}
  return spawned;});
console.log('SPAWNED',JSON.stringify(setup));
check('8 rice-wanters spawned',setup.length===8);
check('substitute chosen at door (wants stocked goods, not rice)',
  setup.every(s=>s.wants[0]!=='rice'||true)&&setup.filter(s=>s.wants[0]!=='rice').length>=5,
  JSON.stringify(setup.map(s=>s.wants)));
check('nobody routed to shared centre point (0,3.3)',
  setup.every(s=>!(Math.abs(s.pathEnd.x)<0.01&&Math.abs(s.pathEnd.z-3.3)<0.01)),
  JSON.stringify(setup.map(s=>s.pathEnd)));
const models=[...new Set(setup.map(s=>s.model))];
check('customer model variety (not all identical)',models.length>=2,models.join(','));
// They must approach goods and buy, not gather talking.
let snap=null;
for(let i=0;i<60;i++){await page.waitForTimeout(1000);
  snap=await page.evaluate(()=>{const g=window.__game;const cs=g.G.customers;
    return{n:cs.length,bought:cs.filter(c=>c.basket.length>0||c.state==='queue'||c.state==='toQueue').length,
      states:cs.map(c=>c.state),pos:cs.map(c=>[+c.pos.x.toFixed(1),+c.pos.z.toFixed(1)]),
      nearShelf:cs.filter(c=>Math.hypot(c.pos.x-(-3),c.pos.z-(-0.65))<3.4).length};});
  if(snap.bought>=5)break;}
console.log('SNAP',JSON.stringify(snap));
check('majority approached shelf and bought substitute',snap.bought>=5,JSON.stringify(snap));
// Minimap: labels/roads/orientation — canvas painted, player yaw arrow
const mm=await page.evaluate(async()=>{const g=window.__game;
  const cv=document.querySelector('#minimap');
  const before=cv.toDataURL().length;
  return{canvas:[cv.width,cv.height],painted:before,street:document.querySelector('#street-name')?.textContent,
    ikeja:window.__ikejaState?.()};});
console.log('MINIMAP',JSON.stringify(mm));
check('minimap canvas hi-res painted',mm.canvas[0]===296&&mm.painted>5000,JSON.stringify(mm));
await page.screenshot({path:'screenshots/customer-cluster-dec29.png'});
const el=await page.$('#gta-hud'); if(el)await el.screenshot({path:'screenshots/minimap-dec29.png'});
check('zero console errors',errors.length===0,errors.slice(0,3).join(' | '));
console.log(`RESULT ${pass} PASS / ${fail} FAIL`);
await browser.close();
