// Furniture crates + real truck/van + direct approach + terminal-only
// checkout + broom/parker + realistic shelf/carton + low-end QA.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const errors = [], results = [];
const check = (name, ok, extra = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!ok) process.exitCode = 1; };
const page = await browser.newPage({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://localhost:4174/?reset=1&lowend=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });
await page.waitForFunction(() => window.__game.vehicleState().allModels, null, { timeout: 180000 });
await page.evaluate(() => { window.__game.start(); window.__game.finishTutorial(); window.__game.setAmbient(false); window.__game.G.money = 300000; });
await page.waitForTimeout(600);

let r = await page.evaluate(() => window.__game.vehicleState());
check('real truck GLB attached, 4 wheels', r.truckReal && r.truckWheels === 4, JSON.stringify(r));

// --- furniture delivered like goods: order terminal -> truck -> wooden crate
r = await page.evaluate(() => { const g = window.__game; const ok = g.orderFurniture('checkout'); g.fastForwardDelivery();
  return { ok, placing: g.state().placing, furniture: g.state().furniture.length, delivery: g.state().delivery }; });
check('buying furniture does NOT instant-place; truck ordered', r.ok && !r.placing && r.furniture === 0 && r.delivery.count >= 1, JSON.stringify(r));
await page.waitForFunction(() => window.__game.state().crates.length === 1 && !window.__game.state().crates[0].delivering, null, { timeout: 120000 });
r = await page.evaluate(() => window.__game.state().crates[0]);
check('big wooden crate delivered to outside stock', r.type === 'checkout', JSON.stringify(r));
await page.evaluate((c) => { const g=window.__game; g.teleport(c.x - 3.2, c.z - 2.6, Math.atan2(3.2, -2.6)); g.player.pitch = -0.18; }, r);
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/furniture-crate-delivered.png' });

// carry crate in (heavy), drop, pick back, set up myself inside
r = await page.evaluate(() => { const g = window.__game; const c = g.state().crates[0];
  g.teleport(c.x, c.z + 1.6, 3.14); g.interact();
  const carrying = g.state().carryingCrate;
  g.dropCarried(); const dropped = g.state().crates.length;
  const c2 = g.state().crates[0]; g.teleport(c2.x, c2.z + 1.6, 3.14); g.interact();
  g.teleport(0, 3, 0); const prompt = g.prompt(); g.interact();
  return { carrying, dropped, prompt, placing: g.state().placing }; });
check('carry crate, drop/pick back, E inside = set up yourself', r.carrying === 'checkout' && r.dropped === 1 && /Set up/.test(r.prompt) && r.placing === 'checkout', JSON.stringify(r));
await page.evaluate(() => { const g = window.__game; g.setPlacement(5.4, 4.6, 0); g.confirmPlacement();
  g.orderFurniture('shelf'); g.fastForwardDelivery(); });
await page.waitForFunction(() => window.__game.state().crates.some((c) => c.type === 'shelf' && !c.delivering), null, { timeout: 120000 });
r = await page.evaluate(() => { const g = window.__game; const c = g.state().crates.find((x) => x.type === 'shelf');
  g.teleport(c.x, c.z + 1.6, 3.14); g.interact(); g.teleport(-2, 2, 0); g.interact();
  g.setPlacement(-3, -2, 0); const inst = g.confirmPlacement();
  return { placed: !!inst, furniture: g.state().furniture.map((f) => f.type) }; });
check('shelf crate carried in + set up', r.placed && r.furniture.includes('shelf'), JSON.stringify(r));
await page.evaluate(() => { window.__game.teleport(-3, 1.6, 0); window.__game.player.pitch = -0.08; });
await page.waitForTimeout(600);
await page.screenshot({ path: 'screenshots/shelf-realistic-gondola.png' });

// carton realism: order noodles, screenshot delivered carton
await page.evaluate(() => { const g = window.__game; g.orderStock('noodles'); g.fastForwardDelivery(); });
await page.waitForFunction(() => window.__game.state().boxes.length >= 1 && window.__game.state().delivery.phase === 'idle', null, { timeout: 120000 });
r = await page.evaluate(() => { const g = window.__game; const b = g.state().boxDetails[0];
  g.teleport(b.x - 1.6, b.z - 1.8, Math.atan2(1.6,-1.8)); g.player.pitch = -0.3; return b; });
await page.waitForTimeout(600);
await page.screenshot({ path: 'screenshots/carton-realistic.png' });
check('realistic carton delivered', !!r, JSON.stringify(r));

// --- terminal-only checkout
r = await page.evaluate(async () => { const g = window.__game;
  // stock noodles quickly via carry
  const b = g.state().boxDetails[0]; g.teleport(b.x, b.z + 1.3, 3.14); g.interact();
  const f = g.frontOf('shelf'); g.teleport(f.x, f.z, 3.14); g.interact();
  g.setStoreOpen(true); g.forcePay('pos'); g.setCustSpeed(6); g.spawnCustomer(['noodles']); g.teleport(8,-6,0);
  return {stock:g.state().stock, carrying:g.state().carrying, customers:g.state().customers}; });
console.log('DEBUG stock', JSON.stringify(r));
await page.waitForFunction(() => window.__game.state().queue >= 1 || window.__game.G.customers.some(c=>c.state==='queue'), null, { timeout: 90000 }).catch(async(e)=>{console.log('DEBUG queue fail', JSON.stringify(await page.evaluate(()=>({s:window.__game.state(),cust:window.__game.G.customers.map(c=>({state:c.state,basket:c.basket,pos:[c.pos.x,c.pos.z]}))}))));throw e;});
r = await page.evaluate(() => { const g = window.__game; g.teleport(-8, -6, 0);
  const lockFar = g.enterCheckoutLock(); const prompt = g.prompt();
  const sp = g.servePos(); g.teleport(sp.x, sp.z, 3.14); const lockNear = g.enterCheckoutLock();
  return { lockFar, lockNear, prompt }; });
check('checkout lock refused away from terminal, allowed at terminal', r.lockFar === false && r.lockNear === true, JSON.stringify(r));
await page.waitForFunction(() => window.__game.G.checkout?.phase === 'scan', null, { timeout: 90000 });
r = await page.evaluate(() => { const g = window.__game; g.exitCheckoutLock(); g.teleport(-8, -6, 0);
  const scanFar = g.scanItem(0); const scanned = g.G.checkout.scanned;
  const sp = g.servePos(); g.teleport(sp.x, sp.z, 3.14); g.enterCheckoutLock();
  const scanNear = g.scanItem(0);
  return { scanFar, scanned, scanNear }; });
check('scan refused away from terminal, works at terminal', r.scanFar === false && r.scanned === 0 && r.scanNear === true, JSON.stringify(r));
await page.waitForFunction(() => !document.querySelector('#pay').classList.contains('hidden'), null, { timeout: 30000 });
await page.evaluate(() => document.querySelector('#pay-ok').click());
await page.waitForFunction(() => !window.__game.G.checkout, null, { timeout: 30000 });

// --- broom + parker trash
r = await page.evaluate(() => { const g = window.__game; g.teleport(0, 2, 0);
  g.spawnTrash(0, 0.6, 'dust'); g.spawnTrash(0.8, 0.6, 'wrapper');
  g.teleport(0, 1.9, 3.14); const prompt = g.prompt(); g.interact(); g.interact();
  return { prompt, trash: g.trashState() }; });
check('dust swept into parker (2 sweeps, carried)', /parker/.test(r.prompt) && r.trash.carry >= 1, JSON.stringify(r));
await page.evaluate(() => { const g = window.__game; g.teleport(0.8, 1.9, 3.14); g.interact(); g.player.pitch = -0.45; });
await page.waitForTimeout(250);
await page.screenshot({ path: 'screenshots/broom-parker-sweep.png' });

// --- loan shark approaches player directly, face to interact
r = await page.evaluate(() => { const g = window.__game; g.teleport(-6, -4, 0); g.ringLoanShark(0); g.fastForwardLoanVisit();
  return g.loanVisitState(); });
await page.waitForTimeout(1200);
r = await page.evaluate(() => { const g = window.__game; const st = g.loanVisitState();
  const dx = st.sharkPos.x - g.state().player.x, dz = st.sharkPos.z - g.state().player.z;
  g.player.yaw = Math.atan2(dx, -dz) + Math.PI; // face away
  const awayPrompt = g.prompt();
  g.player.yaw = Math.atan2(dx, -dz); // face shark
  const facePrompt = g.prompt();
  return { ...st, dist: +Math.hypot(dx, dz).toFixed(2), awayPrompt, facePrompt, van: g.vehicleState() }; });
check('shark came to player (not office), face-gated interact', r.phase === 'waiting' && r.dist < 2.2 && /turn face/.test(r.awayPrompt) && /E.*talk\/sign/.test(r.facePrompt), JSON.stringify(r));
check('real mini van GLB attached, 4 wheels', r.van.vanReal && r.van.vanWheels === 4, JSON.stringify(r.van));
await page.evaluate(() => { const g = window.__game;
  g.teleport(-1.5, 9.8, Math.atan2(6.1, -4.1)); g.player.pitch = -0.05; });
await page.waitForTimeout(600);
await page.screenshot({ path: 'screenshots/shark-van-real.png' });
await page.evaluate(() => window.__game.cancelLoanVisit());
await page.waitForTimeout(500);

// --- landlord approaches player directly
r = await page.evaluate(() => { const g = window.__game; g.G.rent.owed = 25000; g.teleport(6, -5, 0); g.spawnLandlord(); return g.landlordState(); });
await page.waitForFunction(() => { const g = window.__game; const l = g.landlordState(); if (!l) return false;
  const p = g.state().player; return Math.hypot(l.x - p.x, l.z - p.z) < 2.0; }, null, { timeout: 60000 });
r = await page.evaluate(() => { const g = window.__game; const l = g.landlordState(); const p = g.state().player;
  const dx = l.x - p.x, dz = l.z - p.z;
  g.player.yaw = Math.atan2(dx, -dz) + Math.PI; const awayPrompt = g.prompt();
  g.player.yaw = Math.atan2(dx, -dz); const facePrompt = g.prompt();
  return { l, dist: +Math.hypot(dx, dz).toFixed(2), awayPrompt, facePrompt }; });
check('landlord came to player, face-gated interact', r.dist < 2.0 && /turn face/.test(r.awayPrompt) && /Landlord.*E/.test(r.facePrompt), JSON.stringify(r));

// --- low-end profile
r = await page.evaluate(() => window.__game.renderInfo());
check('low-end: pixelRatio<=0.85, shadows off, quality>=3', r.lowEnd && r.pixelRatio <= 0.86 && r.shadow === 0 && r.qualityLevel >= 3, JSON.stringify(r));
check('zero console errors', errors.length === 0, errors.slice(0, 5).join(' | '));
console.log(results.join('\n'));
await browser.close();
