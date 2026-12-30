// Verify Dec30 first-time fixes: fresh portrait, real taps.
import { chromium } from 'playwright-core'; import fs from 'fs';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const OUT='screenshots/firsttime-dec30'; fs.mkdirSync(OUT,{recursive:true});
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage(); const errors=[]; let pass=0,fail=0;
const check=(n,ok,extra='')=>{console.log((ok?'PASS':'FAIL'),n,extra);ok?pass++:fail++;};
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push(String(e)));
const ev=(f,a)=>page.evaluate(f,a);
await page.goto('http://localhost:4174/',{waitUntil:'domcontentloaded'});
await page.waitForTimeout(3000);
await page.screenshot({path:`${OUT}/40-title-fixed.png`});
const title=await ev(()=>{const card=document.getElementById('title-card').getBoundingClientRect();
 const rot=document.getElementById('btn-rotate-title').getBoundingClientRect();
 const play=document.getElementById('btn-play').getBoundingClientRect();
 return{cardBottom:card.bottom,rotBottom:rot.bottom,rotTop:rot.top,vh:innerHeight,playH:play.height,playText:document.getElementById('btn-play').textContent.trim()}});
console.log('title',title);
check('title card fits viewport',title.cardBottom<=title.vh+1);
check('ENTER one line (h<64)',title.playH<64,'h='+title.playH);
await ev(()=>document.getElementById('btn-play').click()); await page.waitForTimeout(1800);
await page.screenshot({path:`${OUT}/41-spawn-fixed.png`});
const hud=await ev(()=>{const r=id=>{const e=document.getElementById(id);if(!e)return null;const b=e.getBoundingClientRect();return{top:b.top,bottom:b.bottom,left:b.left,right:b.right,vis:getComputedStyle(e).visibility,hidden:e.classList.contains('hidden')}};
 return{tutorial:r('tutorial'),objective:r('objective'),prompt:r('prompt'),gta:r('gta-hud'),health:r('health-wrap'),
  promptText:document.getElementById('prompt').textContent.trim(),
  tutorialStep:document.getElementById('tutorial-step').textContent,
  bodyClass:document.body.className}});
console.log('hud',JSON.stringify(hud));
check('tutorial 1/8',hud.tutorialStep==='1/8',hud.tutorialStep);
check('objective hidden during tutorial',hud.objective.vis==='hidden');
check('prompt uses hand not E',!/\bE\b/.test(hud.promptText)&&hud.promptText.includes('✋'),hud.promptText);
check('tutorial clear of minimap/health',hud.tutorial.bottom<hud.gta.top,`tutBottom=${hud.tutorial.bottom} gtaTop=${hud.gta.top}`);
check('prompt clear of health bar',hud.prompt.bottom<hud.health.top||hud.prompt.top>hud.health.bottom,`prompt=${hud.prompt.top}-${hud.prompt.bottom} health=${hud.health.top}-${hud.health.bottom}`);
const mm=await ev(()=>{const t=document.getElementById('minimap-toggle').getBoundingClientRect();
 const m=document.getElementById('minimap').getBoundingClientRect();
 return{t:{l:t.left,r:t.right,t:t.top,b:t.bottom},m:{l:m.left,r:m.right,t:m.top,b:m.bottom}}});
console.log('minimap',mm);
check('minimap toggle inside minimap',mm.t.l>=mm.m.l&&mm.t.r<=mm.m.r+1&&mm.t.t>=mm.m.t&&mm.t.b<=mm.m.b+1);
// skip tutorial, phone dock labels + build locked
await ev(()=>document.getElementById('tutorial-skip').click()); await page.waitForTimeout(600);
await ev(()=>document.getElementById('btn-menu').click()); await page.waitForTimeout(900);
await page.screenshot({path:`${OUT}/42-phone-dock-fixed.png`});
const dock=await ev(()=>[...document.querySelectorAll('#phone-dock .phone-app')].map(b=>b.textContent.trim()));
console.log('dock',dock);
check('dock labelled',dock.join('|').includes('End Day')&&dock.join('|').includes('Order'));
await ev(()=>document.querySelector('.phone-app[data-app="build"]').click()); await page.waitForTimeout(900);
await page.screenshot({path:`${OUT}/43-build-locked-fixed.png`});
const locked=await ev(()=>[...document.querySelectorAll('#panel .pbtn.locked')].map(b=>({text:b.textContent.trim(),bg:getComputedStyle(b).backgroundColor})));
console.log('locked',locked);
check('locked buttons grey with price',locked.length>0&&locked.every(b=>b.text.includes('₦')&&!b.bg.includes('22, 163, 74')));
// tap a locked button: layout must not break (button text unchanged)
const before=locked[0]?.text;
await ev(()=>document.querySelector('#panel .pbtn.locked').click()); await page.waitForTimeout(700);
const after=await ev(()=>document.querySelector('#panel .pbtn.locked').textContent.trim());
check('locked tap keeps button text',before===after,before+' -> '+after);
await page.screenshot({path:`${OUT}/44-build-locked-tapped.png`});
check('zero console errors',errors.length===0,errors.slice(0,3).join(';'));
console.log(`RESULT ${pass} PASS / ${fail} FAIL`);
await browser.close();
