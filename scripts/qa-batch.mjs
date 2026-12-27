// QA for dust/water tools, radio channels/speakers, customer pathing/
// patience/slip, closing shutter+padlock, landlord leave + rent lock.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'fs';
const OUT = process.env.QA_OUT || '/tmp/naija-qa';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
await page.goto('http://localhost:4174/?reset=1');
await page.waitForFunction(() => window.__game && window.__modelsReady, null, { timeout: 60000 });
const R = {};
const ev = (fn, arg) => page.evaluate(fn, arg);
const shot = async (name) => { await page.waitForTimeout(350); await page.screenshot({ path: `${OUT}/${name}.png` }); };

await ev(() => {
  const g = window.__game; g.start(); g.finishTutorial();
  g.G.money = 900000; g.setAmbient(false);
  g.buyFurniture('checkout'); g.setPlacement(6.5, 5.2, Math.PI); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-3, 0, 0); g.confirmPlacement();
  g.buyFurniture('fridge'); g.setPlacement(-8, -6.8, 0); g.confirmPlacement();
  g.orderStock('noodles'); g.orderStock('milk'); g.fastForwardDelivery();
  g.cancelPlacement(false);
  const shelf=g.G.furniture.find(f=>f.type==='shelf');
  if(shelf)shelf.rows[0]={product:'noodles',qty:10};
  const fridge=g.G.furniture.find(f=>f.type==='fridge');
  if(fridge)fridge.rows[0]={product:'milk',qty:10};
});
await page.waitForTimeout(1500);
await ev(() => {
  const g = window.__game;
  // stock directly via boxes teleport+interact is slow; use takeFromInst inverse not available.
  g.teleport(8.5, 11, 0);
});
R.setup = await ev(() => window.__game.state());

// ---- dust / water visuals + tools ----
await ev(() => {
  const g = window.__game;
  g.spawnTrash(-1.2, 3.4, 'dust');
  g.spawnTrash(1.6, 3.4, 'water');
  g.spawnTrash(0.2, 4.6, 'wrapper');
  g.teleport(0.2, 6.4, 0); g.player.pitch = -0.55;
});
await shot('01-dust-water');
R.trash = await ev(() => window.__game.trashState());
// broom on dust
await ev(() => { const g = window.__game; g.teleport(-1.2, 4.6, 0); g.player.pitch = -0.6; });
R.dustPrompt = await ev(() => window.__game.prompt());
await ev(() => window.__game.interact());
await page.waitForTimeout(250);
R.dustTool = await ev(() => window.__game.trashState());
await shot('02-broom-dust');
await ev(() => window.__game.interact()); // second sweep -> parker carry
R.afterDust = await ev(() => window.__game.trashState());
// mop on water
await ev(() => { const g = window.__game; g.teleport(1.6, 4.6, 0); g.player.pitch = -0.6; });
R.waterPrompt = await ev(() => window.__game.prompt());
await ev(() => window.__game.interact());
await page.waitForTimeout(250);
R.waterTool = await ev(() => window.__game.trashState());
await shot('03-mop-water');
await ev(() => window.__game.interact());
R.afterWater = await ev(() => window.__game.trashState());
// hand-parker wrapper
await ev(() => { const g = window.__game; g.teleport(0.2, 5.6, 0); g.player.pitch = -0.6; });
R.wrapperPrompt = await ev(() => window.__game.prompt());
await ev(() => window.__game.interact());
await page.waitForTimeout(250);
R.wrapperTool = await ev(() => window.__game.trashState());
await shot('04-hand-parker');

// ---- radio + speakers ----
await ev(() => { const g = window.__game; g.buyAsset('radio'); g.teleport(6, 1.6, Math.PI / 2); g.player.pitch = 0; });
await page.waitForTimeout(2500);
R.radio1 = await ev(() => window.__game.radioInfo());
await shot('05-radio-speakers');
await ev(() => window.__game.changeRadioChannel(1));
await page.waitForTimeout(1800);
R.radio2 = await ev(() => window.__game.radioInfo());
await ev(() => window.__game.changeRadioChannel(1));
await page.waitForTimeout(1800);
R.radio3 = await ev(() => window.__game.radioInfo());
// speaker free placement to front pavement
R.speakerPlace = await ev(() => {
  const g = window.__game;
  const started = g.startSpeakerPlacement(0);
  const validFront = g.setPlacement(-6, 11.5, 0.4);
  const confirmed = g.confirmPlacement();
  return { started, validFront, confirmed, info: g.radioInfo() };
});
await ev(() => { const g = window.__game; g.teleport(-6, 13.2, 0); g.player.pitch = -0.15; });
await page.waitForTimeout(600);
R.radioNearSpeaker = await ev(() => window.__game.radioInfo());
await shot('06-speaker-front');

// ---- customers: door cluster collision + exit despawn ----
await ev(() => {
  const g = window.__game;
  g.setStoreOpen(true);
  for (let i = 0; i < 6; i++) g.spawnCustomer(['noodles']);
  g.teleport(0.8, 7.2, Math.PI); g.player.pitch = 0;
});
await page.waitForTimeout(6000);
R.cluster = await ev(() => ({ customers: window.__game.customerStates(), gaps: window.__game.bodyGaps ? window.__game.bodyGaps() : null }));
await shot('07-door-cluster');
await ev(() => window.__game.sendHomeAll());
await page.waitForTimeout(14000);
R.afterSendHome = await ev(() => window.__game.customerStates());
await shot('08-after-exit');

// ---- patience / request / slip ----
R.patience = await ev(() => {
  const g = window.__game;
  const out = [];
  for (let i = 0; i < 8; i++) { g.spawnCustomer(['noodles']); }
  return g.customerStates().map(c => ({ temperament: c.temperament, patienceMax: c.patienceMax, requestId: c.requestId }));
});
await ev(() => window.__game.sendHomeAll());
await page.waitForTimeout(3000);
// slip: puddle in walkway, send customer through
await ev(() => {
  const g = window.__game;
  g.G.trash.length = 0;
  g.spawnTrash(0.8, 5.2, 'water');
  g.spawnCustomer(['noodles']);
  g.teleport(-3, 5.2, Math.PI / 2); g.player.pitch = -0.2;
});
await page.waitForTimeout(9000);
R.slip = await ev(() => window.__game.customerStates());
await shot('09-slip-check');
await ev(() => window.__game.sendHomeAll());
await page.waitForTimeout(4000);

// ---- landlord leave after extension + pay ----
R.landlord = await ev(() => {
  const g = window.__game;
  g.G.rent.owed = 25000; g.G.rent.nextDay = g.G.day; g.G.rent.extensions = 0;
  g.spawnLandlord();
  return g.landlordState();
});
await page.waitForTimeout(2500);
await ev(() => window.__game.rentExtension());
await page.waitForTimeout(9000);
R.landlordAfterExt = await ev(() => window.__game.landlordState());
await ev(() => { const g = window.__game; g.G.money = 500000; g.spawnLandlord(); });
await page.waitForTimeout(1500);
await ev(() => window.__game.payRent());
await page.waitForTimeout(9000);
R.landlordAfterPay = await ev(() => window.__game.landlordState());

// ---- closing simulation ----
await ev(() => {
  const g = window.__game;
  g.G.customers.length = 0;
  if (!g.state().open) g.setStoreOpen(true);
  g.teleport(0.8, 10.6, 0); g.player.pitch = -0.08;
});
await ev(() => window.__game.setStoreOpen(false));
R.closePhase1 = await ev(() => window.__game.shopLockState());
await page.waitForTimeout(800);
await ev(() => window.__game.advanceShopLock()); // pull shutter
await page.waitForTimeout(1400);
await shot('10-shutter-lowering');
await page.waitForTimeout(2200);
R.closePhase2 = await ev(() => window.__game.shopLockState());
await ev(() => window.__game.advanceShopLock()); // padlock key
await page.waitForTimeout(900);
await shot('11-padlock-key');
await page.waitForTimeout(1600);
R.closePhase3 = await ev(() => window.__game.shopLockState());
await shot('12-shop-locked');
// unlock + raise
await ev(() => window.__game.advanceShopLock());
await page.waitForTimeout(2300);
R.unlockPhase = await ev(() => window.__game.shopLockState());
await ev(() => window.__game.advanceShopLock());
await page.waitForTimeout(3600);
R.raisePhase = await ev(() => window.__game.shopLockState());
await shot('13-shutter-raised');

// ---- landlord lock default + pay unlock ----
R.landlordLock = await ev(() => {
  const g = window.__game;
  g.G.rent.owed = 30000; g.G.rent.nextDay = g.G.day - 1; g.G.rent.extensions = 2;
  g.teleport(0.8, 10.6, 0); g.player.pitch = -0.05;
  // trigger morning check via startNextDay would change day; call rent check through pay panel path:
  return g.shopLockState();
});
// use exposed path: endDay requires locked; instead directly set day and reload check via startNextDay
await ev(() => { const g = window.__game; g.G.shopLock = 'locked'; g.G.flags.opened = true; });
await ev(() => window.__game.endDay(false));
await page.waitForTimeout(600);
await ev(() => window.__game.startNextDay());
await page.waitForTimeout(1200);
R.landlordLockState = await ev(() => ({ lock: window.__game.shopLockState(), rent: window.__game.assetsState().rent, landlord: window.__game.landlordState() }));
await shot('14-landlord-lock');
await ev(() => { const g = window.__game; g.G.money = 500000; g.payRent(); });
await page.waitForTimeout(2600);
R.landlordUnlockState = await ev(() => ({ lock: window.__game.shopLockState(), rent: window.__game.assetsState().rent }));
await shot('15-landlord-unlocked');

R.errors = errors;
console.log(JSON.stringify(R, null, 1));
await browser.close();
