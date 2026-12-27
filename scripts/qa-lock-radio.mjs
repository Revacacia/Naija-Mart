import { chromium } from 'playwright-core';
import { mkdirSync } from 'fs';
const OUT = '/tmp/naija-qa2'; mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto('http://localhost:4174/?reset=1');
await page.waitForFunction(() => window.__game && window.__modelsReady, null, { timeout: 60000 });
const ev = (fn, a) => page.evaluate(fn, a);
const R = {};
await ev(() => { const g = window.__game; g.start(); g.finishTutorial(); g.G.money = 900000; g.setAmbient(false); g.buyAsset('radio'); });
await page.waitForTimeout(2000);
R.radioArea = await ev(() => window.__game.radioInfo());
await ev(() => window.__game.changeRadioChannel(1));
await page.waitForTimeout(2200);
R.radioHighlife = await ev(() => window.__game.radioInfo());
await ev(() => window.__game.changeRadioChannel(1));
await page.waitForTimeout(2200);
R.radioStreet = await ev(() => window.__game.radioInfo());
// closing cycle, player outside, no customers
await ev(() => { const g = window.__game; g.G.flags.opened = true; g.setStoreOpen(true); g.teleport(0.8, 11.4, 0); g.player.pitch = -0.12; });
await ev(() => window.__game.setStoreOpen(false));
R.closing = await ev(() => window.__game.shopLockState());
await ev(() => window.__game.advanceShopLock());
await page.waitForTimeout(1500);
await page.screenshot({ path: OUT + '/shutter-half.png' });
await page.waitForTimeout(2200);
R.shutterDown = await ev(() => window.__game.shopLockState());
await ev(() => window.__game.advanceShopLock());
await page.waitForTimeout(900);
await page.screenshot({ path: OUT + '/padlock-key.png' });
await page.waitForTimeout(1800);
R.locked = await ev(() => window.__game.shopLockState());
await page.screenshot({ path: OUT + '/locked.png' });
await ev(() => window.__game.advanceShopLock()); // unlock
await page.waitForTimeout(2600);
R.unlockedDown = await ev(() => window.__game.shopLockState());
await ev(() => window.__game.advanceShopLock()); // raise
await page.waitForTimeout(3800);
R.raised = await ev(() => window.__game.shopLockState());
await page.screenshot({ path: OUT + '/raised.png' });
// landlord lock + pay unlock
await ev(() => { const g = window.__game; g.G.rent.owed = 30000; g.G.rent.nextDay = g.G.day - 1; g.G.shopLock = 'locked'; g.endDay(false); });
await page.waitForTimeout(500);
await ev(() => window.__game.startNextDay());
await page.waitForTimeout(1000);
R.landlordLocked = await ev(() => ({ lock: window.__game.shopLockState(), rent: window.__game.assetsState().rent }));
await page.screenshot({ path: OUT + '/landlord-lock.png' });
await ev(() => { const g = window.__game; g.G.money = 500000; g.payRent(); });
await page.waitForTimeout(2800);
R.landlordUnlocked = await ev(() => ({ lock: window.__game.shopLockState(), rent: window.__game.assetsState().rent, landlord: window.__game.landlordState() }));
R.errors = errors;
console.log(JSON.stringify(R, null, 1));
await browser.close();
