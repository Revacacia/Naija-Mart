// Roads pass Dec 26 (Shem phone feedback): MY HOUSE sign, clear pavements
// both sides, tidy junctions, no visible street end from mart/house/bus.
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
let pass=0,fail=0;
const check=(n,ok,x='')=>{console.log(`${ok?'PASS':'FAIL'} ${n} ${x}`);ok?pass++:fail++;if(!ok)process.exitCode=1;};

// sign text in source: neutral MY HOUSE everywhere, no SHEM HOUSE left
const src=readFileSync('src/main.js','utf8');
check('MY HOUSE sign x2, no SHEM HOUSE', (src.match(/MY HOUSE/g)||[]).length>=2 && !src.includes('SHEM HOUSE'),
  `my=${(src.match(/MY HOUSE/g)||[]).length}`);

const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
const page=await ctx.newPage();const errors=[];
page.on('pageerror',e=>errors.push(String(e.stack||e)));
const ev=(fn,arg)=>page.evaluate(fn,arg);
await page.goto('http://localhost:4174/?reset=1&lowend=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);
 g.setPowerProfile('stable',[]);g.setHour(10);g.G.shopLock='unlocked';g.setStoreOpen(false);
 g.buildDanfoCorridor();g.ensureHomeDetail?.();
 for(const id of ['hud','objective','closing-guide','guide-marker','toasts','tutorial','target-chip','life-chip','radio-chip'])
   {const e=document.getElementById(id); if(e)e.style.display='none';}});
await page.waitForTimeout(1500);

const info=await ev(()=>window.__roadInfo);
console.log('ROAD INFO',JSON.stringify(info));
check('pavement wide + offset clear of carriageway',info?.pavementWidth>=2.1&&info?.pavementOffset-info?.pavementWidth/2>=3.85,JSON.stringify(info));
check('backdrop frontage screens outer streets',info?.backdrop>=30,String(info?.backdrop));
check('distance fog softens street ends',info?.fog?.[0]>=50&&info?.fog?.[1]<=95,JSON.stringify(info?.fog));
check('world ground covers mart+house+backdrop',info?.ground?.[0]>=500&&info?.ground?.[1]>=400,JSON.stringify(info?.ground));
check('corridor pedestrians on pavement centre',info?.peopleSide===5,String(info?.peopleSide));

const route=await ev(()=>window.__game.danfoRouteInfo());
console.log('ROUTE',JSON.stringify(route));
check('bus route intact 8 stops ~200m',route.length>195&&route.stops.length===8,JSON.stringify(route.stops.map(s=>s.name)));
check('neighbourhood grid intact (dupes removed)',route.neighbourhoodStreets>=24&&route.neighbourhoodJunctions>=16,
  `${route.neighbourhoodStreets} streets ${route.neighbourhoodJunctions} junctions`);

const shot=async(name,x,z,yaw,pitch=-0.05)=>{
  await ev(([x,z,yaw,pitch])=>{const g=window.__game;g.teleport(x,z,yaw);g.player.pitch=pitch;},[x,z,yaw,pitch]);
  await page.waitForTimeout(900);
  await page.screenshot({path:`screenshots/${name}.png`});console.log('SHOT',name);};
// portrait: MY HOUSE gate sign from bus bay, mart road east along south pavement
await shot('roads-my-house-sign-portrait',-116.2,-66.8,0,0.10);
await shot('roads-mart-east-portrait',-2,22.2,Math.PI/2,-0.04);
await shot('roads-adeola-south-portrait',9,21,Math.PI,-0.04);
await shot('roads-house-street-west-portrait',-121,-69.5,-Math.PI/2+0.25,-0.04);
// landscape: mart road west + south avenue east
await page.setViewportSize({width:844,height:390});
await shot('roads-mart-west-landscape',8,12.2,-Math.PI/2,-0.04);
await shot('roads-my-house-sign-landscape',-116.2,-66.2,0,0.06);
await shot('roads-south-avenue-landscape',-132,-99,Math.PI/2,-0.04);

check('no page errors',errors.length===0,errors.join(' | ').slice(0,500));
console.log(`RESULT ${pass} pass ${fail} fail`);
await browser.close();
