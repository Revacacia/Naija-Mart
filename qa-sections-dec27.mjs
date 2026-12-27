// Sections partition QA: no hanging signs, wall boards/floor zones,
// hero shelves stocked+price tags, screenshots per section.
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
  return h['hero-gondola']&&h['hero-display-shelves']&&h['hero-shelf']&&h['hero-checkout-desk']&&h['hero-cash-register'];},
  null,{timeout:240000}).catch(()=>{});
const hero=await ev(()=>window.__heroAssets());
console.log('SECTIONS',JSON.stringify(hero.sections),'hanging',hero.hangingSigns);
console.log('STOCKED',JSON.stringify(Object.fromEntries(Object.entries(hero.placed).map(([k,v])=>[k,v.stocked||0]))));
check('5 sections partitioned',hero.sections?.length===5);
check('no hanging signs',hero.hangingSigns===0);
for(const id of ['foodstuff','drinks-milk','bread-snacks','household','checkout'])
  check(`section ${id}`,hero.sections.some(s=>s.id===id&&!s.hanging));
for(const k of ['hero-gondola','hero-display-shelves','hero-shelf'])
  check(`stocked ${k}`,(hero.placed[k]?.stocked||0)>=15,String(hero.placed[k]?.stocked));
check('checkout machine placed',!!hero.placed['hero-cash-register']&&!!hero.placed['hero-checkout-desk']);
// foodstuff west gondola
await ev(()=>{const g=window.__game;g.teleport(-6.6,-5.4,-Math.PI/2);g.player.pitch=-0.02;});
await shot('section-foodstuff-landscape');
await page.setViewportSize({width:390,height:844});await shot('section-foodstuff-portrait');
await page.setViewportSize({width:844,height:390});
// freezer drinks & milk north wall
await ev(()=>{const g=window.__game;g.teleport(-2,-3.4,0);g.player.pitch=-0.02;});
await shot('section-freezer-drinks-milk-landscape');
// bread & snacks east display
await ev(()=>{const g=window.__game;g.teleport(7.4,-6.2,Math.PI/2);g.player.pitch=-0.02;});
await shot('section-bread-snacks-landscape');
// household shelf_01 west
await ev(()=>{const g=window.__game;g.teleport(-7.4,-0.9,-Math.PI/2);g.player.pitch=-0.02;});
await shot('section-household-landscape');
// checkout board + machine east
await ev(()=>{const g=window.__game;g.teleport(7.2,1.6,Math.PI/2);g.player.pitch=-0.06;});
await shot('section-checkout-landscape');
await page.setViewportSize({width:390,height:844});await shot('section-checkout-portrait');
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS',errors.length,errors.slice(0,5).join(' | '));
check('zero console errors',errors.length===0);
await browser.close();
