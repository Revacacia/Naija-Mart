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
const shot=async(name)=>{await page.waitForTimeout(700);await page.screenshot({path:`screenshots/${name}.png`});console.log('SHOT',name);};
await page.goto('http://localhost:4174/?reset=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);g.setHour(10);});
await page.waitForFunction(()=>{const h=window.__heroAssets?.().placed||{};
  return h['hero-gondola']&&h['hero-display-shelves']&&h['hero-shelf']&&h['hero-cash-register'];},null,{timeout:240000}).catch(()=>{});
const hero=await ev(()=>window.__heroAssets());
check('sections no hanging',hero.sections.length===5&&hero.hangingSigns===0);
check('hero stocked',hero.placed['hero-gondola'].stocked>=100&&hero.placed['hero-display-shelves'].stocked>=15);
// look down at body idle
await ev(()=>{const g=window.__game;g.teleport(0,3,0);g.player.pitch=-1.2;});
await page.waitForTimeout(500);
let body=await ev(()=>window.__bodyState());
console.log('BODY',JSON.stringify(body));
check('body visible sneakers',body.visible&&body.shoe==='White sneakers');
await shot('body-lookdown-sneakers-landscape');
await page.setViewportSize({width:390,height:844});await shot('body-lookdown-sneakers-portrait');
await page.setViewportSize({width:844,height:390});
// wardrobe outfit + slides change visible body (via exposed game hooks if any, else DOM panel buttons)
const changed=await ev(()=>{
  const g=window.__game;
  g.chooseHomeOutfit(1); g.chooseHomeShoe(2);
  return window.__bodyState();
});
console.log('BODY2',JSON.stringify(changed));
await shot('body-lookdown-slides-landscape');
// walking animation: hold forward via keyboard, sample leg swing
await ev(()=>{const g=window.__game;g.teleport(0,5,0);g.player.pitch=-0.85;});
await page.keyboard.down('KeyW');
await page.waitForTimeout(1400);
body=await ev(()=>window.__bodyState());
console.log('WALK',JSON.stringify(body));
check('walk legs swing opposite',Math.sign(body.legs[0].hip)!==Math.sign(body.legs[1].hip)||Math.abs(body.legs[0].hip-body.legs[1].hip)>0.15,JSON.stringify(body.legs));
await shot('body-walking-landscape');
await page.keyboard.up('KeyW');
// bread section fixed orientation
await ev(()=>{const g=window.__game;g.teleport(7.4,-6.2,Math.PI/2);g.player.pitch=-0.02;});
await shot('section-bread-snacks-landscape');
await ev(()=>{const g=window.__game;g.teleport(-6.6,-5.4,-Math.PI/2);g.player.pitch=-0.02;});
await shot('section-foodstuff-landscape');
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS',errors.length,errors.slice(0,5).join(' | '));
check('zero console errors',errors.length===0);
await browser.close();
