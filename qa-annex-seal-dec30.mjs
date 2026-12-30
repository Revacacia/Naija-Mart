// QA Dec30: expansion sealed outside, deeper space, no banners.
import { chromium } from 'playwright-core'; import fs from 'fs';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const OUT='screenshots/annex-seal-dec30'; fs.mkdirSync(OUT,{recursive:true});
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage(); const errors=[]; let pass=0,fail=0;
const ok=(n,c,x='')=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n,x);};
page.on('pageerror',e=>errors.push(String(e)));
const ev=(f,a)=>page.evaluate(f,a);
await page.goto(process.env.QA_URL||'http://localhost:4174/',{waitUntil:'domcontentloaded'});
await ev(()=>localStorage.clear()); await page.reload({waitUntil:'domcontentloaded'});
// ENTER live immediately, before models ready
const immediate=await ev(()=>!document.getElementById('btn-play').disabled);
ok('ENTER STORE enabled immediately',immediate);
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:120000});
await ev(()=>{window.__game.G.assets.expanded=true;window.__game.applyAssets();document.getElementById('btn-play').click();});
await page.waitForTimeout(1200);
await ev(()=>document.getElementById('tutorial-skip')?.click());
await page.waitForTimeout(600);
// placement valid deep in new annex space, invalid beyond back wall
const deep=await ev(()=>window.__game.placementValid('shelf',-6,-15.8,0));
const beyond=await ev(()=>window.__game.placementValid('shelf',-6,-17.6,0));
ok('shelf placement valid in deeper annex',deep===true);
ok('placement refused beyond back wall',beyond===false);
// walk to deep annex, no wall blocking
await ev(()=>window.__game.teleport(0,-15.5,0)); await page.waitForTimeout(1500);
await page.screenshot({path:OUT+'/inside-deep.png'});
const pos=await ev(()=>({x:window.__game.player.pos.x,z:window.__game.player.pos.z}));
ok('player stands in deep annex',pos.z<-15,JSON.stringify(pos));
// outside behind: sealed wall, screenshot
await ev(()=>window.__game.teleport(6,-22,Math.PI)); await page.waitForTimeout(1800);
console.log('outside pos',await ev(()=>({x:window.__game.player.pos.x,z:window.__game.player.pos.z,yaw:window.__game.player.yaw})));
await page.screenshot({path:OUT+'/outside-back.png'});
await ev(()=>window.__game.teleport(-16,-13,Math.PI/2)); await page.waitForTimeout(1500);
console.log('side pos',await ev(()=>({x:window.__game.player.pos.x,z:window.__game.player.pos.z,yaw:window.__game.player.yaw,pitch:window.__game.player.pitch})));
await page.screenshot({path:OUT+'/outside-side.png'});
// inside looking at back wall: no banners (visual check via screenshot)
await ev(()=>window.__game.teleport(0,-9,0)); await page.waitForTimeout(1800);
await page.screenshot({path:OUT+'/inside-backwall.png'});
ok('no page errors',errors.length===0,errors.slice(0,2).join('|'));
console.log(`\n${pass} PASS / ${fail} FAIL`);
await browser.close(); process.exit(fail?1:0);
