import { chromium } from 'playwright-core'; import fs from 'fs';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const OUT='screenshots/jan2-lock-cue'; fs.mkdirSync(OUT,{recursive:true});
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
let pass=0,fail=0;const errors=[];
const check=(n,ok,x='')=>{console.log(`${ok?'PASS':'FAIL'} ${n} ${x}`);ok?pass++:fail++;if(!ok)process.exitCode=1;};
async function newPage(vp){
  const ctx=await browser.newContext({viewport:vp,deviceScaleFactor:2,hasTouch:true,isMobile:true});
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('http://127.0.0.1:4176/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>localStorage.clear()); await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000}).catch(()=>console.log('models timeout'));
  await page.evaluate(()=>document.getElementById('btn-play').click()); await page.waitForTimeout(1800);
  await page.evaluate(()=>{const g=window.__game;g.finishTutorial();g.setAmbient(false);g.setHour(20);});
  await page.waitForTimeout(600);
  return {ctx,page};
}
const cue=page=>page.evaluate(()=>{const el=document.getElementById('lock-cue');const r=el.getBoundingClientRect();
  return {...window.__game.lockCueState(),hidden:el.classList.contains('hidden'),text:el.textContent,
    bg:getComputedStyle(el).backgroundColor,rect:{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)},
    prompt:document.getElementById('prompt').textContent,promptHidden:document.getElementById('prompt').classList.contains('hidden')};});
const shot=async(page,n)=>{await page.waitForTimeout(700);await page.screenshot({path:`${OUT}/${n}.png`});console.log('shot',n);};

// PORTRAIT: open shop near shutter -> green LOCK SHOP cue (the missing one)
let {ctx,page}=await newPage({width:390,height:844});
await page.evaluate(()=>{const g=window.__game;g.G.open=true;g.G.shopLock='unlocked';g.teleport(0.8,10.4,0);g.player.pitch=-0.05;});
await page.waitForTimeout(500); let c=await cue(page); console.log('PORTRAIT unlocked',JSON.stringify(c));
check('portrait cue visible unlocked near shutter',c.visible&&!c.hidden&&/LOCK SHOP/.test(c.text),c.text);
check('cue is green',/rgb\(22, 163, 74\)/.test(c.bg),c.bg);
check('cue on-screen portrait',c.rect.y>0&&c.rect.y+c.rect.h<=844&&c.rect.w>120,JSON.stringify(c.rect));
await shot(page,'01-lock-cue-portrait-unlocked');
// tap cue -> closing, cue becomes pull shutter
await page.tap('#lock-cue'); await page.waitForTimeout(600);
let st=await page.evaluate(()=>window.__game.shopLockState()); c=await cue(page);
console.log('after tap',JSON.stringify(st),JSON.stringify(c));
check('tap LOCK SHOP starts closing',st.phase==='closing',st.phase);
check('cue now pull shutter / customers',/SHUTTER|customer/.test(c.text),c.text);
await shot(page,'02-lock-cue-portrait-closing');
// force shutterDown -> PADLOCK cue, tap -> locking -> locked -> UNLOCK cue
await page.evaluate(()=>{const g=window.__game;g.G.customers.length=0;g.G.shopLock='shutterDown';g.teleport(0.8,10.4,0);});
await page.waitForTimeout(500); c=await cue(page); console.log('shutterDown',JSON.stringify(c));
check('padlock cue',/PADLOCK SHOP/.test(c.text)&&!c.hidden,c.text);
await shot(page,'03-lock-cue-portrait-padlock');
await page.tap('#lock-cue'); await page.waitForTimeout(400);
st=await page.evaluate(()=>window.__game.shopLockState());
check('tap padlock -> locking',st.phase==='locking',st.phase);
await page.evaluate(()=>{window.__game.G.shopLock='locked';}); await page.waitForTimeout(500); c=await cue(page);
check('unlock cue when locked outside',/UNLOCK SHOP/.test(c.text)&&!c.hidden,c.text);
await shot(page,'04-lock-cue-portrait-locked');
// far away -> cue hidden
await page.evaluate(()=>{window.__game.teleport(0,0,0);}); await page.waitForTimeout(500); c=await cue(page);
check('cue hidden far from shutter',c.hidden&&!c.visible,JSON.stringify(c.rect));
await ctx.close();

// LANDSCAPE
({ctx,page}=await newPage({width:844,height:390}));
await page.evaluate(()=>{const g=window.__game;g.G.open=true;g.G.shopLock='unlocked';g.teleport(0.8,10.4,0);g.player.pitch=-0.05;});
await page.waitForTimeout(500); c=await cue(page); console.log('LANDSCAPE unlocked',JSON.stringify(c));
check('landscape cue visible',c.visible&&!c.hidden&&/LOCK SHOP/.test(c.text),c.text);
check('cue on-screen landscape',c.rect.y>0&&c.rect.y+c.rect.h<=390,JSON.stringify(c.rect));
await shot(page,'05-lock-cue-landscape-unlocked');
await page.evaluate(()=>{const g=window.__game;g.G.shopLock='shutterDown';g.teleport(0.8,6.6,Math.PI);g.player.pitch=0;});
await page.waitForTimeout(500); c=await cue(page);
check('inside latch padlock cue landscape',/PADLOCK/.test(c.text)&&!c.hidden,c.text+' prompt='+c.prompt);
await shot(page,'06-lock-cue-landscape-inside-padlock');
await ctx.close();
console.log(`RESULT ${pass} PASS ${fail} FAIL`); console.log('ERRORS',errors.length,errors.slice(0,5));
check('zero errors',errors.length===0);
fs.writeFileSync(`${OUT}/qa-log.json`,JSON.stringify({pass,fail,errors},null,2));
await browser.close();
