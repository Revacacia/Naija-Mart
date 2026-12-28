// UI pass QA (OpenGame GUI-inspired hierarchy, no copied assets):
// HUD / phone home / inventory / order / prices / checkout geometry,
// touch-target sizes and readability at portrait + landscape phone sizes.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const prefix = process.env.UI_SHOT_PREFIX || 'ui-after';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
let pass = 0, fail = 0; const errors = [];
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); ok ? pass++ : fail++; if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
const ev = (fn, arg) => page.evaluate(fn, arg);
await page.goto('http://localhost:5173/?reset=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await ev(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); g.setHour(10); g.teleport(0, 5, 0); });
await page.waitForTimeout(1200);
await page.screenshot({ path: `screenshots/${prefix}-hud-portrait.png` });
const hud = await ev(() => {
  const r = id => { const e = document.getElementById(id); if (!e) return null; const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), fs: parseFloat(getComputedStyle(e).fontSize) }; };
  return { menu: r('btn-menu'), open: r('btn-open'), sound: r('btn-sound'), money: r('money-amount'), promptFs: parseFloat(getComputedStyle(document.getElementById('prompt')).fontSize), overflowX: document.documentElement.scrollWidth > innerWidth };
});
console.log('HUD', JSON.stringify(hud));
check('HUD primary targets >=44px tall', hud.menu.h >= 44 && hud.open.h >= 44 && hud.sound.h >= 44, JSON.stringify(hud));
check('cash readable >=20px, prompt >=13.5px, no h-overflow', hud.money.fs >= 20 && hud.promptFs >= 13.5 && !hud.overflowX);

// phone home
await ev(() => window.__phone.open());
await page.waitForTimeout(400);
await page.screenshot({ path: `screenshots/${prefix}-phone-home-portrait.png` });
const phone = await ev(() => {
  const f = document.getElementById('phone-frame').getBoundingClientRect();
  const app = document.querySelector('.phone-app').getBoundingClientRect();
  const icon = document.querySelector('.app-icon').getBoundingClientRect();
  const label = parseFloat(getComputedStyle(document.querySelector('.phone-app')).fontSize);
  const bar = document.getElementById('phone-home-bar').getBoundingClientRect();
  return { inside: f.left >= 0 && f.right <= innerWidth && f.top >= 0 && f.bottom <= innerHeight, appH: Math.round(app.height), icon: Math.round(icon.width), label, barH: Math.round(bar.height) };
});
console.log('PHONE', JSON.stringify(phone));
check('phone frame inside, app target >=72px, icon >=56, label >=13', phone.inside && phone.appH >= 72 && phone.icon >= 56 && phone.label >= 13, JSON.stringify(phone));
check('home bar hit area >=24px', phone.barH >= 24, String(phone.barH));

// inventory app
await ev(() => document.querySelector('.phone-app[data-app="inventory"]').click());
await page.waitForTimeout(500);
await page.screenshot({ path: `screenshots/${prefix}-inventory-portrait.png` });
const inv = await ev(() => {
  const seg = document.querySelector('.seg-btn'); const row = document.querySelector('.prow');
  const p = document.getElementById('panel').getBoundingClientRect();
  return { segH: seg ? Math.round(seg.getBoundingClientRect().height) : 0, segFs: seg ? parseFloat(getComputedStyle(seg).fontSize) : 0,
    rowH: row ? Math.round(row.getBoundingClientRect().height) : 0,
    back: Math.round(document.getElementById('panel-back').getBoundingClientRect().height),
    close: Math.round(document.getElementById('panel-close').getBoundingClientRect().height),
    inside: p.left >= 0 && p.right <= innerWidth && p.top >= 0 && p.bottom <= innerHeight };
});
console.log('INVENTORY', JSON.stringify(inv));
check('inventory seg >=44, back/close >=44, panel inside', inv.segH >= 44 && inv.back >= 44 && inv.close >= 44 && inv.inside, JSON.stringify(inv));

// order app (rows + buy buttons)
await ev(() => { window.__phone.back(); document.querySelector('.phone-app[data-app="order"]').click(); });
await page.waitForTimeout(500);
await page.screenshot({ path: `screenshots/${prefix}-order-portrait.png` });
const ord = await ev(() => {
  const btn = document.querySelector('.pbtn'); const name = document.querySelector('.pname'); const sub = document.querySelector('.psub');
  return { btnH: btn ? Math.round(btn.getBoundingClientRect().height) : 0, nameFs: name ? parseFloat(getComputedStyle(name).fontSize) : 0, subFs: sub ? parseFloat(getComputedStyle(sub).fontSize) : 0 };
});
console.log('ORDER', JSON.stringify(ord));
check('order buy button >=44, name >=15.5, sub >=13', ord.btnH >= 44 && ord.nameFs >= 15.5 && ord.subFs >= 13, JSON.stringify(ord));

// prices app (steppers)
await ev(() => { window.__phone.back(); document.querySelector('.phone-app[data-app="prices"]').click(); });
await page.waitForTimeout(500);
await page.screenshot({ path: `screenshots/${prefix}-prices-portrait.png` });
const pr = await ev(() => {
  const b = document.querySelector('.price-ctl button');
  return { step: b ? Math.round(b.getBoundingClientRect().height) : 0 };
});
console.log('PRICES', JSON.stringify(pr));
check('price steppers >=44', pr.step >= 44, JSON.stringify(pr));

// checkout pay card (real renderChangePanel with a cash state)
await ev(() => {
  window.__phone.back(); window.__phone.close();
  const g = window.__game;
  g.G.checkout = { total: 2450, received: 5000, giving: [], phase: 'pay', method: 'cash', items: [],
    customer: { name: 'QA', patience: 90, patienceMax: 90 }, scanned: 4, scannedFlags: [1,1,1,1], placed: 4 };
  document.getElementById('pay-items').innerHTML =
    ['Instant Noodles', 'Garri', 'Milk Tin', 'Cola'].map((n, i) =>
      `<div class="pay-item"><span class="pay-dot" style="background:#${['f59e0b','e7e5d8','38bdf8','dc2626'][i]}"></span><span class="pay-item-name">${n}</span><span class="pay-item-qty">×1</span><b>₦${[450,700,600,700][i]}</b></div>`).join('');
  document.getElementById('pay').classList.remove('hidden');
  g.renderChangePanel();
});
await page.waitForTimeout(400);
await page.screenshot({ path: `screenshots/${prefix}-checkout-portrait.png` });
const pay = await ev(() => {
  const card = document.getElementById('pay-card').getBoundingClientRect();
  const den = document.querySelector('.denom').getBoundingClientRect();
  const ok = document.getElementById('pay-ok').getBoundingClientRect();
  const metric = document.querySelector('.reg-metric.due b');
  return { inside: card.left >= 0 && card.right <= innerWidth && card.top >= 0 && card.bottom <= innerHeight,
    denomH: Math.round(den.height), okH: Math.round(ok.height), okW: Math.round(ok.width),
    dueFs: metric ? parseFloat(getComputedStyle(metric).fontSize) : 0 };
});
console.log('PAY', JSON.stringify(pay));
check('checkout inside, denom >=56, OK >=52 tall, change-due >=19px', pay.inside && pay.denomH >= 56 && pay.okH >= 52 && pay.dueFs >= 19, JSON.stringify(pay));

// landscape: HUD + checkout still fit, targets >=40
await page.setViewportSize({ width: 844, height: 390 });
await page.waitForTimeout(500);
await page.screenshot({ path: `screenshots/${prefix}-checkout-landscape.png` });
const land = await ev(() => {
  const card = document.getElementById('pay-card').getBoundingClientRect();
  const ok = document.getElementById('pay-ok').getBoundingClientRect();
  const den = document.querySelector('.denom').getBoundingClientRect();
  return { inside: card.left >= 0 && card.right <= innerWidth && card.top >= 0 && card.bottom <= innerHeight, okH: Math.round(ok.height), denomH: Math.round(den.height) };
});
console.log('LANDSCAPE PAY', JSON.stringify(land));
check('landscape checkout inside, OK/denom >=44', land.inside && land.okH >= 44 && land.denomH >= 44, JSON.stringify(land));
await ev(() => { document.getElementById('pay').classList.add('hidden'); window.__game.G.checkout = null; });
await page.waitForTimeout(400);
await page.screenshot({ path: `screenshots/${prefix}-hud-landscape.png` });

console.log(`RESULT ${pass} PASS ${fail} FAIL`);
console.log('ERRORS', errors.length, errors.slice(0, 5).join(' | '));
check('zero console errors', errors.length === 0);
await browser.close();
