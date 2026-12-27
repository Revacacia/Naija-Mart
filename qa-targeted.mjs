// Targeted QA: long-press move menu + POS off conveyor + customer places
// purchases on conveyor + tap-scan + collect payment.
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
await page.evaluate(()=>{
  const g=window.__game; g.start(); g.setCustSpeed(20); g.setAmbient(false); g.G.money+=60000;
  g.buyFurniture('checkout'); g.setPlacement(5.4,4.6,-0.5); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-5,-2.5,0.35); g.confirmPlacement();
  g.orderStock('noodles'); g.orderStock('garri'); g.fastForwardDelivery();
});
await page.waitForFunction(()=>{window.__game.fastForwardDelivery();const s=window.__game.state();return s.delivery.delivered>=2&&!s.delivery.carrying;},null,{timeout:90000});
for (const pid of ['noodles','garri']) {
  await page.evaluate((id)=>{
    const g=window.__game; const b=g.boxPos(id);
    g.teleport(b.x,b.z+1.3,3.14); g.interact();
    const f=g.frontOf('shelf'); g.teleport(f.x,f.z,0); g.interact();
  },pid);
}
let st=await page.evaluate(()=>window.__game.state());
check('setup stocked shelf rows', st.stock.noodles===10 && st.stock.garri===10, JSON.stringify(st.stock));
const posLocal=await page.evaluate(()=>window.__game.posLocal());
check('POS OFF conveyor (belt x -1.86..-0.31)', posLocal.x>-0.31 && posLocal.x<0.1, JSON.stringify(posLocal));

// long-press shelf -> menu -> move -> cancel; drag cancels
await page.evaluate(()=>{const g=window.__game; g.teleport(-5,0.6,0); g.player.pitch=-0.08;});
await page.waitForTimeout(700);
let pt=await page.evaluate(()=>window.__game.furnitureScreen('shelf'));
await page.mouse.move(pt.x,pt.y); await page.mouse.down(); await page.waitForTimeout(320);
await page.screenshot({path:'screenshots/long-press-hold.png'});
await page.waitForTimeout(500);
st=await page.evaluate(()=>window.__game.state());
check('long-press hold shelf opens move menu', st.furnitureMenu==='shelf', JSON.stringify(pt));
await page.screenshot({path:'screenshots/long-press-move-menu.png'});
await page.mouse.up();
await page.click('#furniture-menu-move');
st=await page.evaluate(()=>window.__game.state());
check('move menu starts rearrange stock preserved', st.placing==='shelf'&&st.placingMoving&&st.stock.noodles===10, JSON.stringify({placing:st.placing,moving:st.placingMoving,stock:st.stock,menu:st.furnitureMenu,errors}));
await page.screenshot({path:'screenshots/long-press-after-move.png'});
await page.click('#place-cancel');
pt=await page.evaluate(()=>window.__game.furnitureScreen('shelf'));
await page.evaluate((p) => {
  const canvas=document.querySelector('#app canvas');
  const base={pointerId:91,pointerType:'mouse',isPrimary:true,button:0,bubbles:true};
  canvas.dispatchEvent(new PointerEvent('pointerdown',{...base,clientX:p.x,clientY:p.y}));
  canvas.dispatchEvent(new PointerEvent('pointermove',{...base,clientX:p.x+90,clientY:p.y}));
  canvas.dispatchEvent(new PointerEvent('pointerup',{...base,clientX:p.x+90,clientY:p.y}));
}, pt);
await page.waitForTimeout(700);
st=await page.evaluate(()=>window.__game.state());
check('drag-look cancels long-press', st.furnitureMenu===null&&!st.placing);

// customer places purchases on conveyor themselves
await page.evaluate(()=>{const g=window.__game; g.setStoreOpen(true); g.forcePay('pos'); g.spawnCustomer(['noodles','garri']); g.teleport(2.2,7.8,0.7); g.player.pitch=-0.12;});
await page.waitForFunction(()=>window.__game.state().checkout?.phase==='placing',null,{timeout:90000});
st=await page.evaluate(()=>window.__game.state());
check('customer placing purchases on conveyor', st.checkout.phase==='placing'&&st.checkout.items===2, JSON.stringify(st.checkout));
await page.screenshot({path:'screenshots/customer-placing-conveyor.png'});
await page.waitForFunction(()=>window.__game.state().checkout?.phase==='scan',null,{timeout:30000});
st=await page.evaluate(()=>window.__game.state());
check('all placed before scanning', st.checkout.placed===2&&st.checkout.placedFlags.every(Boolean), JSON.stringify(st.checkout));
// lock checkout via computer tap, tap each product scan, collect POS payment
await page.evaluate(()=>{const g=window.__game; const p=g.servePos(); const co=g.state().furniture.find(f=>f.type==='checkout'); g.teleport(p.x,p.z,Math.atan2(Math.sin(co.rot),-Math.cos(co.rot))); g.player.pitch=-0.18;});
await page.waitForTimeout(700);
await page.screenshot({path:'screenshots/terminal-first-person.png'});
let comp=await page.evaluate(()=>window.__game.computerScreen());
await page.mouse.click(comp.x,comp.y); await page.waitForTimeout(700);
st=await page.evaluate(()=>window.__game.state());
check('tap computer locks checkout', st.lockedCheckout&&st.checkout.phase==='scan');
await page.screenshot({path:'screenshots/checkout-locked.png'});
for (const i of [1,0]) {
  const ip=await page.evaluate((idx)=>window.__game.conveyorScreen(idx),i);
  await page.mouse.click(ip.x,ip.y); await page.waitForTimeout(450);
}
st=await page.evaluate(()=>window.__game.state());
check('tap each product scans, payment phase', st.checkout?.phase==='pay'&&st.checkout.scanned===2, JSON.stringify(st.checkout));
const moneyBefore=st.money;
await page.evaluate(()=>window.__game.confirmPayment());
await page.waitForFunction(()=>!window.__game.state().checkout,null,{timeout:15000});
st=await page.evaluate(()=>window.__game.state());
check('payment collected, served', st.served>=1&&st.money>moneyBefore, `${moneyBefore}->${st.money}`);
check('zero console errors', errors.length===0, errors.join(' | ').slice(0,400));
console.log(results.join('\n'));
await browser.close();
