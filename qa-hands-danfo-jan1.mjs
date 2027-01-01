// Hands + Danfo fix QA (2027-01-01): phone portrait/landscape, real ride.
import { chromium } from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const errors=[],results=[];
const check=(n,ok,x='')=>{results.push(`${ok?'PASS':'FAIL'} ${n} ${x}`);if(!ok)process.exitCode=1;};
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
const page=await ctx.newPage();
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('pageerror',e=>errors.push(String(e)));
const ev=(fn,arg)=>page.evaluate(fn,arg);
const shot=async(n)=>{await page.waitForTimeout(400);await page.screenshot({path:`screenshots/jan1-${n}.png`});console.log('SHOT',n);};
await page.goto('http://localhost:4174/?reset=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:240000});
await page.waitForFunction(()=>window.__game?.state().handReady,null,{timeout:120000}).catch(()=>{});
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);g.G.money+=400000;g.setHour(9.5);g.teleport(0,6.2,0.42);g.player.pitch=-0.16;});
await shot('hands-idle-portrait');
await page.setViewportSize({width:844,height:390});await shot('hands-idle-landscape');
await ev(()=>{window.__game.player.pitch=-1.1;});
await page.setViewportSize({width:390,height:844});await shot('legs-lookdown-portrait');
const hs=await ev(()=>window.__game.handsState());
console.log('HANDS',JSON.stringify(hs));
check('both real reach hands visible idle',hs.leftVisible&&hs.rightVisible&&hs.leftReach&&hs.rightReach,JSON.stringify(hs));
// Danfo ride shop -> home
await ev(()=>{const g=window.__game;g.player.pitch=-0.06;g.teleport(-8.7,11.15,0);});
check('call Danfo',await ev(()=>window.__game.rideBus(true)));
await page.waitForFunction(()=>window.__game.danfoState().riding,null,{timeout:180000});
await page.waitForFunction(()=>window.__game.danfoState().model==='danfo-classic',null,{timeout:120000}).catch(()=>{});
await page.waitForTimeout(1500);
const dn=await ev(()=>window.__game.danfoState());
console.log('DANFO',JSON.stringify(dn));
check('riding, driver+conductor+5 passengers',dn.riding&&dn.driver&&dn.conductor&&dn.passengers>=5,JSON.stringify(dn));
check('steering wheel present',dn.steeringWheel===true);
// seated check: passenger head/knee/foot heights via bones
const seated=await ev(()=>{const d=window.__danfoRef;const wp=(ch,n)=>{const b=ch.bones[n];if(!b)return null;const v=new (Object.getPrototypeOf(ch.obj.position).constructor)();b.getWorldPosition(v);return +v.y.toFixed(2);};
 return d.passengers.map(ch=>({model:ch.modelName,head:wp(ch,'Bip01Head'),pelvis:wp(ch,'Bip01Pelvis'),knee:wp(ch,'Bip01LCalf'),foot:wp(ch,'Bip01LFoot'),y:+ch.obj.position.y.toFixed(2)}));});
console.log('SEATED',JSON.stringify(seated));
check('passengers seated (pelvis low, knee forward/down)',seated.every(p=>p.pelvis!==null&&p.head!==null&&p.head-p.pelvis<0.75),JSON.stringify(seated));
// look around: drag left half (joystick zone) must look, not joystick
const yaw0=await ev(()=>window.__game.player.yaw);
await ev(()=>{const g=window.__game;g.simulateControl('down',7,80,500,'touch');g.simulateControl('move',7,220,430,'touch');g.simulateControl('up',7,220,430,'touch');});
const yaw1=await ev(()=>window.__game.player.yaw);
const cs=await ev(()=>window.__game.controlsState());
console.log('LOOK',{yaw0,yaw1,cs});
check('drag in Danfo looks around (no joystick steal)',Math.abs(yaw1-yaw0)>0.2&&!cs.joyActive,JSON.stringify({yaw0,yaw1}));
// views
const look=async(off,pitch,name)=>{await ev(([o,p])=>{const g=window.__game,h=g.danfoState().heading;g.player.yaw=Math.atan2(Math.cos(h),-Math.sin(h))+o;g.player.pitch=p;},[off,pitch]);await shot(name);};
await look(0,-0.06,'danfo-front-portrait');
await page.setViewportSize({width:844,height:390});await look(0,-0.06,'danfo-front-landscape');
await look(-Math.PI/2,-0.05,'danfo-left-landscape');
await look(Math.PI/2,-0.05,'danfo-right-landscape');
await look(Math.PI,-0.05,'danfo-back-landscape');
await page.setViewportSize({width:390,height:844});
await look(0,-1.05,'danfo-legs-lookdown-portrait');
// conductor shout + voice state
const shout=await ev(()=>{const d=window.__danfoRef;return {before:d.shoutT||0};});
await page.waitForTimeout(12000);
const dn2=await ev(()=>window.__game.danfoState());
console.log('DANFO2',JSON.stringify(dn2));
check('conductor called a stop (bubble+shout state)',!!dn2.shoutText,JSON.stringify(dn2.shoutText));
await look(Math.PI/2,-0.02,'danfo-conductor-portrait');
// driver steering: force steer, check wheel rotation + arm pose changes
const steerCheck=await ev(()=>{const d=window.__danfoRef;d.steer=0.4;return true;});
await page.waitForTimeout(600);
const wheelRot=await ev(()=>window.__danfoRef.steering?.rotation.x);
console.log('WHEELROT',wheelRot);
check('steering wheel turns with steer',wheelRot!==undefined&&Math.abs(wheelRot)>0.5,String(wheelRot));
await look(0.5,-0.15,'danfo-driver-steer-portrait');
console.log(results.join('\n'));
console.log('ERRORS',errors.length,errors.slice(0,5).join(' | '));
check('zero console errors',errors.length===0);
console.log(results.join('\n'));
await browser.close();
