import { chromium } from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const page=await browser.newPage({viewport:{width:1100,height:700}});
page.on('pageerror',e=>console.log('ERR',String(e)));
await page.goto('http://localhost:4174/?reset=1');
await page.waitForFunction(()=>window.__game?.state().modelsReady,null,{timeout:120000});
await page.evaluate(()=>{const g=window.__game;g.start();g.setAmbient(false);g.orderStock('noodles');g.orderStock('garri');g.fastForwardDelivery();});
for(let i=0;i<40;i++){
  await page.waitForTimeout(500);
  const st=await page.evaluate(()=>({d:window.__game.state().delivery,h:window.__game.handPositions()}));
  console.log(JSON.stringify(st));
  if(st.h?.carrying && st.d.personState==='toPad'){
    await page.evaluate(()=>{const g=window.__game;const h=g.handPositions();g.teleport(h.pos.x-3.2,h.pos.z+0.4,1.35);g.player.pitch=-0.08;});
    await page.waitForTimeout(350);
    console.log('SHOT',JSON.stringify(await page.evaluate(()=>window.__game.handPositions())));
    await page.screenshot({path:'screenshots/delivery-carry-side.png'});
    break;
  }
  await page.evaluate(()=>window.__game.fastForwardDelivery());
}
await browser.close();
