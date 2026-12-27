// Photoreal hero assets QA: Poly Haven CC0 props placed, tris budget,
// screenshots gondola/checkout/tree/facade, FPS sample, zero errors.
import { chromium } from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
let pass=0,fail=0;const errors=[];
const check=(n,ok,x='')=>{console.log(`${ok?'PASS':'FAIL'} ${n} ${x}`);ok?pass++:fail++;if(!ok)process.exitCode=1;};
const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
const page=await ctx.newPage();
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('pageerror',e=>errors.push(String(e)));
const ev=(fn,arg)=>page.evaluate(fn,arg);
const shot=async(name)=>{await page.waitForTimeout(600);await page.screenshot({path:`screenshots/${name}.png`});console.log('SHOT',name);};
await page.goto('http://localhost:4174/?reset=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);g.setHour(10);});
// hero props stream deferred; wait for core proof set
await page.waitForFunction(()=>{const h=window.__heroAssets?.().placed||{};
  return h['hero-gondola']&&h['hero-checkout-desk']&&h['hero-cash-register']&&h['hero-jacaranda']&&h['hero-shutter'];},
  null,{timeout:240000}).catch(()=>{});
const hero=await ev(()=>window.__heroAssets());
console.log('HERO',JSON.stringify(hero));
for(const k of ['hero-gondola','hero-display-shelves','hero-checkout-desk','hero-cash-register','hero-jacaranda','hero-shutter'])
  check(`placed ${k}`,!!hero.placed[k],JSON.stringify(hero.placed[k]||null));
check('hero tris budget <600k',hero.totalTris<600000,String(hero.totalTris));
// FPS sample inside store
const fps=await ev(()=>new Promise(res=>{let n=0;const t0=performance.now();
  const loop=()=>{n++;if(performance.now()-t0<3000)requestAnimationFrame(loop);else res(Math.round(n/3));};
  requestAnimationFrame(loop);}));
console.log('FPS(swiftshader)',fps);
check('fps sample >0',fps>0,String(fps));
// gondola west wall
await ev(()=>{const g=window.__game;g.teleport(-6.8,-5.4,-Math.PI/2);g.player.pitch=-0.05;});
await shot('hero-gondola-landscape');
await page.setViewportSize({width:390,height:844});await shot('hero-gondola-portrait');
await page.setViewportSize({width:844,height:390});
// express till desk + register east wall
await ev(()=>{const g=window.__game;g.teleport(7.6,1.6,Math.PI/2);g.player.pitch=-0.12;});
await shot('hero-checkout-landscape');
// display shelves
await ev(()=>{const g=window.__game;g.teleport(7.8,-6.2,Math.PI/2);g.player.pitch=-0.05;});
await shot('hero-display-shelves-landscape');
// street: jacaranda + facade + chairs/lamp
await ev(()=>{const g=window.__game;g.teleport(-6,15.5,-Math.PI/2-0.5);g.player.pitch=0.02;});
await shot('hero-jacaranda-landscape');
await ev(()=>{const g=window.__game;g.teleport(-10,16,Math.PI+0.45);g.player.pitch=0.05;});
await shot('hero-shutter-landscape');
await page.setViewportSize({width:390,height:844});await shot('hero-shutter-portrait');
await page.setViewportSize({width:844,height:390});
await ev(()=>{const g=window.__game;g.teleport(6,12.8,Math.PI/2);g.player.pitch=-0.05;});
await shot('hero-street-props-landscape');
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS',errors.length,errors.slice(0,5).join(' | '));
check('zero console errors',errors.length===0);
await browser.close();
