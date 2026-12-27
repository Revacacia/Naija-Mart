import { chromium } from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
let pass=0,fail=0;const errors=[];
const check=(n,ok,x='')=>{console.log(`${ok?'PASS':'FAIL'} ${n} ${x}`);ok?pass++:fail++;if(!ok)process.exitCode=1;};
const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
const page=await ctx.newPage();
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('pageerror',e=>errors.push(String(e)));
const ev=(fn,arg)=>page.evaluate(fn,arg);
await page.goto('http://localhost:5173/?reset=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);g.setHour(10);g.setMuted(false);g.unlockAudio();});
await page.mouse.click(420,195);
await page.waitForTimeout(600);
let audio=await ev(()=>window.__game.audioState());
console.log('AUDIO',JSON.stringify(audio));
check('audio running',audio.ctx==='running',audio.ctx);

// Walk a short stretch on each surface; count step events per surface.
async function walkSurface(name,x,z,yaw,ms=2200){
  const before=await ev(()=>window.__game.audioState());
  await ev(([x,z,yaw])=>{const g=window.__game;g.teleport(x,z,yaw);g.player.pitch=-0.4;},[x,z,yaw]);
  await page.waitForTimeout(250);
  const surf=await ev(()=>window.__game.audioState().footsteps.surface);
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(ms);
  await page.keyboard.up('KeyW');
  const after=await ev(()=>window.__game.audioState());
  const steps=(after.counts['step:'+name]||0)-(before.counts['step:'+name]||0);
  console.log(name.toUpperCase(),JSON.stringify({surf,steps,foot:after.footsteps}));
  check(name+' surface detected',surf===name,surf);
  check(name+' footsteps audible events',steps>=1,'steps='+steps);
  check(name+' volume sane',after.footsteps.lastVolume>0.05&&after.footsteps.lastVolume<=0.26,String(after.footsteps.lastVolume));
  return after;
}
await walkSurface('tile',0,5.5,0);                 // shop interior, walk north
await walkSurface('concrete',0,13.5,Math.PI);      // forecourt/pavement
await walkSurface('wood',-122,-76.5,0);            // house wood floor
await walkSurface('gravel',-13,5,0);  // compound gravel

// Run cadence + volume higher than walk
await ev(()=>{const g=window.__game;g.teleport(0,5.5,0);});
const bRun=await ev(()=>window.__game.audioState());
await page.keyboard.down('ShiftLeft');await page.keyboard.down('KeyW');
await page.waitForTimeout(2200);
await page.keyboard.up('KeyW');await page.keyboard.up('ShiftLeft');
const aRun=await ev(()=>window.__game.audioState());
const runSteps=(aRun.counts.step||0)-(bRun.counts.step||0);
console.log('RUN',JSON.stringify({runSteps,foot:aRun.footsteps}));
check('run footsteps',runSteps>=1,'steps='+runSteps);
check('run cadence recorded',aRun.footsteps.cadence>=2.4||aRun.footsteps.lastSpeed>4.5,JSON.stringify(aRun.footsteps));

// Mute respect: no new step events while muted
await ev(()=>{const g=window.__game;g.setMuted(true);g.teleport(0,5.5,0);});
const bMute=await ev(()=>window.__game.audioState());
await page.keyboard.down('KeyW');await page.waitForTimeout(1800);await page.keyboard.up('KeyW');
const aMute=await ev(()=>window.__game.audioState());
console.log('MUTE',JSON.stringify({before:bMute.counts.step||0,after:aMute.counts.step||0,mutedSteps:aMute.footsteps.mutedSteps}));
check('mute blocks footsteps',(aMute.counts.step||0)===(bMute.counts.step||0));
await ev(()=>window.__game.setMuted(false));
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS',errors.length,errors.slice(0,5).join(' | '));
check('zero console errors',errors.length===0);
await browser.close();
