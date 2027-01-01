import { chromium } from 'playwright-core';
import fs from 'fs';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const OUT='screenshots/jan1-maryland'; fs.mkdirSync(OUT,{recursive:true});
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
const page=await ctx.newPage(); const errors=[],log=[];
const L=(k,v)=>{log.push({k,v});console.log(k,typeof v==='string'?v:JSON.stringify(v));};
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
page.on('pageerror',e=>errors.push(String(e)));
const shot=async n=>{await page.screenshot({path:`${OUT}/${n}.png`});L('shot',n);};
const ev=(f,a)=>page.evaluate(f,a);
await page.goto(process.env.QA_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
await page.evaluate(()=>localStorage.clear()); await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:180000}).catch(()=>L('models','timeout'));
await page.tap('#btn-play'); await page.waitForTimeout(2500);
await shot('01-enter-hands-hud');
L('hudFirstMinute',await ev(()=>({objectiveHidden:document.getElementById('objective').classList.contains('hidden'),
 tutorialHidden:document.getElementById('tutorial').classList.contains('hidden'),
 openClass:document.getElementById('btn-open').className,openText:document.getElementById('btn-open').textContent,
 health:document.getElementById('health-wrap').textContent.trim()})));
await ev(()=>window.__game.finishTutorial()); await page.waitForTimeout(600);
// shop east pavement -> Maryland prompt
await ev(()=>{window.__game.teleport(-1.5,20.95,Math.PI);}); await page.waitForTimeout(1200);
L('shopEastPrompt',await ev(()=>window.__game.state().prompt));
await shot('02-shop-eastbound-maryland-prompt');
// ride to mall, fast-forward in steps, screenshot mid-ride
L('graph',await ev(()=>window.__danfoGraph()));
L('colliderGrid',await ev(()=>window.__colliderGrid()));
await ev(()=>window.__game.rideBus(false,'shop','mall'));
for(let i=0;i<16;i++){await ev(()=>window.__game.stepBus(10));await page.waitForTimeout(120);
 const d=await ev(()=>window.__game.danfoState()); if(d.riding&&i===6){await page.waitForTimeout(800);await shot('03-riding-maryland-portrait');
  L('ridingControls',await ev(()=>({joy:getComputedStyle(document.getElementById('joystick')).display,
   run:getComputedStyle(document.getElementById('btn-sprint')).display,
   guideHidden:document.getElementById('guide-marker').classList.contains('hidden'),
   prompt:document.getElementById('prompt').textContent.trim()}))); }
 if(!d.riding&&!d.boarding&&i>3){L('arrivedMall',d);break;} }
await page.waitForTimeout(1500); await shot('04-maryland-mall-arrival');
L('mallState',await ev(()=>({player:window.__game.state().player,prompt:window.__game.state().prompt,
 street:document.getElementById('street-name').textContent,danfo:window.__game.danfoState()})));
// walk into mall (teleport to entrance then inside for view)
await ev(()=>window.__game.teleport(138,38,0)); await page.waitForTimeout(1200); await shot('05-mall-front');
await ev(()=>window.__game.teleport(138,29,0)); await page.waitForTimeout(1200); await shot('06-mall-inside');
L('mallPrompt',await ev(()=>window.__game.state().prompt));
// Maryland junction + bridge + market + night
await ev(()=>window.__game.teleport(110,21,0)); await page.waitForTimeout(1200); await shot('07-maryland-junction');
await ev(()=>window.__game.teleport(76,47,Math.PI)); await page.waitForTimeout(1000); await shot('08-maryland-market');
await ev(()=>{window.__game.setHour(20.5);window.__game.teleport(100,21,Math.PI/2);}); await page.waitForTimeout(1500);
await shot('09-maryland-night-lights'); L('streetLights',await ev(()=>window.__streetLights().pool));
await ev(()=>window.__game.setHour(10));
// minimap city zoom
await ev(()=>window.__game.teleport(80,21,Math.PI/2)); await page.waitForTimeout(800);
await page.tap('#minimap-toggle').catch(()=>ev(()=>document.getElementById('minimap-toggle').click()));
await page.waitForTimeout(900); await shot('10-minimap-city-zoom');
// walk corridor segment (real joystick-less: teleport steps + collision check)
L('walkCorridor',await ev(()=>{const out=[];for(const x of[20,40,60,80,100,118]){window.__game.teleport(x,21,Math.PI/2);out.push([x,window.__game.state().player]);}return out;}));
// ride back mall -> shop
await ev(()=>{window.__game.teleport(138,38.25,0);}); await page.waitForTimeout(800);
L('mallWestPrompt',await ev(()=>window.__game.state().prompt));
await ev(()=>window.__game.rideBus(true,'mall','shop'));
for(let i=0;i<16;i++){await ev(()=>window.__game.stepBus(10));await page.waitForTimeout(100);
 const d=await ev(()=>window.__game.danfoState()); if(!d.riding&&!d.boarding&&i>3){L('backAtShop',d);break;}}
await page.waitForTimeout(1200); await shot('11-back-at-mart');
// checkout regression: buy terminal+shelf via hooks if available, screenshot counter
L('checkoutHooks',await ev(()=>Object.keys(window.__game).filter(k=>/buy|stock|open|spawn/i.test(k))));
// landscape Maryland
await page.setViewportSize({width:844,height:390}); await page.waitForTimeout(600);
await ev(()=>window.__game.teleport(138,38,0)); await page.waitForTimeout(1200); await shot('12-mall-landscape');
await ev(()=>window.__game.teleport(0,4,Math.PI)); await page.waitForTimeout(1000); await shot('13-shop-street-landscape-hands');
L('fpsSample',await ev(()=>new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<3000)requestAnimationFrame(f);else r({frames:n,fps:+(n/3).toFixed(1),note:'headless swiftshader, not phone'});};requestAnimationFrame(f);})));
L('errors',errors.slice(0,10));
fs.writeFileSync(`${OUT}/qa-log.json`,JSON.stringify({log,errors},null,2));
await browser.close(); console.log('DONE errors',errors.length);
