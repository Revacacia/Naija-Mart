// Staff upright/uniform + transport cost QA.
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
await page.evaluate(() => localStorage.clear());
await page.goto('http://localhost:4174/?lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await page.waitForFunction(() => window.__allModelsReady, null, {timeout:240000});
await page.click('#btn-play'); await page.waitForTimeout(1000);
const R=[]; const ok=(n,c,x='')=>{R.push(!!c);console.log(c?'PASS':'FAIL',n,x);};

// transport fares + bicycle
let tr = await page.evaluate(() => { const g=window.__game; g.G.money=100000; g.G.life.event='none'; g.G.life.weather='clear';
  const short=g.danfoFareFor(0,1), full=g.danfoFareFor(0,7), mid=g.danfoFareFor(2,7);
  g.G.life.event='fuel'; const fuel=g.danfoFareFor(0,7); g.G.life.event='none';
  const before=g.G.money; const bought=g.buyBicycle(); const spent=before-g.G.money;
  g.G.bike.condition=20; const repaired=g.repairBicycle();
  return {short,full,mid,fuel,bought,spent,repaired,state:g.bikeState()}; });
ok('Danfo distance fares 200/500, fuel hike', tr.short===200&&tr.full===500&&tr.mid>200&&tr.fuel===600, JSON.stringify(tr));
ok('bicycle buy 15000 + repair restores', tr.bought&&tr.spent===15000&&tr.repaired&&tr.state.condition===100, JSON.stringify(tr.state));

// hire 4 roles, force both models via variants
let hired = await page.evaluate(() => { const g=window.__game; g.G.money=300000; g.setAmbient(false);
  g.buyFurniture('checkout'); g.setPlacement(7,4.2,0); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-3.4,-1.2,0); g.confirmPlacement();
  g.setHour(10); g.G.shopLock='unlocked'; g.setStoreOpen(true);
  const roles=['cashier','stocker','cleaner','security']; const out=[];
  for (let i=0;i<4;i++){ const c=g.G.staff.candidates[0]; c.variant=i; c.role=roles[i]; c.preferred=roles[i]; c.shift='full';
    const rec=g.hireCandidate(c.id, roles[i], 'full'); if(rec) rec.absenceCheckedDay=g.G.day; out.push(!!rec); }
  return out; });
await page.waitForFunction(() => window.__game.staffActors().length===4, null, {timeout:120000}); await page.waitForTimeout(800);
let info = await page.evaluate(() => window.__game.staffUprightInfo());
console.log('UPRIGHT', JSON.stringify(info));
ok('4 staff actors both models', info.length===4 && new Set(info.map(i=>i.staffModel)).size===2, info.map(i=>i.role+'/'+i.staffModel).join(','));
ok('all upright: height>1.4, head>pelvis>foot, grounded', info.every(i=>i.height>1.4&&i.height>i.width&&i.headY>i.pelvisY&&i.pelvisY>i.footY&&i.minY>-0.15&&i.minY<0.25), JSON.stringify(info.map(i=>[i.height,i.minY,i.headY,i.footY])));
// line them up facing camera for screenshot (walking/working poses continue)
await page.evaluate(() => { const g=window.__game;
  g.staffActors().forEach((a,i)=>{ a.pos.set(-3+i*2,0,1.2); a.path=[]; a.obj.rotation.y=0; a.faceTarget=0; a.state='working'; });
  g.finishTutorial(); g.teleport(0,7.6,0); g.player.pitch=-0.1; });
await page.waitForTimeout(1800);
info = await page.evaluate(() => window.__game.staffUprightInfo());
ok('still upright working', info.every(i=>i.height>1.4&&i.headY>1.3), JSON.stringify(info.map(i=>i.height)));
await page.screenshot({ path:'screenshots/staff-upright-uniforms-portrait.png' });
// walking: send to posts, sample mid-walk
await page.evaluate(() => { const g=window.__game; g.staffActors().forEach((a,i)=>{ a.pos.set(-6+i*3,0,6); a.path=[{x:-6+i*3,z:-2}]; a.state='arriving'; }); g.teleport(0,7.5,0); });
await page.waitForTimeout(1600);
info = await page.evaluate(() => window.__game.staffUprightInfo());
ok('still upright walking', info.every(i=>i.height>1.35&&i.headY>i.pelvisY), JSON.stringify(info.map(i=>[i.role,i.height,i.headY])));
await page.screenshot({ path:'screenshots/staff-upright-walking.png' });
let uni = await page.evaluate(() => window.__game.staffUniformInfo());
ok('uniforms present all roles', uni.length===4&&uni.every(u=>u.uniformMeshes>=10), JSON.stringify(uni.map(u=>[u.role,u.uniformMeshes])));
ok('zero page errors', errors.length===0, errors.join(' | '));
console.log(`\n${R.filter(Boolean).length}/${R.length} pass`);
await browser.close(); process.exit(R.every(Boolean)?0:1);
