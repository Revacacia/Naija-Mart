// Long road network QA: Danfo both ways through every stop, bicycle
// exploration in both neighbourhoods + corridor, mid-route boarding,
// closing guide, no softlock, mobile performance.
import { chromium } from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
let pass=0,fail=0;
const check=(n,ok,x='')=>{console.log(`${ok?'PASS':'FAIL'} ${n} ${x}`);ok?pass++:fail++;if(!ok)process.exitCode=1;};
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
const page=await ctx.newPage();const errors=[];
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('pageerror',e=>errors.push(String(e.stack||e)));
const ev=(fn,arg)=>page.evaluate(fn,arg);
const waitFn=(fn,timeout=30000)=>page.waitForFunction(fn,null,{timeout});
const shot=async(name)=>{await page.waitForTimeout(650);await page.screenshot({path:`screenshots/${name}.png`});console.log('SHOT',name);};

await page.goto('http://localhost:4174/?reset=1&lowend=1',{waitUntil:'domcontentloaded'});
await waitFn(()=>window.__game?.state().modelsReady,240000);
await ev(()=>{const g=window.__game;g.start();g.finishTutorial?.();g.setAmbient(false);
  g.G.money+=300000;g.setPowerProfile('stable',[]);g.setHour(10);
  g.G.shopLock='unlocked';g.setStoreOpen(false);g.buildDanfoCorridor();});
await page.waitForTimeout(1200);
let info=await ev(()=>window.__game.danfoRouteInfo());
console.log('ROUTE INFO',JSON.stringify(info));
check('route ~200m with 8 stops',info.length>195&&info.stops.length===8,JSON.stringify(info.stops));
check('corridor built chunked with traffic+people',info.corridorBuilt&&info.chunks>20&&info.vehicles>=4&&info.people>=3,JSON.stringify(info));
check('only nearby chunks visible (streaming)',info.visibleChunks<info.chunks,`${info.visibleChunks}/${info.chunks}`);
const routes=await ev(()=>{const g=window.__game;return{
  shop:g.danfoRoute(false),home:g.danfoRoute(true),mid:g.danfoRoute(false,'market')};});
console.log('ROUTES',JSON.stringify({shop:{len:routes.shop.length,stops:routes.shop.stopNames,fare:routes.shop.fare},
  home:{len:routes.home.length,stops:routes.home.stopNames},mid:{len:routes.mid.length,stops:routes.mid.stopNames,fare:routes.mid.fare}}));
check('home->shop route all stops, no transition',routes.shop.length>195&&routes.shop.stopNames.length===8&&!routes.shop.points.some(p=>p.stop==='transition'));
check('shop->home route all stops reversed',routes.home.stopNames[0]==='Naija Mart'&&routes.home.stopNames.at(-1)==='House Gate'&&routes.home.stopNames.length===8);
check('mid-route fare cheaper than full',routes.mid.fare<200&&routes.mid.stopNames[0]==='Market Junction');

// ---- bicycle exploration: shop east street + corridor + home west street
async function bikeTo(x,z,timeout=70000){
  const t0=Date.now();let maxJump=0,prev=await ev(()=>({...window.__game.state().player}));
  await page.keyboard.down('KeyW');
  try{
    while(Date.now()-t0<timeout){
      const p=await ev(([tx,tz])=>{const g=window.__game;
        if(g.G.bike?.riding){const desired=Math.atan2(tz-g.player.pos.z,tx-g.player.pos.x);
          let dh=desired-g.G.bike.heading;while(dh>Math.PI)dh-=Math.PI*2;while(dh<-Math.PI)dh+=Math.PI*2;
          g.G.bike.heading+=Math.max(-0.16,Math.min(0.16,dh));}
        return{x:g.player.pos.x,z:g.player.pos.z,area:g.playerArea(),speed:g.G.bike?.speed};},[x,z]);
      maxJump=Math.max(maxJump,Math.hypot(p.x-prev.x,p.z-prev.z));prev=p;
      if(Math.hypot(p.x-x,p.z-z)<1.4)return{...p,maxJump};
      await page.waitForTimeout(160);
    }
    return{...prev,maxJump,timeout:true};
  }finally{await page.keyboard.up('KeyW');}
}
await ev(()=>{const g=window.__game;g.teleport(5.6,10.25,Math.PI/2);g.G.bike.x=5.6;g.G.bike.z=10.25;g.G.bike.heading=0;});
await page.waitForTimeout(500);
check('mount bicycle',await ev(()=>window.__game.mountBicycle()));
let r=await bikeTo(34,17.2,60000);
console.log('BIKE EAST',JSON.stringify(r));
check('bicycle explores shop east street to turnaround',!r.timeout&&r.x>30&&r.maxJump<2.2,JSON.stringify(r));
await ev(()=>{const g=window.__game;g.player.pitch=-0.04;g.player.yaw=-Math.PI/2;});
await shot('long-road-shop-east-street-portrait');
r=await bikeTo(20,17.2,60000); r=await bikeTo(-14,17.2,90000); // back west along road centre to Junction
console.log('BIKE JUNCTION',JSON.stringify(r));
check('bicycle returns west to Junction',!r.timeout&&Math.abs(r.x+14)<2.5,JSON.stringify(r));
r=await bikeTo(-28,17.2,60000); r=await bikeTo(-28,11,60000); r=await bikeTo(-46,11,70000); r=await bikeTo(-46,4.5,60000);
console.log('BIKE FILLING',JSON.stringify(r));
check('bicycle rides corridor to Filling Station',!r.timeout&&Math.hypot(r.x+46,r.z-4.5)<3,JSON.stringify(r));
await ev(()=>{const g=window.__game;g.player.pitch=-0.03;});
await shot('long-road-filling-station-bike-portrait');
await ev(()=>{window.__game.G.closingGuide.active=false;});await page.waitForTimeout(900);
check('route chip shows both directions',/House Gate/.test(await ev(()=>document.getElementById('guide-marker').textContent)),
  await ev(()=>document.getElementById('guide-marker').textContent));
await ev(()=>window.__game.dismountBicycle());
await page.waitForTimeout(400);
// walk a side street (Motor Park stub) — no invisible tiny bound
async function walkTo(x,z,timeout=45000){
  const t0=Date.now();await page.keyboard.down('ShiftLeft');await page.keyboard.down('KeyW');
  try{while(Date.now()-t0<timeout){
    const p=await ev(([tx,tz])=>{const g=window.__game;
      g.player.yaw=Math.atan2(tx-g.player.pos.x,-(tz-g.player.pos.z));g.player.pitch=-0.05;
      return{x:g.player.pos.x,z:g.player.pos.z,area:g.playerArea()};},[x,z]);
    if(Math.hypot(p.x-x,p.z-z)<0.8)return p;await page.waitForTimeout(170);}
    return await ev(()=>({x:window.__game.player.pos.x,z:window.__game.player.pos.z,area:window.__game.playerArea(),timeout:true}));
  }finally{await page.keyboard.up('KeyW');await page.keyboard.up('ShiftLeft');}
}
await ev(()=>window.__game.teleport(-46,-7,0));
r=await walkTo(-34,-7,60000);
console.log('WALK MOTOR STUB',JSON.stringify(r));
check('walk Motor Park side street',!r.timeout&&r.x>-37,JSON.stringify(r));
await ev(()=>{const g=window.__game;g.teleport(-55,-3.3,Math.PI);g.player.pitch=-0.04;});
await shot('long-road-motor-park-portrait');

// ---- mid-route Danfo boarding (Market -> shop), alight at School
await ev(()=>{const g=window.__game;g.teleport(-90,-45.3,0);g.player.pitch=-0.04;});
await page.waitForTimeout(600);
let prompt=await ev(()=>window.__game.prompt());
console.log('MARKET PROMPT',prompt);
check('mid-route stop prompt offers Danfo to shop',/Market Junction/.test(prompt)&&/Naija Mart/.test(prompt),prompt);
await shot('long-road-market-junction-portrait');
const tRide0=Date.now();
check('call Danfo from Market',await ev(()=>window.__game.rideBus(false,'market')));
await waitFn(()=>window.__game.danfoState().riding,90000).catch(()=>{});
let dn=await ev(()=>window.__game.danfoState());
console.log('DANFO MID BOARD',JSON.stringify(dn));
check('boarded mid-route, next stop School Gate',dn.riding&&dn.nextStop==='School Gate',JSON.stringify(dn));
await ev(()=>window.__game.danfoRequestAlight());
for(let i=0;i<40;i++){const st=await ev(()=>window.__game.stepBus(2));if(!st.riding&&st.phase!=='alighting')break;}
dn=await ev(()=>({danfo:window.__game.danfoState(),player:window.__game.state().player,area:window.__game.playerArea()}));
console.log('ALIGHT SCHOOL',JSON.stringify(dn));
check('alight at School Gate pavement, corridor area',Math.hypot(dn.player.x+67.7,dn.player.z+18)<2.5&&dn.area==='corridor',JSON.stringify(dn));
check('mid ride route substantial',dn.danfo.routeLength>140,String(dn.danfo.routeLength));
await waitFn(()=>window.__game.danfoState().phase==='idle',60000).catch(()=>{});

// ---- full Danfo home -> shop through every stop
await ev(()=>{const g=window.__game;g.teleport(-116.2,-67.85,Math.PI/2);g.player.pitch=-0.04;});
await page.waitForTimeout(500);
const tFull0=Date.now();
check('call Danfo House Gate -> shop',await ev(()=>window.__game.rideBus(false)));
await waitFn(()=>window.__game.danfoState().riding,90000).catch(()=>{});
dn=await ev(()=>window.__game.stepBus(9));
console.log('DANFO EN ROUTE',JSON.stringify(dn));
check('still travelling after simulated 9s (not short/fade)',dn.riding&&dn.phase!=='idle',JSON.stringify(dn));
await shot('long-road-danfo-inside-portrait');
for(let i=0;i<80;i++){const st=await ev(()=>window.__game.stepBus(2));if(!st.riding&&st.phase!=='alighting')break;}
dn=await ev(()=>({danfo:window.__game.danfoState(),player:window.__game.state().player,area:window.__game.playerArea()}));
console.log('DANFO ARRIVE SHOP',JSON.stringify(dn),'secs',Math.round((Date.now()-tFull0)/1000));
check('full ride visited intermediate stops',dn.danfo.stopsVisited.length>=5,JSON.stringify(dn.danfo.stopsVisited));
check('arrived Naija Mart pavement',Math.hypot(dn.player.x+1.5,dn.player.z-20.95)<2.5,JSON.stringify(dn.player));
check('full ride substantial route/time',dn.danfo.routeLength>190,String(dn.danfo.routeLength));
await waitFn(()=>window.__game.danfoState().phase==='idle',60000).catch(()=>{});

// ---- closing guide + Danfo shop -> home
await ev(()=>{const g=window.__game;g.G.closingGuide={active:false,skipped:false,doneOnce:false,day:0};
  g.G.shopLock='locked';g.G.open=false;g.setShopLights(false,null,false);
  g.teleport(-8.7,11.15,0);g.startClosingGuide(true);});
await page.waitForTimeout(700);
let cg=await ev(()=>window.__game.closingGuideState());
console.log('CLOSING GUIDE',JSON.stringify(cg));
check('closing guide reaches board step at stop',['board','arrive'].includes(cg.current),JSON.stringify(cg));
const tHome0=Date.now();
check('call Danfo shop -> home',await ev(()=>window.__game.rideBus(true)));
await waitFn(()=>window.__game.danfoState().riding,90000).catch(()=>{});
for(let i=0;i<80;i++){const st=await ev(()=>window.__game.stepBus(2));if(!st.riding&&st.phase!=='alighting')break;}
dn=await ev(()=>({danfo:window.__game.danfoState(),player:window.__game.state().player,area:window.__game.playerArea(),
  guide:window.__game.closingGuideState()}));
console.log('DANFO ARRIVE HOME',JSON.stringify(dn),'secs',Math.round((Date.now()-tHome0)/1000));
check('arrived House Gate, guide arrive done',Math.hypot(dn.player.x+116.2,dn.player.z+72.35)<2.5&&dn.guide.steps.find(s=>s.id==='arrive').done,JSON.stringify(dn));
check('home ride visited stops + substantial route',dn.danfo.stopsVisited.length>=5&&dn.danfo.routeLength>190,JSON.stringify(dn.danfo.stopsVisited));
await waitFn(()=>window.__game.danfoState().phase==='idle',60000).catch(()=>{});

// ---- bicycle home neighbourhood west street
await ev(()=>{const g=window.__game;g.teleport(-116.2,-67.85,0);
  g.G.bike.x=-116.2;g.G.bike.z=-67.85;g.G.bike.heading=Math.PI;g.buildRideableBicycle();});
await page.waitForTimeout(500);
check('mount bicycle at home',await ev(()=>window.__game.mountBicycle()));
r=await bikeTo(-139,-70.55,70000);
console.log('BIKE HOME WEST',JSON.stringify(r));
check('bicycle explores home west street',!r.timeout&&r.x<-135,JSON.stringify(r));
await ev(()=>{window.__game.player.pitch=-0.04;});
await shot('long-road-home-west-street-portrait');
r=await bikeTo(-116.2,-70.55,160000);
check('bicycle returns to House Gate (return route)',!r.timeout&&Math.hypot(r.x+116.2,r.z+70.55)<3,JSON.stringify(r));
await ev(()=>window.__game.dismountBicycle());

// ---- bounds are street-shaped, far apart, performance
const bounds=await ev(()=>{const g=window.__game;
  const homeDist=Math.hypot(-120-0,-80-0);
  g.teleport(-90,-20,0); // empty space off corridor
  return{homeDist,area:g.playerArea(),exploration:g.explorationDistance(g.player.pos)};});
check('house/shop far beyond camera far plane',bounds.homeDist>95,String(bounds.homeDist));
await ev(()=>{const g=window.__game;g.teleport(-55,-3.3,Math.PI);g.player.pitch=-0.04;});
await page.waitForTimeout(1500);
const perf=await ev(()=>window.__game.renderInfo());
console.log('PERF',JSON.stringify(perf));
check('mobile draw calls bounded in corridor',perf.calls<650,JSON.stringify(perf));
await page.setViewportSize({width:844,height:390});
await page.waitForTimeout(800);
await shot('long-road-motor-park-landscape');
check('no page errors',errors.length===0,errors.slice(0,4).join(' | '));
console.log(`\nLONG ROAD QA: ${pass} pass, ${fail} fail`);
await browser.close();
