import { chromium } from 'playwright-core';
import fs from 'fs';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const OUT='screenshots/jan1-hands'; fs.mkdirSync(OUT,{recursive:true});
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage(); const errors=[],log=[];
const L=(k,v)=>{log.push({k,v});console.log(k,JSON.stringify(v));};
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
page.on('pageerror',e=>errors.push(String(e)));
const shot=async n=>{await page.screenshot({path:`${OUT}/${n}.png`});L('shot',n);};
const ev=(f,a)=>page.evaluate(f,a);
await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
await ev(()=>localStorage.clear()); await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:180000});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial();g.setAmbient(false);});
await page.waitForFunction(()=>window.__handReady,null,{timeout:120000}).catch(()=>L('hand','timeout'));
await page.waitForTimeout(1500);
L('handReady',await ev(()=>window.__game.state().handReady));
await shot('01-idle-portrait');
await ev(()=>window.__game.teleport(0,14,Math.PI/2)); await page.waitForTimeout(1000); await shot('02-street-portrait');
// crate carry (QA state set)
await ev(()=>{window.__game.G.carryingCrate='shelf';}); await page.waitForTimeout(900); await shot('03-crate-portrait');
await ev(()=>{window.__game.G.carryingCrate=null;});
// checkout placed + stand
await ev(()=>window.__game.buyFurniture('checkout')); await page.waitForTimeout(700);
await ev(()=>{const g=window.__game;g.setPlacement(0,4,0);g.confirmPlacement();}); await page.waitForTimeout(900);
await ev(()=>window.__game.teleport(0,1.2,Math.PI)); await page.waitForTimeout(1000); await shot('04-checkout-portrait');
L('checkoutPrompt',await ev(()=>window.__game.state().prompt));
// house parlour TV + bedroom poster
await ev(()=>window.__game.teleport(-117.2,-82.2,0)); await page.waitForTimeout(1100); await shot('05-house-parlour-portrait');
await ev(()=>window.__game.teleport(-121.95,-82.65,-0.72)); await page.waitForTimeout(1100); await shot('06-house-bed-portrait');
// mall front
await ev(()=>window.__game.teleport(138,44,0)); await page.waitForTimeout(1100); await shot('07-mall-front-portrait');
// Danfo
await ev(()=>window.__game.teleport(-1.5,20.95,Math.PI)); await page.waitForTimeout(700);
await ev(()=>window.__game.rideBus(false,'shop','mall'));
for(let i=0;i<16;i++){await ev(()=>window.__game.stepBus(6));await page.waitForTimeout(120);
 const d=await ev(()=>window.__game.danfoState()); if(d.riding){await page.waitForTimeout(900);await shot('08-danfo-portrait');break;}}
// landscape
await page.setViewportSize({width:844,height:390}); await page.waitForTimeout(700);
await ev(()=>window.__game.teleport(0,14,Math.PI/2)); await page.waitForTimeout(1000); await shot('09-street-landscape');
await ev(()=>{window.__game.G.carryingCrate='shelf';}); await page.waitForTimeout(800); await shot('10-crate-landscape');
await ev(()=>{window.__game.G.carryingCrate=null;});
await ev(()=>window.__game.teleport(-117.2,-82.2,0)); await page.waitForTimeout(1000); await shot('11-house-landscape');
await ev(()=>window.__game.teleport(138,44,0)); await page.waitForTimeout(1000); await shot('12-mall-landscape');
// save reload preserve
await ev(()=>window.__game.saveGame()); await page.waitForTimeout(500);
const pre=await ev(()=>{const s=window.__game.state();return{cash:s.money,day:s.day,furniture:s.furniture.length};});
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state(),null,{timeout:120000}).catch(()=>{});
await ev(()=>window.__game.start()).catch(()=>{}); await page.waitForTimeout(2000);
L('saveReload',{pre,post:await ev(()=>{const s=window.__game.state();return{cash:s.money,day:s.day,furniture:s.furniture.length};})});
L('errors',errors.slice(0,10));
fs.writeFileSync(`${OUT}/qa-log2.json`,JSON.stringify({log,errors},null,2));
await browser.close(); console.log('DONE errors',errors.length);
