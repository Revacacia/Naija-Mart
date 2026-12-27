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
// wait deferred shoe GLBs
await page.waitForFunction(()=>window.__bodyState?.().realShoes?.length>=4,null,{timeout:240000}).catch(()=>{});
await ev(()=>{const g=window.__game;g.teleport(0,3,0);g.player.pitch=-1.42;});
await page.waitForTimeout(800);
let body=await ev(()=>window.__bodyState());
console.log('BODY',JSON.stringify(body));
check('real legs model',body.realLegs===true);
check('real shoe models loaded',body.realShoes.length===4,JSON.stringify(body.realShoes));
check('body visible',body.visible===true);
await shot('fp-real-idle-landscape');
await page.setViewportSize({width:390,height:844});await shot('fp-real-idle-portrait');
await page.setViewportSize({width:844,height:390});
// each wardrobe shoe
for(const [i,name] of [[2,'slipper'],[1,'oxford'],[3,'boot'],[0,'sneaker']]){
  await ev((i)=>{window.__game.chooseHomeShoe(i);window.__game.player.pitch=-1.42;},i);
  await shot('fp-real-'+name+'-landscape');
  body=await ev(()=>window.__bodyState());
  check('shoe variant '+name,body.shoeKind===['sneaker','loafer','slides','boot'][i],body.shoeKind);
}
// walking both orientations
await ev(()=>{const g=window.__game;g.teleport(0,5.5,0);g.player.pitch=-1.42;});
await page.keyboard.down('KeyW');
await page.waitForTimeout(1600);
body=await ev(()=>window.__bodyState());
console.log('WALK',JSON.stringify(body));
check('walk legs swing opposite',Math.abs(body.legs[0].hip-body.legs[1].hip)>0.1,JSON.stringify(body.legs));
await shot('fp-real-walking-landscape');
await page.setViewportSize({width:390,height:844});
await page.waitForTimeout(900);
await shot('fp-real-walking-portrait');
await page.keyboard.up('KeyW');
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS',errors.length,errors.slice(0,5).join(' | '));
check('zero console errors',errors.length===0);
await browser.close();
