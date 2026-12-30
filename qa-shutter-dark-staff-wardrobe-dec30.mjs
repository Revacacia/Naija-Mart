// Dec30: shutter corner seal, lights-off darkness, staff between
// shelves pathfinding, wardrobe panel portrait clipping.
import { chromium } from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
let pass=0,fail=0;const errors=[];
const check=(n,ok,x='')=>{console.log(`${ok?'PASS':'FAIL'} ${n} ${x}`);ok?pass++:fail++;if(!ok)process.exitCode=1;};
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage();
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('pageerror',e=>errors.push(String(e)));
const ev=(fn,arg)=>page.evaluate(fn,arg);
await page.goto('http://localhost:4174/?reset=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);});

// 1. Wardrobe portrait: panel fully on-screen, names not clipped
await ev(()=>window.__game.setWardrobeOpen(true));
await page.waitForTimeout(600);
const ward=await ev(()=>{
  const panel=document.getElementById('wardrobe-panel');
  const r=panel.getBoundingClientRect();
  const opts=[...document.querySelectorAll('.wardrobe-option')].map(b=>{
    const br=b.getBoundingClientRect();
    const label=b.querySelector('span:last-child');
    return {text:b.textContent.trim(),right:br.right,left:br.left,
      labelScroll:label.scrollWidth,labelClient:label.clientWidth};
  });
  return {left:r.left,right:r.right,width:r.width,vw:innerWidth,opts};
});
console.log('WARDROBE',JSON.stringify(ward));
check('wardrobe panel on-screen portrait',ward.left>=0&&ward.right<=ward.vw+1,`left=${ward.left} right=${ward.right} vw=${ward.vw}`);
check('wardrobe names not clipped',ward.opts.length>=9&&ward.opts.every(o=>o.right<=ward.vw+1&&o.labelScroll<=o.labelClient+1),
  JSON.stringify(ward.opts.filter(o=>o.labelScroll>o.labelClient+1)));
await page.screenshot({path:'screenshots/wardrobe-portrait-dec30.png'});
await ev(()=>window.__game.setWardrobeOpen(false));

// 2. Staff route between shelves: shelf row with narrow gaps, target
// shelf front on far side — path must not cross any furniture.
const route=await ev(()=>{
  const g=window.__game;
  g.G.furniture.length=0;
  const mk=(type,x,z,rot=0)=>{const f={type,x,z,rot,stock:{},stored:[]};g.G.furniture.push(f);return f;};
  // two shelf rows forming aisles; target shelf behind the row
  mk('shelf',-4,0); mk('shelf',0.2,0); mk('shelf',4.4,0);
  const target=mk('shelf',0.2,-3.4);
  const front={x:0.2,z:-3.4+1.35};
  const path=g.staffRoute({x:0.2,z:3.2},front,target);
  // sample every segment for furniture penetration (pad 0.26)
  let crossings=0;let prev={x:0.2,z:3.2};
  for(const pt of path){
    const d=Math.hypot(pt.x-prev.x,pt.z-prev.z),steps=Math.max(1,Math.ceil(d/0.1));
    for(let k=1;k<steps;k++){
      const x=prev.x+(pt.x-prev.x)*k/steps,z=prev.z+(pt.z-prev.z)*k/steps;
      if(g.pointInFurniture(x,z,0.26))crossings++;
    }
    prev=pt;
  }
  const end=path[path.length-1];
  return {path:path.map(p=>({x:+p.x.toFixed(2),z:+p.z.toFixed(2)})),crossings,
    endDist:Math.hypot(end.x-front.x,end.z-front.z)};
});
console.log('ROUTE',JSON.stringify(route));
check('staff route reaches shelf front',route.endDist<0.3,`endDist=${route.endDist}`);
check('staff route never crosses shelves',route.crossings===0,`crossings=${route.crossings}`);

// boxed-in goal: shelf front fully enclosed -> nearest reachable, no push-through
const boxed=await ev(()=>{
  const g=window.__game;
  g.G.furniture.length=0;
  const mk=(type,x,z,rot=0)=>{const f={type,x,z,rot,stock:{},stored:[]};g.G.furniture.push(f);return f;};
  mk('shelf',0,-1.2);mk('shelf',0,1.6);mk('shelf',-3.9,0.2,Math.PI/2);mk('shelf',3.9,0.2,Math.PI/2);
  const path=g.staffRoute({x:0,z:5},{x:0,z:0.2});
  let crossings=0;let prev={x:0,z:5};
  for(const pt of path){
    const d=Math.hypot(pt.x-prev.x,pt.z-prev.z),steps=Math.max(1,Math.ceil(d/0.1));
    for(let k=1;k<steps;k++){
      const x=prev.x+(pt.x-prev.x)*k/steps,z=prev.z+(pt.z-prev.z)*k/steps;
      if(g.pointInFurniture(x,z,0.26))crossings++;
    }
    prev=pt;
  }
  return {path:path.map(p=>({x:+p.x.toFixed(2),z:+p.z.toFixed(2)})),crossings};
});
console.log('BOXED',JSON.stringify(boxed));
check('boxed goal: no push-through path',boxed.crossings===0,`crossings=${boxed.crossings}`);

// 3. Darkness: 22:33, lights off, shutter down, inside looking at checkout
await ev(()=>{const g=window.__game;g.G.furniture.length=0;
  g.setHour(22.55);g.setShopLights(false,null,false);
  g.G.shopLock='locked';g.G.open=false;g.applyShopLockVisual();
  g.teleport(2.5,2.5,2.6);g.player.pitch=-0.05;});
await page.waitForTimeout(1500);
const dark=await ev(()=>({light:window.__game.lightState(),
  overlay:document.getElementById('dark-overlay').style.opacity,
  overlayOn:document.getElementById('dark-overlay').classList.contains('on')}));
console.log('DARK',JSON.stringify(dark));
check('shop dark state on',dark.light.dark===true&&dark.overlayOn);
check('dark overlay strong',parseFloat(dark.overlay)>=0.75,`opacity=${dark.overlay}`);
await page.screenshot({path:'screenshots/dark-lights-off-dec30.png'});
// measure mean brightness of centre crop via canvas readback of screenshot
const shot=await page.screenshot();
const bright=await ev(async(b64)=>{
  const img=new Image();await new Promise(r=>{img.onload=r;img.src='data:image/png;base64,'+b64;});
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
  const x=c.getContext('2d');x.drawImage(img,0,0);
  const d=x.getImageData(img.width*0.25,img.height*0.35,img.width*0.5,img.height*0.3).data;
  let sum=0,n=0;for(let i=0;i<d.length;i+=16){sum+=(d[i]+d[i+1]+d[i+2])/3;n++;}
  return sum/n;
},shot.toString('base64'));
console.log('BRIGHTNESS centre mean',bright.toFixed(1));
check('lights-off shop actually dark (mean<70)',bright<70,`mean=${bright.toFixed(1)}`);
// lights back on must be bright again
await ev(()=>{window.__game.setShopLights(true,null,false);});
await page.waitForTimeout(1200);
const shot2=await page.screenshot({path:'screenshots/dark-lights-on-dec30.png'});
const bright2=await ev(async(b64)=>{
  const img=new Image();await new Promise(r=>{img.onload=r;img.src='data:image/png;base64,'+b64;});
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
  const x=c.getContext('2d');x.drawImage(img,0,0);
  const d=x.getImageData(img.width*0.25,img.height*0.35,img.width*0.5,img.height*0.3).data;
  let sum=0,n=0;for(let i=0;i<d.length;i+=16){sum+=(d[i]+d[i+1]+d[i+2])/3;n++;}
  return sum/n;
},shot2.toString('base64'));
console.log('BRIGHTNESS lights-on mean',bright2.toFixed(1));
check('lights-on shop bright again',bright2>bright+12,`on=${bright2.toFixed(1)} off=${bright.toFixed(1)}`);

// 4. Shutter corner: outside front-left corner view, shutter down
await ev(()=>{const g=window.__game;g.setHour(15);g.G.shopLock='locked';g.applyShopLockVisual();
  g.teleport(-9.5,12.5,-0.5);g.player.pitch=0;});
await page.waitForTimeout(1000);
await page.screenshot({path:'screenshots/shutter-corner-dec30.png'});

// 5. Expansion: full-width sealed open-plan floor, arrange products wide
const exp=await ev(()=>{
  const g=window.__game;
  g.G.money=500000;g.setHour(11);g.G.shopLock='unlocked';g.applyShopLockVisual();
  g.G.assets.expanded=true;const bought=true;
  g.applyAssets();
  const placeWide=g.placementValid('shelf',-8.6,-11.5,0);
  const placeWide2=g.placementValid('shelf',8.6,-11.5,0);
  const route=g.staffRoute({x:0,z:4},{x:-8.6,z:-10.1});
  let crossings=0;let prev={x:0,z:4};
  for(const pt of route){
    const d=Math.hypot(pt.x-prev.x,pt.z-prev.z),steps=Math.max(1,Math.ceil(d/0.1));
    for(let k=1;k<steps;k++){
      const x=prev.x+(pt.x-prev.x)*k/steps,z=prev.z+(pt.z-prev.z)*k/steps;
      if(g.pointInFurniture(x,z,0.26))crossings++;
    }
    prev=pt;
  }
  g.teleport(0,-5.5,0);g.player.pitch=-0.03;
  return {bought,expanded:g.G.assets.expanded,placeWide,placeWide2,crossings,
    routeEnd:route[route.length-1]};
});
console.log('EXPANSION',JSON.stringify(exp));
check('expansion bought + wide placement both sides',exp.bought&&exp.placeWide&&exp.placeWide2,JSON.stringify(exp));
check('route into expansion no furniture crossing',exp.crossings===0,`crossings=${exp.crossings}`);
await page.waitForTimeout(1000);
await page.screenshot({path:'screenshots/expansion-openplan-dec30.png'});
await ev(()=>{const g=window.__game;g.teleport(-8.6,-12.8,2.8);g.player.pitch=-0.02;});
await page.waitForTimeout(800);
await page.screenshot({path:'screenshots/expansion-side-dec30.png'});

check('zero console errors',errors.length===0,errors.slice(0,3).join(' | '));
console.log(`RESULT ${pass} PASS / ${fail} FAIL`);
await browser.close();
