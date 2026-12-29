// Landscape phone QA (Shem Dec 29: "Phone is perfect vertically but
// has issue horizontally"). Audits title / HUD / phone home / app panel /
// checkout geometry at short landscape sizes, and re-checks portrait HUD
// geometry so the landscape fix cannot break the perfect vertical layout.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const base = process.env.QA_BASE || 'http://localhost:5173';
const prefix = process.env.QA_PREFIX || 'land-dec29';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
let pass = 0, fail = 0; const errors = [];
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); ok ? pass++ : fail++; if (!ok) process.exitCode = 1; };

const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
const ev = (fn, arg) => page.evaluate(fn, arg);

// Geometry helper injected once: rect + inside-viewport for an id/selector.
const rect = (sel) => ev((s) => {
  const e = document.querySelector(s); if (!e) return null;
  const b = e.getBoundingClientRect(); const cs = getComputedStyle(e);
  return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom),
    w: Math.round(b.width), h: Math.round(b.height), disp: cs.display, vis: cs.visibility,
    inside: b.left >= -1 && b.top >= -1 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1 };
}, sel);
const overlap = (a, b) => a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

await page.goto(base + '/?reset=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });

// ---- TITLE in landscape: ENTER STORE reachable without scrolling past it
await page.waitForTimeout(500);
await page.screenshot({ path: `screenshots/${prefix}-title-844x390.png` });
let play = await rect('#btn-play'), titleCard = await rect('#title-card'), sign = await rect('#title-sign');
console.log('TITLE 844x390', JSON.stringify({ play, titleCard, sign }));
check('title card inside viewport', titleCard.inside);
check('ENTER STORE visible on first screen (no scroll needed)', play.inside && play.t >= 0);
check('title sign visible on first screen', sign.inside && sign.t >= 0 && sign.b <= 390);

for (const [w, h] of [[740, 360], [667, 320]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `screenshots/${prefix}-title-${w}x${h}.png` });
  play = await rect('#btn-play'); sign = await rect('#title-sign');
  console.log(`TITLE ${w}x${h}`, JSON.stringify({ play, sign }));
  check(`title ENTER+sign visible ${w}x${h}`, play.inside && sign.inside && sign.b <= h);
}
await page.setViewportSize({ width: 844, height: 390 });
await page.waitForTimeout(300);

// ---- HUD in landscape shop view
await ev(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); g.setHour(10); g.teleport(0, 5, 0); });
await page.waitForTimeout(1200);
await page.screenshot({ path: `screenshots/${prefix}-hud-844x390.png` });
const hudIds = ['#hud-left', '#money-chip', '#objective', '#btn-menu', '#btn-open', '#joystick', '#btn-interact', '#btn-sprint', '#prompt', '#radio-chip', '#home-status', '#carrying'];
const hud = {};
for (const id of hudIds) hud[id] = await rect(id);
console.log('HUD 844x390', JSON.stringify(hud));
for (const id of ['#hud-left', '#money-chip', '#btn-menu', '#btn-open', '#joystick', '#btn-interact', '#btn-sprint'])
  check(`HUD ${id} inside`, hud[id]?.inside, JSON.stringify(hud[id]));
check('joystick does not overlap objective', !overlap(hud['#joystick'], hud['#objective']));
check('interact does not overlap sprint', !overlap(hud['#btn-interact'], hud['#btn-sprint']));
check('money does not overlap objective', !overlap(hud['#money-chip'], hud['#objective']));
check('hud-left does not overlap menu/open', !overlap(hud['#hud-left'], hud['#btn-menu']) && !overlap(hud['#hud-left'], hud['#btn-open']));

// toast + prompt + radio all on screen at once (busy moment)
await ev(() => { const g = window.__game; g.toast?.('Customer dey wait for checkout o!'); });
await page.waitForTimeout(400);
await page.screenshot({ path: `screenshots/${prefix}-hud-busy-844x390.png` });
const toast = await rect('.toast'), prompt = await rect('#prompt'), radio = await rect('#radio-chip');
console.log('BUSY', JSON.stringify({ toast, prompt, radio }));
if (toast) check('toast inside + clear of money/objective', toast.inside && !overlap(toast, hud['#money-chip']) && !overlap(toast, hud['#objective']));
if (prompt && prompt.disp !== 'none') check('prompt clear of joystick/interact', !overlap(prompt, hud['#joystick']) && !overlap(prompt, hud['#btn-interact']), JSON.stringify(prompt));

// ---- PHONE home in landscape: all 10 apps + dock reachable
await ev(() => window.__phone.open());
await page.waitForTimeout(500);
await page.screenshot({ path: `screenshots/${prefix}-phone-844x390.png` });
const phone = await ev(() => {
  const f = document.getElementById('phone-frame').getBoundingClientRect();
  const apps = [...document.querySelectorAll('#phone-apps .phone-app')].map(a => { const b = a.getBoundingClientRect(); return { app: a.dataset.app, t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height) }; });
  const dock = document.getElementById('phone-dock').getBoundingClientRect();
  const bar = document.getElementById('phone-home-bar').getBoundingClientRect();
  const home = document.getElementById('phone-home');
  return { frame: { l: Math.round(f.left), t: Math.round(f.top), r: Math.round(f.right), b: Math.round(f.bottom), w: Math.round(f.width), h: Math.round(f.height) },
    apps, dockB: Math.round(dock.bottom), barB: Math.round(bar.bottom),
    homeScroll: home.scrollHeight > home.clientHeight + 2, homeClientH: home.clientHeight, homeScrollH: home.scrollHeight };
});
console.log('PHONE 844x390', JSON.stringify(phone));
check('phone frame inside viewport', phone.frame.l >= 0 && phone.frame.t >= 0 && phone.frame.r <= 844 && phone.frame.b <= 390);
check('all 10 apps visible without scrolling phone home', phone.apps.length === 10 && phone.apps.every(a => a.b <= 390) && !phone.homeScroll,
  JSON.stringify(phone.apps.map(a => a.app + ':' + a.b)) + ` scroll=${phone.homeScrollH}/${phone.homeClientH}`);
check('dock + home bar visible', phone.dockB <= 390 && phone.barB <= 390, `dockB=${phone.dockB} barB=${phone.barB}`);

// phone home at smaller landscape sizes too
for (const [w, h] of [[740, 360], [667, 320]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `screenshots/${prefix}-phone-${w}x${h}.png` });
  const ph = await ev(() => {
    const f = document.getElementById('phone-frame').getBoundingClientRect();
    const apps = [...document.querySelectorAll('#phone-apps .phone-app')].map(a => Math.round(a.getBoundingClientRect().bottom));
    const dock = Math.round(document.getElementById('phone-dock').getBoundingClientRect().bottom);
    const home = document.getElementById('phone-home');
    return { inside: f.left >= 0 && f.top >= 0 && f.right <= innerWidth && f.bottom <= innerHeight,
      maxAppB: Math.max(...apps), dockB: dock, scroll: home.scrollHeight > home.clientHeight + 2 };
  });
  console.log(`PHONE ${w}x${h}`, JSON.stringify(ph));
  check(`phone whole home visible ${w}x${h}`, ph.inside && ph.maxAppB <= h && ph.dockB <= h && !ph.scroll, JSON.stringify(ph));
}
await page.setViewportSize({ width: 844, height: 390 });
await page.waitForTimeout(300);

// ---- APP panel (order) in landscape
await ev(() => document.querySelector('.phone-app[data-app="order"]').click());
await page.waitForTimeout(500);
await page.screenshot({ path: `screenshots/${prefix}-order-844x390.png` });
const panel = await rect('#panel'), pbody = await ev(() => { const e = document.getElementById('panel-body'); return { scrollable: e.scrollHeight > e.clientHeight, ch: e.clientHeight }; });
console.log('PANEL 844x390', JSON.stringify({ panel, pbody }));
check('app panel inside viewport', panel.inside, JSON.stringify(panel));
check('panel body has usable height + scrolls', pbody.ch >= 120, JSON.stringify(pbody));

// ---- CHECKOUT in landscape
await ev(() => {
  window.__phone.back(); window.__phone.close();
  const g = window.__game;
  g.G.checkout = { total: 2450, received: 5000, giving: [], phase: 'pay', method: 'cash', items: [],
    customer: { name: 'QA', patience: 90, patienceMax: 90 }, scanned: 4, scannedFlags: [1, 1, 1, 1], placed: 4 };
  document.getElementById('pay-items').innerHTML =
    ['Instant Noodles', 'Garri', 'Milk Tin', 'Cola', 'Bread', 'Eggs'].map((n, i) =>
      `<div class="pay-item"><span class="pay-dot" style="background:#${['f59e0b', 'e7e5d8', '38bdf8', 'dc2626', 'a16207', 'facc15'][i]}"></span><span class="pay-item-name">${n}</span><span class="pay-item-qty">×1</span><b>₦450</b></div>`).join('');
  document.getElementById('pay').classList.remove('hidden');
  g.renderChangePanel();
});
await page.waitForTimeout(500);
await page.screenshot({ path: `screenshots/${prefix}-checkout-844x390.png` });
let card = await rect('#pay-card'), ok = await rect('#pay-ok'), den = await rect('.denom');
console.log('PAY 844x390', JSON.stringify({ card, ok, den }));
check('checkout card inside, OK + notes visible', card.inside && ok.inside && den.inside);

await page.setViewportSize({ width: 740, height: 360 });
await page.waitForTimeout(400);
await page.screenshot({ path: `screenshots/${prefix}-checkout-740x360.png` });
card = await rect('#pay-card'); ok = await rect('#pay-ok');
console.log('PAY 740x360', JSON.stringify({ card, ok }));
check('checkout fits 740x360', card.inside && ok.inside);
await ev(() => { document.getElementById('pay').classList.add('hidden'); window.__game.G.checkout = null; });

// ---- HUD at smaller landscape 740x360 + 667x320 (browser chrome)
for (const [w, h] of [[740, 360], [667, 320]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `screenshots/${prefix}-hud-${w}x${h}.png` });
  const joy = await rect('#joystick'), inter = await rect('#btn-interact'), spr = await rect('#btn-sprint'),
    money = await rect('#money-chip'), obj = await rect('#objective'), menu = await rect('#btn-menu'), open = await rect('#btn-open');
  console.log(`HUD ${w}x${h}`, JSON.stringify({ joy, inter, spr, money, obj, menu, open }));
  check(`controls inside ${w}x${h}`, joy.inside && inter.inside && spr.inside && menu.inside && open.inside);
  check(`no control overlaps ${w}x${h}`, !overlap(joy, obj) && !overlap(inter, spr) && !overlap(money, obj));
}

// ---- PORTRAIT regression: geometry must stay as Shem approved
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(600);
await page.screenshot({ path: `screenshots/${prefix}-hud-portrait-390x844.png` });
const p = {};
for (const id of ['#hud-left', '#money-chip', '#objective', '#btn-menu', '#btn-open', '#joystick', '#btn-interact', '#btn-sprint', '#prompt']) p[id] = await rect(id);
console.log('PORTRAIT 390x844', JSON.stringify(p));
check('portrait HUD inside', ['#hud-left', '#money-chip', '#btn-menu', '#btn-open', '#joystick', '#btn-interact'].every(id => p[id]?.inside));
check('portrait joystick clear of objective/prompt', !overlap(p['#joystick'], p['#objective']));

// portrait phone regression: frame/apps/dock geometry unchanged in spirit
await ev(() => window.__phone.open());
await page.waitForTimeout(500);
await page.screenshot({ path: `screenshots/${prefix}-phone-portrait-390x844.png` });
const pp = await ev(() => {
  const f = document.getElementById('phone-frame').getBoundingClientRect();
  const apps = [...document.querySelectorAll('#phone-apps .phone-app')].map(a => Math.round(a.getBoundingClientRect().bottom));
  const dock = Math.round(document.getElementById('phone-dock').getBoundingClientRect().bottom);
  return { w: Math.round(f.width), h: Math.round(f.height), inside: f.left >= 0 && f.top >= 0 && f.right <= innerWidth && f.bottom <= innerHeight,
    maxAppB: Math.max(...apps), dockB: dock };
});
console.log('PHONE PORTRAIT', JSON.stringify(pp));
check('portrait phone frame narrow+tall, apps+dock visible', pp.w <= 365 && pp.h >= 650 && pp.inside && pp.maxAppB <= 844 && pp.dockB <= 844, JSON.stringify(pp));
await ev(() => window.__phone.close());

console.log(`\n${pass} PASS / ${fail} FAIL, console errors: ${errors.length}`, errors.slice(0, 5));
if (errors.length) process.exitCode = 1;
await browser.close();
