import { chromium } from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const base=process.env.QA_BASE||'http://localhost:4174';
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
let pass=0,fail=0;const errors=[];
const check=(n,ok,x='')=>{console.log(`${ok?'PASS':'FAIL'} ${n} ${x}`);ok?pass++:fail++;if(!ok)process.exitCode=1;};
const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
const page=await ctx.newPage();
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('pageerror',e=>errors.push(String(e)));
await page.goto(base+'/?reset=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await page.evaluate(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);});
// golden hour: sunset seeded 18-20, set 17.6 then read golden; try hours for max
let best=null;
for(const h of [16.8,17.2,17.6,18,18.4,18.8]){
  const st=await page.evaluate((hh)=>{window.__game.setHour(hh);return window.__ikejaState();},h);
  console.log('hour',h,JSON.stringify(st));
  if(!best||st.golden>best.golden)best={h,...st};
}
await page.evaluate((hh)=>{window.__game.setHour(hh);window.__game.teleport(-6,19.5,Math.PI/2);},best.h);
await page.waitForTimeout(2500);
await page.screenshot({path:'screenshots/ikeja-allen-golden.png'});
let st=await page.evaluate(()=>window.__ikejaState());
console.log('ALLEN',JSON.stringify(st));
check('street name Allen Avenue',/Allen Avenue/.test(st.street),st.street);
check('golden hour active',st.golden>0.25,String(st.golden));
check('wet after rain + puddles',st.wetness>0.4&&st.puddles,JSON.stringify(st));
check('minimap + health',st.minimap&&+st.health>0,JSON.stringify(st));
const hud=await page.evaluate(()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();
  return{l:b.left,t:b.top,r:b.right,b:b.bottom,inside:b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1};};
  return{gta:r('#gta-hud'),map:r('#minimap'),joy:r('#joystick'),money:r('#money-chip'),clock:r('#day-chip')};});
console.log('HUD',JSON.stringify(hud));
check('gta hud inside viewport',hud.gta.inside);
check('cash+time visible',hud.money.inside&&hud.clock.inside);
// Opebi street + buildings view
await page.evaluate(()=>{window.__game.teleport(34,28,Math.PI/2);});
await page.waitForTimeout(1800);
await page.screenshot({path:'screenshots/ikeja-opebi-golden.png'});
st=await page.evaluate(()=>window.__ikejaState());
console.log('OPEBI',JSON.stringify(st));
check('street name changes (Opebi/Toyin area)',/Opebi|Toyin|Adeniyi/.test(st.street),st.street);
// portrait regression
await page.setViewportSize({width:390,height:844});
await page.evaluate(()=>{window.__game.teleport(-6,19.5,Math.PI/2);});
await page.waitForTimeout(1500);
await page.screenshot({path:'screenshots/ikeja-allen-portrait.png'});
const ph=await page.evaluate(()=>{const b=document.querySelector('#gta-hud').getBoundingClientRect();
  return{inside:b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1};});
check('portrait gta hud inside',ph.inside);
check('zero console errors',errors.length===0,errors.slice(0,3).join(' | '));
console.log(`RESULT ${pass} PASS / ${fail} FAIL`);
await browser.close();
