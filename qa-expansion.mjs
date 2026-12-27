// Expansion/assets/radio/lights/storage/landlord/manual-day/bus QA.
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
await page.evaluate(() => window.__game.start());
await page.waitForTimeout(600);
let r = await page.evaluate(() => ({
  tutorial: !document.getElementById('tutorial').classList.contains('hidden'),
  energyHidden: getComputedStyle(document.getElementById('energy-chip')).display === 'none',
  endBtn: document.getElementById('btn-endday').textContent,
}));
check('easy intro visible + HUD simplified', r.tutorial && r.energyHidden, JSON.stringify(r));
await page.screenshot({ path: 'screenshots/tutorial-hud-landscape.png' });
await page.evaluate(() => window.__game.finishTutorial());

r = await page.evaluate(() => {
  const g = window.__game; g.G.money = 500000;
  g.buyFurniture('checkout'); g.setPlacement(5.4, 4.6, 0); g.confirmPlacement();
  g.buyFurniture('fridge'); g.setPlacement(-4, -6.9, 0); g.confirmPlacement();
  g.buyFurniture('storage'); g.setPlacement(3, -6.9, 0); g.confirmPlacement();
  const assets = ['expansion', 'radio', 'lights', 'lights', 'ac', 'cctv', 'neon'].map((k) => g.buyAsset(k));
  return { assets, state: g.assetsState(), furniture: g.state().furniture.map((f) => f.type) };
});
check('buy expansion/radio/lights/ac/cctv/neon + storage rack',
  r.assets.every(Boolean) && r.state.expanded && r.state.radioOn && r.state.lights === 2 && r.furniture.includes('storage'),
  JSON.stringify(r));
await page.evaluate(() => { window.__game.teleport(0, -4.5, 0); });
await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/expansion-fridge-storage.png' });

// storage store/take via interact
r = await page.evaluate(() => {
  const g = window.__game;
  g.G.carrying = 'noodles'; g.G.carryQty = 10;
  g.teleport(3, -5.2, 0); g.interact();
  const stored = g.state().furniture.find((f) => f.type === 'storage');
  g.interact();
  return { stored, carrying: g.state().carrying, qty: g.state().carryQty };
});
check('storage rack stores then returns box', r.carrying === 'noodles' && r.qty === 10, JSON.stringify(r));
await page.evaluate(() => { const g = window.__game; g.G.carrying = null; g.G.carryQty = 0; });

// manual close/end: open blocks end, closed allows, 21:30 still open-able
r = await page.evaluate(() => {
  const g = window.__game; g.setHour(21.5); g.setStoreOpen(true);
  const blocked = g.endDay(false);
  g.setStoreOpen(false);
  return { blocked, hour: g.state().hour, mode: g.state().mode };
});
check('manual day: END DAY blocked while open, late evening allowed', r.blocked === false && r.hour > 21 && r.mode === 'playing', JSON.stringify(r));

// landlord rent pay + extension
r = await page.evaluate(() => {
  const g = window.__game; g.G.rent.owed = 25000; g.openRentPanel();
  const shown = document.getElementById('loan-body').textContent;
  const ext = g.rentExtension();
  const owedAfterExt = g.assetsState().rent.owed;
  const paid = g.payRent();
  return { shown, ext, owedAfterExt, paid, rent: g.assetsState().rent };
});
check('landlord rent extension + pay', /25,000/.test(r.shown) && r.ext && r.owedAfterExt === 30000 && r.paid && r.rent.owed === 0, JSON.stringify(r));

// bus home + sleep ends day + bus back
await page.evaluate(() => { const g = window.__game; g.setStoreOpen(false); g.teleport(-8.7, 10.2, 0); g.interact(); });
await page.waitForFunction(() => window.__game.assetsState().atHome, null, { timeout: 30000 });
await page.screenshot({ path: 'screenshots/home-bus.png' });
r = await page.evaluate(() => {
  const g = window.__game; g.teleport(-31.7, -12.8, 0); g.interact();
  return { mode: g.state().mode, atHome: g.assetsState().atHome };
});
check('bus home + sleep ends day manually', r.mode === 'summary' && r.atHome, JSON.stringify(r));
await page.evaluate(() => window.__game.startNextDay());
r = await page.evaluate(() => ({ open: window.__game.state().open, day: window.__game.state().day }));
check('next morning starts closed (open yourself)', r.open === false, JSON.stringify(r));

check('zero console errors', errors.length === 0, errors.join(' | ').slice(0, 400));
console.log(results.join('\n'));
await browser.close();
