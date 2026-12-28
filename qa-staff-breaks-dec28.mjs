// Staff break policy QA (Shem 2026-12-28): agree before hiring,
// staggered slots, no break while customers wait unless cover/approval.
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
await page.goto('http://localhost:4174/?reset=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
const setup=await ev(()=>{
  const g=window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); g.setHour(10);
  g.G.money+=200000; g.buyFurniture('checkout'); g.setPlacement(5.4,4.6,0); g.confirmPlacement();
  g.setBreakPolicy('player');
  const cands=g.staffState().candidates.filter(c=>c.preferred==='cashier');
  const a=g.hireCandidate(cands[0].id,'cashier','full');
  g.setBreakPolicy('staggered');
  const c2=g.staffState().candidates.find(c=>c.preferred==='cashier');
  const b=g.hireCandidate(c2.id,'cashier','full');
  return {a:{id:a.id,policy:a.breakPolicy,slot:a.breakSlotMin},b:{id:b.id,policy:b.breakPolicy,slot:b.breakSlotMin},
    roster:g.staffState().roster};
});
console.log('SETUP',JSON.stringify(setup));
check('policy agreed at hire recorded',setup.a.policy==='player'&&setup.b.policy==='staggered');
check('staggered slots differ',setup.a.slot!==setup.b.slot,`${setup.a.slot} vs ${setup.b.slot}`);
check('break times in staffState',setup.roster.every(r=>r.breakAt>=13&&r.breakPolicy));
// wait actors working
await page.waitForFunction(()=>window.__game.staffState().actors.length>=2,null,{timeout:120000}).catch(()=>{});
await ev(()=>{const g=window.__game;g.setHour(13.2);g.G.open=true;});
await page.waitForTimeout(1500);
let dA=await ev((id)=>window.__game.staffBreakDecision(id),setup.a.id);
console.log('A player-policy decision',JSON.stringify(dA));
check('player policy blocks unapproved break',dA&&dA.due&&!dA.allowed&&/approval/.test(dA.reason));
// customers waiting, no cover scenario for B: make A on break state via approval+wait, then B blocked staggered
await ev((id)=>window.__game.approveStaffBreak(id),setup.a.id);
dA=await ev((id)=>window.__game.staffBreakDecision(id),setup.a.id);
check('player approval allows break',dA.allowed===true||dA.approved===true,JSON.stringify(dA));
await page.waitForTimeout(2500);
const st1=await ev(()=>window.__game.staffState());
console.log('ACTORS',JSON.stringify(st1.actors));
check('approved staff on break',st1.actors.some(a=>a.state==='break'));
let dB=await ev((id)=>window.__game.staffBreakDecision(id),setup.b.id);
console.log('B decision while A break',JSON.stringify(dB));
check('staggered: second break blocked',dB&&!dB.allowed);
// customers waiting without cover: force A back working, remove cover by B alone cashier? both cashiers cover each other.
// Simulate waiting + no cover by checking decision logic with queue and A state break (no cover for B is staggered anyway).
dB=await ev((id)=>{const g=window.__game;g.setHour(14);g.G.checkout={};const d=g.staffBreakDecision(id);g.G.checkout=null;return d;},setup.b.id);
check('customers waiting counted',dB.waiting>=1&&!dB.allowed,JSON.stringify(dB));
// staff panel shows policy + agreement
await ev(()=>{document.querySelector('[data-app="staff"]')?.click();});
await page.waitForTimeout(800);
const panelText=await ev(()=>document.body.innerText);
check('panel break policy agree-before-hiring',/Break policy — agree before hiring/.test(panelText));
await page.screenshot({path:'screenshots/staff-break-policy-portrait.png'});
console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS',errors.length,errors.slice(0,5).join(' | '));
check('zero console errors',errors.length===0);
await browser.close();
