// Checkout fit QA (Dec 30 player report): portrait change-note buttons
// must be visible/tappable, landscape change-due amount must be visible.
// Sizes include short phones / browser-chrome heights, many-item baskets.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
let pass = 0, fail = 0; const errors = [];
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); ok ? pass++ : fail++; if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
await page.goto(process.env.QA_URL || 'http://localhost:5173/?reset=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 240000 });
await page.evaluate(() => { const g = window.__game; g.start(); g.finishTutorial?.(); g.setAmbient(false); });
await page.waitForTimeout(600);

// Cash checkout, 8 distinct items (worst realistic basket list)
await page.evaluate(() => {
  const g = window.__game;
  g.G.checkout = { total: 2450, cashTotal: 2450, received: 5000, giving: [], phase: 'pay', method: 'cash', items: [],
    customer: { name: 'QA', patience: 90, patienceMax: 90 }, scanned: 8, scannedFlags: [], placed: 8 };
  document.getElementById('pay-title').innerHTML = '🧾 Terminal — Cash Payment<small>Tap ₦10–₦1,000 notes to give correct change</small>';
  document.getElementById('pay-items').innerHTML =
    ['Instant Noodles','Garri','Milk Tin','Cola','Rice 1kg','Bread','Eggs x6','Sugar'].map((n,i)=>
      `<div class="pay-item"><span class="pay-dot" style="background:#f59e0b"></span><span class="pay-item-name">${n}</span><span class="pay-item-qty">×1</span><b>₦${300+i*50}</b></div>`).join('');
  document.getElementById('pay').classList.remove('hidden');
  g.renderChangePanel();
});

const measure = () => page.evaluate(() => {
  const R = el => { const b = el.getBoundingClientRect(); return { l:b.left, t:b.top, r:b.right, b:b.bottom, w:b.width, h:b.height }; };
  const inside = x => x.l >= -1 && x.t >= -1 && x.r <= innerWidth + 1 && x.b <= innerHeight + 1;
  const denoms = [...document.querySelectorAll('.denom')].map(R);
  const due = document.querySelector('.reg-metric.due');
  const dueB = due?.querySelector('b');
  // elementFromPoint at centre of due amount + each denom: must not be covered
  const hit = el => { const b = el.getBoundingClientRect(); const t = document.elementFromPoint(b.left+b.width/2, b.top+b.height/2);
    return !!t && (t === el || el.contains(t) || t.contains(el)); };
  return {
    vw: innerWidth, vh: innerHeight,
    card: R(document.getElementById('pay-card')),
    cardInside: inside(R(document.getElementById('pay-card'))),
    denoms: denoms.length,
    denomsInside: denoms.every(inside),
    denomMinH: Math.min(...denoms.map(d=>d.h)),
    denomsHit: [...document.querySelectorAll('.denom')].every(hit),
    ok: R(document.getElementById('pay-ok')), okInside: inside(R(document.getElementById('pay-ok'))),
    dueText: due?.textContent.replace(/\s+/g,' ').trim(),
    dueInside: due ? inside(R(due)) : false,
    dueHit: dueB ? hit(dueB) : false,
    dueFs: dueB ? parseFloat(getComputedStyle(dueB).fontSize) : 0,
    rows: R(document.getElementById('pay-rows')),
    items: R(document.getElementById('pay-items')),
  };
});

const sizes = [
  ['portrait 390x844', 390, 844], ['portrait 360x740', 360, 740],
  ['portrait 360x640', 360, 640], ['portrait 360x560 chrome', 360, 560],
  ['landscape 844x390', 844, 390], ['landscape 740x360', 740, 360],
  ['landscape 667x320 chrome', 667, 320],
];
for (const [name, w, h] of sizes) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(350);
  const m = await measure();
  console.log(name, JSON.stringify(m));
  check(`${name}: card+all 7 change buttons+OK inside viewport`,
    m.cardInside && m.denoms === 7 && m.denomsInside && m.okInside && m.denomsHit);
  check(`${name}: change-due amount visible & uncovered (${m.dueText})`,
    m.dueInside && m.dueHit && m.dueFs >= 18, `dueFs=${m.dueFs}`);
  check(`${name}: note buttons >=44px tall`, m.denomMinH >= 44, `minH=${Math.round(m.denomMinH)}`);
  await page.screenshot({ path: `screenshots/checkout-fit-${w}x${h}.png` });
}
check('zero console errors', errors.length === 0, errors.slice(0,3).join(' | '));
console.log(`\n${pass} PASS / ${fail} FAIL`);
await browser.close();
