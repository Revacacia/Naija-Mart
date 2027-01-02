import { chromium } from 'playwright-core';
import fs from 'fs';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const OUT='screenshots/jan2-smart-people'; fs.mkdirSync(OUT,{recursive:true});
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage(); const errors=[],log=[];
let pass=0,fail=0;
const check=(n,ok,x='')=>{console.log(`${ok?'PASS':'FAIL'} ${n} ${x}`);log.push({n,ok,x:String(x)});ok?pass++:fail++;if(!ok)process.exitCode=1;};
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
page.on('pageerror',e=>errors.push(String(e)));
const ev=(f,a)=>page.evaluate(f,a);
page.setDefaultTimeout(90000);
const tap=async(sel)=>{try{await page.tap(sel,{timeout:20000});}catch{await ev((q)=>document.querySelector(q)?.click(),sel);}};
const shot=async n=>{await page.screenshot({path:`${OUT}/${n}.png`});console.log('shot',n);};
await page.goto(process.env.QA_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
await ev(()=>localStorage.clear()); await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000}).catch(()=>console.log('models timeout'));
const ftue0=Date.now();
await shot('00-title-ftue-portrait');
const titleTag=await ev(()=>document.getElementById('title-tag').textContent);
console.log('FTUE title',titleTag);
check('FTUE hook rent+bonus on title',/Rent due Day 5/.test(titleTag)&&/₦500/.test(titleTag));
await tap('#btn-play'); await page.waitForTimeout(2000);
const tut1=await ev(()=>({title:document.getElementById('tutorial-title').textContent,text:document.getElementById('tutorial-text').textContent,btn:document.getElementById('tutorial-next').textContent,hidden:document.getElementById('tutorial').classList.contains('hidden')}));
console.log('FTUE tutorial1',JSON.stringify(tut1),'ms',Date.now()-ftue0);
check('FTUE tutorial hook first card',!tut1.hidden&&/Rent Day 5/.test(tut1.title));
await tap('#tutorial-next'); await page.waitForTimeout(700);
const tut2=await ev(()=>({title:document.getElementById('tutorial-title').textContent,btn:document.getElementById('tutorial-next').textContent}));
check('FTUE step2 DO AM',tut2.btn.includes('DO AM'),JSON.stringify(tut2));
await tap('#tutorial-next'); await page.waitForTimeout(900);
const panel=await ev(()=>({title:document.getElementById('panel-title')?.textContent,open:!document.getElementById('panel')?.classList.contains('hidden')}));
console.log('FTUE panel after DO AM',JSON.stringify(panel),'taps=3 ms',Date.now()-ftue0);
check('FTUE DO AM opens Build panel in 3 taps',panel.open&&/build/i.test(panel.title||''));
await shot('00b-ftue-build-panel-portrait');
await ev(()=>window.__game.closePanel());
const setup=await ev(()=>{
  const g=window.__game; g.finishTutorial(); g.setAmbient(false); g.setHour(10);
  g.G.money+=300000;
  g.buyFurniture('checkout'); g.setPlacement(5.4,4.6,0); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-3,0,0); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(1.5,0,0); g.confirmPlacement();
  for(const pid of ['rice','noodles','milk','bread','cola','soap']) { g.stockProduct('shelf',pid,20); }
  g.setStoreOpen(true); g.G.open=true;
  const hire=(role)=>{const c=g.staffState().candidates.find(c=>c.preferred===role); return g.hireCandidate(c.id,role,'full');};
  const sec=hire('security'), cash=hire('cashier'), stock=hire('stocker');
  g.G.staff.roster.forEach(r=>{r.absenceCheckedDay=g.G.day; delete r.absentDay;}); g.G.dayT=60; // seeded: morning, no random absence in QA
  return {sec:sec?.name,cash:cash?.name,stock:stock?.name,money:g.G.money,day:g.G.day};
});
console.log('SETUP',JSON.stringify(setup));
check('staff hired security/cashier/stocker',!!(setup.sec&&setup.cash&&setup.stock));
await page.waitForFunction(()=>window.__game.staffState().actors.length>=3,null,{timeout:120000}).catch(()=>{});
await page.waitForTimeout(3000);
// spawn one of each archetype
const spawned=await ev(()=>{
  const g=window.__game; const out=[];
  for(const role of ['planner','browser','bargain','hurried','social','cautious']){
    const c=g.spawnCustomer(['rice','noodles'],{force:true,role});
    out.push(c?{role:c.role,speed:+c.walkSpeed.toFixed(2),patience:Math.round(c.patienceMax)}:null);
  }
  return out;
});
console.log('SPAWNED',JSON.stringify(spawned));
check('six archetypes spawned',spawned.every(Boolean)&&new Set(spawned.map(s=>s.role)).size===6);
check('hurried faster than browser',spawned[3].speed>spawned[1].speed,`${spawned[3].speed} vs ${spawned[1].speed}`);
await ev(()=>window.__game.teleport(0,6.5,Math.PI));
await page.waitForTimeout(6000);
await shot('01-smart-customers-portrait');
let smart=await ev(()=>window.__game.smartPeopleState());
console.log('SMART1',JSON.stringify(smart));
check('smart state customers+roles',smart.customers.length>=4&&smart.customers.every(c=>c.role));
check('staff leader exists',!!smart.leader,JSON.stringify(smart.leader));
check('offscreen ticked',smart.offscreen.ticks>=1,JSON.stringify(smart.offscreen));
const ajian=await ev(()=>window.__game.ajianState());
console.log('AJIAN',JSON.stringify(ajian));
check('Ajian clips loaded walk/carry/lift both rigs',ajian.ready&&ajian.clips.customer.walk&&ajian.clips.customer.carry&&ajian.clips.customer.lift&&ajian.clips.staff.walk&&ajian.clips.staff.carry&&ajian.clips.staff.lift);
check('Ajian walk speed authored ~1.17',Math.abs(ajian.clips.customer.walk.speed-1.17)<0.25,String(ajian.clips.customer.walk.speed));
const clipUse=await ev(()=>window.__game.G.customers.map(c=>c.ajianClip));
console.log('AJIAN clipUse customers',JSON.stringify(clipUse));
check('Ajian clip applied to moving customers',clipUse.some(c=>c==='walk'||c==='carry'||c==='lift'),JSON.stringify(clipUse));
// suspicion: force a browsing customer suspicious -> security follow
const susp=await ev(()=>{
  const g=window.__game; const c=g.G.customers.find(c=>!['leaving','gone'].includes(c.state));
  if(!c) return null; c.state='browsing'; c.suspicion=60; c.suspicionStage='follow'; return c.name;
});
await page.waitForTimeout(4000);
smart=await ev(()=>window.__game.smartPeopleState());
console.log('SMART2 suspicion',susp,JSON.stringify(smart.security),JSON.stringify(smart.customers.map(c=>[c.name,c.suspicion,c.suspicionStage])));
check('security follows/watching suspicious',smart.security.some(s=>/watch|follow|investigat/i.test((s.task||'')+(s.label||''))),JSON.stringify(smart.security));
await shot('02-security-watch-portrait');
// disturbance investigation
await ev(()=>{const g=window.__game; for(const c of g.G.customers){c.suspicion=0;c.suspicionStage='unaware';} g.reportDisturbance(0,2,'slip');});
await page.waitForTimeout(5000);
smart=await ev(()=>window.__game.smartPeopleState());
console.log('SMART3 disturbance',JSON.stringify(smart.security),JSON.stringify(smart.disturbances));
check('security investigates disturbance',smart.security.some(s=>/investigat/i.test((s.task||'')+(s.label||'')))||smart.disturbances.length===0,JSON.stringify(smart.security));
await shot('03-investigation-portrait');
// bubbles visible?
const bubbles=await ev(()=>[...document.querySelectorAll('#bubbles .bubble')].filter(b=>b.style.display!=='none'&&b.textContent).map(b=>b.textContent));
console.log('BUBBLES',JSON.stringify(bubbles));
// landscape + Maryland preserve + hands
const boss=await ev(()=>window.__game.openBossChoice());
await page.waitForTimeout(800); await shot('04b-boss-choice-portrait');
const bossTxt=await ev(()=>document.getElementById('panel-body').textContent);
check('boss choice offers 3 tradeoff picks',boss.length===3&&/Boss Choice/.test(bossTxt)&&/LATER/.test(bossTxt),JSON.stringify(boss));
const picked=await ev((id)=>window.__game.pickBossPerk(id),boss[0]);
const bossState=await ev(()=>window.__game.bossChoice());
check('boss perk picked+owned',picked&&bossState.owned.includes(boss[0]),JSON.stringify(bossState));
const districts=await ev(()=>window.__game.districts());
check('districts live+planned registry',districts.filter(d=>d.status==='live').length===2&&districts.filter(d=>d.status==='planned').length===3,JSON.stringify(districts));
const dbg=await ev(()=>{window.__game.debugStats(true);return window.__game.saveIntegrity();});
await page.waitForTimeout(900);
const dbgTxt=await ev(()=>[...document.body.children].map(e=>e.textContent).find(x=>/FPS/.test(x||''))||'');
check('debug stats hidden-toggle shows FPS',/FPS/.test(dbgTxt),dbgTxt);
await ev(()=>window.__game.debugStats(false));
console.log('SAVEINTEGRITY',JSON.stringify(dbg));
const feel=await ev(()=>window.__game.movementFeel());
console.log('FEEL',JSON.stringify(feel));
await page.setViewportSize({width:844,height:390}); await page.waitForTimeout(800);
await ev(()=>window.__game.teleport(0,6.5,Math.PI)); await page.waitForTimeout(1500);
await shot('04-smart-landscape');
await ev(()=>window.__game.teleport(138,38,0)); await page.waitForTimeout(1800);
await shot('05-maryland-landscape-preserved');
const mary=await ev(()=>({player:window.__game.state().player,street:document.getElementById('street-name').textContent,hands:window.__game.handsState()}));
console.log('MARYLAND',JSON.stringify(mary));
check('Maryland preserved',mary.player.x>120);
check('hands visible',mary.hands.leftVisible&&mary.hands.rightVisible);
// save reload preserve money/day
const before=await ev(()=>{window.__game.G.money=123456; return {money:window.__game.G.money,day:window.__game.G.day};});
await page.waitForTimeout(3500); // autosave
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000}).catch(()=>{});
const after=await ev(()=>({money:window.__game.G.money,day:window.__game.G.day}));
console.log('SAVE',JSON.stringify({before,after}));
check('save preserved money/day (+first-hour bonus ok)',after.money>=before.money&&after.money-before.money<=2000&&after.day===before.day,JSON.stringify({before,after}));
check('zero console errors',errors.length===0,errors.slice(0,3).join(' | '));
fs.writeFileSync(`${OUT}/qa-log.json`,JSON.stringify({log,errors,setup,spawned,smart},null,2));
console.log(`RESULT ${pass} PASS ${fail} FAIL errors=${errors.length}`);
await browser.close();
