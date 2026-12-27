// Targeted QA: flat POS + REAL GLB street cars (taxi/SUV/sedan, spinning wheels, headlights).
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const errors = []; const results = [];
const check = (name, ok, extra='') => { const l=`${ok?'PASS':'FAIL'} ${name} ${extra}`; results.push(l); console.log(l); if(!ok) process.exitCode=1; };
const ctx = await browser.newContext({ viewport:{width:1280,height:800} });
const page = await ctx.newPage();
page.on('console', m=>{ if(m.type()==='error') errors.push(m.text()); });
page.on('pageerror', e=>errors.push(String(e)));
await page.goto('http://localhost:4174/?reset=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:90000});

// traffic alive on title screen, both directions, lanes clear of customer path
const t0 = await page.evaluate(()=>window.__game.traffic());
await page.waitForTimeout(2000);
const t1 = await page.evaluate(()=>window.__game.traffic());
check('traffic built, 10 cars', t1?.cars.length===10, JSON.stringify(t1?.cars.length));
check('all 10 real car GLBs loaded', t1.loaded===10 && t1.cars.every(c=>c.loaded), JSON.stringify(t1.cars.map(c=>c.model)));
check('taxi + sedan + SUV + crossover variety', ['car-taxi','car-sedan','car-suv','car-crossover'].every(m=>t1.cars.some(c=>c.model===m)), JSON.stringify([...new Set(t1.cars.map(c=>c.model))]));
check('every car has 4 separate wheels', t1.cars.every(c=>c.wheels===4), JSON.stringify(t1.cars.map(c=>c.wheels)));
check('wheels spinning with travel', t1.cars.every((c,i)=>c.spin>t0.cars[i].spin+1), JSON.stringify(t1.cars.map((c,i)=>+(c.spin-t0.cars[i].spin).toFixed(1))));
check('real car scale (len/height)', t1.cars.every(c=>c.len>=4.4&&c.len<=4.85&&c.height>1.25&&c.height<1.95), JSON.stringify(t1.cars.map(c=>[c.model,c.len,c.height])));
check('both directions', t1.cars.some(c=>c.dir===1) && t1.cars.some(c=>c.dir===-1));
check('lanes clear of customer path (spawn/leave z<=13.8)', t1.cars.every(c=>c.z>=15.7), JSON.stringify([...new Set(t1.cars.map(c=>c.z))]));
const moved = t1.cars.map((c,i)=> (((c.x - t0.cars[i].x) * c.dir) % 68 + 68) % 68);
check('all cars moving forward', moved.every(m=>m>0.5 && m<30), JSON.stringify(moved.map(m=>+m.toFixed(1))));
// no same-lane overlap (car length ~4.4 max)
let minGap = 99;
for (const lane of [15.7,18.7]) {
  const xs = t1.cars.filter(c=>c.z===lane).map(c=>c.x).sort((a,b)=>a-b);
  for (let i=0;i<xs.length;i++) { const g = ((xs[(i+1)%xs.length]-xs[i])%68+68)%68; if (g>0) minGap=Math.min(minGap,g); }
}
check('no same-lane overlap', minGap>5.2, 'minGap='+minGap.toFixed(1));

await page.evaluate(()=>{
  const g=window.__game; g.start(); g.setCustSpeed(20); g.setAmbient(false); g.G.money+=60000;
  g.buyFurniture('checkout'); g.setPlacement(5.4,4.6,-0.5); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-5,-2.5,0.35); g.confirmPlacement();
  g.orderStock('noodles'); g.orderStock('garri'); g.fastForwardDelivery();
});
await page.waitForFunction(()=>{window.__game.fastForwardDelivery();const s=window.__game.state();return s.delivery.delivered>=2&&!s.delivery.carrying&&s.delivery.personState==='inTruck';},null,{timeout:90000});
for (const pid of ['noodles','garri']) {
  await page.evaluate((id)=>{
    const g=window.__game; const b=g.boxPos(id);
    g.teleport(b.x,b.z+1.3,3.14); g.interact();
    const f=g.frontOf('shelf'); g.teleport(f.x,f.z,0); g.interact();
  },pid);
}
const posLocal = await page.evaluate(()=>window.__game.posLocal());
check('POS flat on worktop beside laptop, off conveyor', posLocal.x>-0.31 && posLocal.x<0.02 && Math.abs(posLocal.y-1.015)<0.01, JSON.stringify(posLocal));

await page.evaluate(()=>{const g=window.__game; g.setStoreOpen(true); g.forcePay('pos'); g.spawnCustomer(['noodles','garri']);});
await page.waitForFunction(()=>window.__game.state().checkout?.phase==='scan',null,{timeout:90000});
await page.evaluate(()=>{const g=window.__game; const p=g.servePos(); const co=g.state().furniture.find(f=>f.type==='checkout'); g.teleport(p.x,p.z,Math.atan2(Math.sin(co.rot),-Math.cos(co.rot))); g.player.pitch=-0.42;});
await page.waitForTimeout(800);
await page.screenshot({path:'screenshots/terminal-flat-pos.png'});
// tap the flat POS itself -> locks checkout
let pt = await page.evaluate(()=>window.__game.posScreen());
await page.mouse.click(pt.x,pt.y); await page.waitForTimeout(700);
let st = await page.evaluate(()=>window.__game.state());
check('tap flat POS locks checkout', st.lockedCheckout===true, JSON.stringify(pt));
await page.screenshot({path:'screenshots/terminal-flat-pos-locked.png'});
// unlock via debug, tap POS again relocks (tap path repeatable)
await page.evaluate(()=>window.__game.exitCheckoutLock());
await page.waitForTimeout(400);
pt = await page.evaluate(()=>window.__game.posScreen());
await page.mouse.click(pt.x,pt.y); await page.waitForTimeout(700);
st = await page.evaluate(()=>window.__game.state());
check('tap flat POS relocks after unlock', st.lockedCheckout===true);
// scan both, POS screen shows amount in pay phase
for (const i of [0,1]) {
  const ip = await page.evaluate((idx)=>window.__game.conveyorScreen(idx),i);
  await page.mouse.click(ip.x,ip.y); await page.waitForTimeout(500);
}
st = await page.evaluate(()=>window.__game.state());
check('scanned to POS payment phase', st.checkout?.phase==='pay' && st.checkout.method==='pos', JSON.stringify(st.checkout));
await page.screenshot({path:'screenshots/terminal-flat-pos-pay.png'});
const moneyBefore = st.money;
await page.evaluate(()=>window.__game.confirmPayment());
await page.waitForFunction(()=>!window.__game.state().checkout,null,{timeout:15000});
st = await page.evaluate(()=>window.__game.state());
check('POS payment collected', st.served>=1 && st.money>moneyBefore, `${moneyBefore}->${st.money}`);

// street views: day then evening headlights
await page.evaluate(()=>{const g=window.__game; g.teleport(0,10.6,Math.PI); g.player.pitch=-0.06; g.setHour(11);});
await page.waitForTimeout(1600);
await page.screenshot({path:'screenshots/street-traffic-day.png'});
let tr = await page.evaluate(()=>window.__game.traffic());
check('headlights off in day', tr.evening===0, 'evening='+tr.evening);
await page.evaluate(()=>{window.__game.setHour(19.2);});
await page.waitForTimeout(1600);
await page.screenshot({path:'screenshots/street-traffic-evening.png'});
tr = await page.evaluate(()=>window.__game.traffic());
check('headlights on in evening', tr.evening>0.9, 'evening='+tr.evening);
const info = await page.evaluate(()=>window.__game.renderInfo());
check('render info sane', info.calls>0, JSON.stringify(info));
check('zero console errors', errors.length===0, errors.join(' | ').slice(0,400));
console.log(results.join('\n'));
await browser.close();
