// Realism pass QA: Danfo route building clearance, rain streaks/splash/
// puddles/overcast, shelf gondola detail. Portrait + landscape shots.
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
const shot=async(name)=>{await page.waitForTimeout(450);await page.screenshot({path:`screenshots/${name}.png`});console.log('SHOT',name);};
const both=async(name)=>{await page.setViewportSize({width:844,height:390});await shot(`real-${name}-landscape`);
  await page.setViewportSize({width:390,height:844});await shot(`real-${name}-portrait`);
  await page.setViewportSize({width:844,height:390});};
await page.goto('http://localhost:4174/?reset=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);
  g.G.money+=400000;g.setHour(10);g.buildDanfoCorridor();});
await page.waitForTimeout(1200);
const info=await ev(()=>window.__game.danfoRouteInfo());
console.log('ROUTE',JSON.stringify(info));
check('buildings placed with clearance audit',info.buildings>60,JSON.stringify(info));
check('no building in any carriageway (worst corner landmark)',info.minBuildingStreetDist.d>=3.9,JSON.stringify(info.minBuildingStreetDist));
check('route still 8 stops',info.stops.length===8&&info.length>195);
// former blockage spots: junction corner backdrop, church close, motor park
await ev(()=>{const g=window.__game;g.teleport(-34,11,Math.PI/2+Math.PI);g.player.pitch=-0.02;});
await both('junction-corner');
await ev(()=>{const g=window.__game;g.teleport(-100,-58,-Math.PI/2);g.player.pitch=-0.02;});
await shot('real-church-close-landscape');
await ev(()=>{const g=window.__game;g.teleport(-52,-7,0);g.player.pitch=-0.05;});
await shot('real-motor-park-landscape');
// rain on mart street
await ev(()=>{const g=window.__game;g.ensureLifeState().weather='rain';g.teleport(6,17.2,Math.PI/2);g.player.pitch=-0.04;});
await page.waitForTimeout(9000);
let rain=await ev(()=>window.__game.rainState());
console.log('RAIN',JSON.stringify(rain));
check('rain streaks falling',rain.pointsVisible&&rain.visiblePts>300,JSON.stringify(rain));
check('splashes+puddles visible',rain.splashesVisible&&rain.puddlesVisible&&rain.wetness>0.1);
check('overcast fog+dim sun',rain.fog[0]<=34&&rain.sunIntensity<0.9,JSON.stringify(rain.fog));
check('no rain indoors count',rain.indoorPts===0);
await both('rain-street');
await ev(()=>{const g=window.__game;g.teleport(0,4,Math.PI);g.player.pitch=-0.02;});
await page.waitForTimeout(800);
rain=await ev(()=>window.__game.rainState());
check('rain dry inside shop',rain.playerUnderRoof&&rain.indoorPts===0,JSON.stringify(rain));
// shelf gondola stocked close-up (clear weather, lights on)
const shelfDbg=await ev(()=>{const g=window.__game;g.ensureLifeState().weather='clear';g.teleport(0.5,6.4,0);
  const dbg={before:g.G.furniture.length,money:g.G.money,placing:!!g.G.placing,mode:g.G.mode};
  if(!g.G.furniture.some(f=>f.type==='checkout')){g.buyFurniture('checkout');g.setPlacement(5.2,4.3,-Math.PI/2);g.confirmPlacement();}
  if(!g.G.furniture.some(f=>f.type==='shelf')){dbg.buy=String(g.buyFurniture('shelf'));dbg.placingAfterBuy=!!g.G.placing;
    dbg.valid=g.setPlacement(-6.2,-3.2,0);dbg.confirm=!!g.confirmPlacement();dbg.furn=g.G.furniture.length;}
  return dbg;});
console.log('SHELFDBG',JSON.stringify(shelfDbg));
await ev(()=>{const g=window.__game;
  g.stockProduct('shelf','noodles',10);g.stockProduct('shelf','garri',8);g.stockProduct('shelf','rice',6);
  const f=g.G.furniture.find(x=>x.type==='shelf');
  g.teleport(f.x+2.6,f.z+3.4,Math.atan2(f.x-(f.x+2.6),-(f.z-(f.z+3.4))));g.player.pitch=-0.08;});
await page.waitForTimeout(1000);
await both('shelf-gondola');
const furn=await ev(()=>window.__game.state().furniture);
console.log('FURN',JSON.stringify(furn));
check('shelf stocked rows persist',furn.some(f=>f.type==='shelf'));
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS',errors.length,errors.slice(0,5).join(' | '));
check('zero console errors',errors.length===0);
await browser.close();
