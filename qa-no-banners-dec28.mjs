// No section banners / unusable hero shelves QA (Shem 2026-12-28).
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
const shot=async(name)=>{await page.waitForTimeout(700);await page.screenshot({path:`screenshots/${name}.png`});console.log('SHOT',name);};
await page.goto('http://localhost:4174/?reset=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);g.setHour(10);});
await page.waitForFunction(()=>window.__allModelsReady,null,{timeout:240000}).catch(()=>{});
const hero=await ev(()=>window.__heroAssets());
console.log('HERO',JSON.stringify(hero));
check('no section banners',Array.isArray(hero.sections)&&hero.sections.length===0);
check('no hanging signs',hero.hangingSigns===0);
for(const k of ['hero-gondola','hero-display-shelves','hero-shelf','hero-storage-cart'])
  check(`unusable ${k} not placed`,!hero.placed[k]);
check('checkout desk+register kept',!!hero.placed['hero-checkout-desk']&&!!hero.placed['hero-cash-register']);
// west wall where FOODSTUFF + gondola were: clean wall, placeable space
await ev(()=>{const g=window.__game;g.teleport(-6.6,-5.4,-Math.PI/2);g.player.pitch=-0.02;});
await shot('no-banners-west-wall-portrait');
const valid=await ev(()=>window.__game.placementValid('shelf',-10.2,-5.4,Math.PI/2,null));
check('usable shelf fits old gondola spot',valid===true,String(valid));
// buy usable shelf furniture (player-owned, stockable)
const bought=await ev(()=>{const g=window.__game;const before=g.state().furniture.length;
  g.buyFurniture('checkout');g.setPlacement(5.4,4.6,0);g.confirmPlacement();g.buyFurniture('shelf');g.setPlacement(-10.2,-5.4,Math.PI/2);g.confirmPlacement();return{before,after:g.state().furniture.length,placing:g.state().placing};});
check('usable shelf buyable/placing',bought.after>bought.before||bought.placing==='shelf',JSON.stringify(bought));
await ev(()=>window.__game.cancelPlacement?.());
// east wall bread-snacks display spot + checkout
await ev(()=>{const g=window.__game;g.teleport(7.4,-6.2,Math.PI/2);g.player.pitch=-0.02;});
await shot('no-banners-east-wall-portrait');
await page.setViewportSize({width:844,height:390});
await ev(()=>{const g=window.__game;g.teleport(-6.6,-5.4,-Math.PI/2);g.player.pitch=-0.02;});
await shot('no-banners-west-wall-landscape');
// radio speaker still usable (tripod, moveable) — not deleted with shelf
const spk=await ev(()=>{const g=window.__game;g.buyAsset('radio');return g.radioInfo();});
check('radio+speakers still usable',Array.isArray(spk.speakers)&&spk.speakers.length===2,JSON.stringify(spk.speakers));
// gate/entrance lamps clear of swing+path
const lamps=await ev(()=>window.__streetLights());
console.log('LAMPS',JSON.stringify(lamps.heads));
const gateLamp=lamps.heads.find(h=>Math.abs(h.x-(-113.9))<0.01&&Math.abs(h.z-(-74.6))<0.01);
check('compound gate lamp on pavement edge',!!gateLamp);
check('no lamp in gate swing/path',!lamps.heads.some(h=>h.x>-117.4&&h.x<-115&&h.z>-77&&h.z<-74));
check('no lamp in alley mouth lane',!lamps.heads.some(h=>h.x>-13.9&&h.x<-11&&h.z>8.5&&h.z<11));
await ev(()=>{const g=window.__game;g.teleport(-116.2,-71.5,Math.PI);g.player.pitch=-0.02;});
await page.setViewportSize({width:390,height:844});
await shot('gate-lamp-pavement-edge-portrait');
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS',errors.length,errors.slice(0,5).join(' | '));
check('zero console errors',errors.length===0);
await browser.close();
