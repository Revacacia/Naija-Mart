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
await page.goto('http://localhost:5173/?reset=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);g.setHour(10);g.placeHomeSpawn();});
await page.waitForTimeout(1200);
// Stand in bedroom facing physical wardrobe (home local -4.6,0.2)
await ev(()=>{const g=window.__game;g.teleport(-122.6,-79.8,-Math.PI/2);g.player.pitch=-0.05;});
await page.waitForTimeout(900);
let prompt=await ev(()=>window.__game.prompt());
console.log('PROMPT',prompt);
check('wardrobe interact prompt',/wardrobe/i.test(prompt),prompt);
await page.screenshot({path:'screenshots/wardrobe-physical-portrait.png'});
await ev(()=>window.__game.interact());
await page.waitForTimeout(900);
let st=await ev(()=>({home:window.__game.homeState(),panel:!document.getElementById('wardrobe-panel').classList.contains('hidden'),
  closeVisible:(()=>{const r=document.getElementById('wardrobe-close').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;})()}));
console.log('OPEN',JSON.stringify(st));
check('panel opens at wardrobe',st.panel&&st.home.wardrobeOpen);
check('close button on screen',st.closeVisible);
await page.screenshot({path:'screenshots/wardrobe-panel-portrait.png'});
// Tap close (touch)
await page.tap('#wardrobe-close');
await page.waitForTimeout(600);
st=await ev(()=>({home:window.__game.homeState(),panel:!document.getElementById('wardrobe-panel').classList.contains('hidden')}));
check('tap close works no refresh',!st.panel&&!st.home.wardrobeOpen,JSON.stringify(st));
// Reopen, swipe right on card title area to close
await ev(()=>window.__game.interact());await page.waitForTimeout(700);
const box=await page.locator('#wardrobe-title').boundingBox();
await page.touchscreen.tap(box.x+20,box.y+10);
await ev(()=>{const card=document.getElementById('wardrobe-card');
  const mk=(type,x,y)=>card.dispatchEvent(new PointerEvent(type,{bubbles:true,clientX:x,clientY:y,pointerId:7,pointerType:'touch'}));
  mk('pointerdown',80,300);mk('pointerup',190,310);});
await page.waitForTimeout(600);
st=await ev(()=>({home:window.__game.homeState(),panel:!document.getElementById('wardrobe-panel').classList.contains('hidden')}));
check('swipe close works',!st.panel&&!st.home.wardrobeOpen,JSON.stringify(st));
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS',errors.length,errors.slice(0,5).join(' | '));
check('zero console errors',errors.length===0);
await browser.close();
