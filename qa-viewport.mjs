// Viewport QA: Shem (landscape) — panels ran off-screen and could not
// scroll; a multi-item basket pushed the give-change buttons below the
// viewport. Drive a real cash checkout with many items, then check at
// several landscape/portrait sizes that the pay card, its change buttons
// and OK are fully inside the viewport, the basket list scrolls, and the
// build/loan panels fit + scroll too. Finally give exact change by
// tapping denomination buttons at their on-screen coordinates.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const errors = []; const results = [];
const check = (name, ok, extra = '') => { const l = `${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`; results.push(l); console.log(l); if (!ok) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });

// title card fits + scrolls in short landscape before starting
const titleGeo = await page.evaluate(() => {
  const c = document.getElementById('title-card').getBoundingClientRect();
  const el = document.getElementById('title-card');
  el.scrollTop = 9999;
  return { top: c.top, bottom: c.bottom, h: innerHeight, scrollable: el.scrollHeight > el.clientHeight, scrolled: el.scrollTop > 0,
    playVisible: (() => { const r = document.getElementById('btn-play').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })() };
});
check('title card inside 844x390 + scrolls + ENTER visible', titleGeo.top >= 0 && titleGeo.bottom <= titleGeo.h && titleGeo.scrollable && titleGeo.scrolled && titleGeo.playVisible, JSON.stringify(titleGeo));
await page.screenshot({ path: 'screenshots/viewport-title-landscape.png' });

await page.evaluate(() => {
  const g = window.__game; g.start(); g.setCustSpeed(20); g.setAmbient(false); g.G.money += 60000;
  g.buyFurniture('checkout'); g.setPlacement(5.4, 4.6, -0.5); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-5, -2.5, 0.35); g.confirmPlacement();
  g.orderStock('noodles'); g.orderStock('garri'); g.fastForwardDelivery();
});
await page.waitForFunction(() => { window.__game.fastForwardDelivery(); const s = window.__game.state(); return s.delivery.delivered >= 2 && !s.delivery.carrying; }, null, { timeout: 180000 });
for (const pid of ['noodles', 'garri']) {
  await page.evaluate((id) => {
    const g = window.__game; const b = g.boxPos(id);
    g.teleport(b.x, b.z + 1.3, 3.14); g.interact();
    const f = g.frontOf('shelf'); g.teleport(f.x, f.z, 0); g.interact();
  }, pid);
}
// build panel fits + scrolls in landscape
await page.click('#btn-build');
await page.waitForTimeout(300);
const panelGeo = await page.evaluate(() => {
  const p = document.getElementById('panel').getBoundingClientRect();
  const b = document.getElementById('panel-body');
  b.scrollTop = 9999;
  return { top: p.top, bottom: p.bottom, left: p.left, right: p.right, w: innerWidth, h: innerHeight,
    scrollable: b.scrollHeight > b.clientHeight, scrolled: b.scrollTop > 0,
    touchAction: getComputedStyle(b).touchAction };
});
check('build panel inside 844x390 + body scrolls (pan-y)', panelGeo.top >= 0 && panelGeo.bottom <= panelGeo.h && panelGeo.right <= panelGeo.w
  && panelGeo.scrollable && panelGeo.scrolled && panelGeo.touchAction === 'pan-y', JSON.stringify(panelGeo));
await page.screenshot({ path: 'screenshots/viewport-panel-landscape.png' });
await page.click('#panel-close');

// loan panel fits in landscape
await page.evaluate(() => window.__game.openLoanPanel());
await page.waitForTimeout(300);
const loanGeo = await page.evaluate(() => {
  const c = document.getElementById('loan-card').getBoundingClientRect();
  const acts = [...document.querySelectorAll('#loan-actions button')].map(b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
  return { top: c.top, bottom: c.bottom, h: innerHeight, acts };
});
check('loan card + actions inside 844x390', loanGeo.top >= 0 && loanGeo.bottom <= loanGeo.h && loanGeo.acts.every(Boolean), JSON.stringify(loanGeo));
await page.evaluate(() => document.getElementById('loan').classList.add('hidden'));

// real multi-item cash checkout: 6 items
await page.evaluate(() => { const g = window.__game; g.setStoreOpen(true); g.forcePay('cash');
  g.spawnCustomer(['noodles', 'garri', 'noodles', 'garri', 'noodles', 'garri']); g.teleport(2.2, 7.8, 0.7); });
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'scan', null, { timeout: 180000 });
await page.evaluate(() => { const g = window.__game; const p = g.servePos();
  const co = g.state().furniture.find(f => f.type === 'checkout');
  g.teleport(p.x, p.z, Math.atan2(Math.sin(co.rot), -Math.cos(co.rot))); g.player.pitch = -0.42;
  g.enterCheckoutLock(); for (let i = 0; i < 6; i++) g.scanItem(i); });
await page.waitForFunction(() => window.__game.state().checkout?.phase === 'pay', null, { timeout: 30000 });
let st = await page.evaluate(() => window.__game.state());
check('multi-item cash pay phase', st.checkout?.method === 'cash' && st.checkout.items === 6, JSON.stringify(st.checkout));

// stress the basket list like a huge shop (extra grouped rows), then
// verify geometry at each size; remove stress rows before paying.
await page.evaluate(() => {
  const items = document.getElementById('pay-items');
  const names = ['Rice Bag', 'Bread Loaf', 'Sausage Roll', 'Plantain Chips', 'Milk Tin', 'Apple Drink', 'Instant Noodles', 'Garri', 'Rice Bag', 'Milk Tin'];
  for (const n of names) {
    const d = document.createElement('div'); d.className = 'pay-item stress-row';
    d.innerHTML = `<span class="pay-dot" style="background:#16a34a"></span><span class="pay-item-name">${n}</span><span class="pay-item-qty">×3</span><b>₦1,500</b>`;
    items.appendChild(d);
  }
});
const sizes = [
  { width: 844, height: 390, name: 'landscape 844x390' },
  { width: 740, height: 360, name: 'landscape 740x360' },
  { width: 667, height: 320, name: 'landscape 667x320' },
  { width: 390, height: 844, name: 'portrait 390x844' },
  { width: 360, height: 640, name: 'portrait 360x640' },
];
for (const s of sizes) {
  await page.setViewportSize({ width: s.width, height: s.height });
  await page.waitForTimeout(350);
  const geo = await page.evaluate(() => {
    const inside = (el) => { const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right),
        ok: r.top >= -0.5 && r.bottom <= innerHeight + 0.5 && r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.width > 0 && r.height > 0 }; };
    const items = document.getElementById('pay-items');
    items.scrollTop = 9999;
    const scrolled = items.scrollTop > 0;
    items.scrollTop = 0;
    return { card: inside(document.getElementById('pay-card')),
      ok: inside(document.getElementById('pay-ok')),
      undo: inside(document.getElementById('pay-undo')),
      denoms: [...document.querySelectorAll('.denom')].map(inside),
      rows: inside(document.getElementById('pay-rows')),
      itemsScrollable: items.scrollHeight > items.clientHeight, scrolled,
      touchAction: getComputedStyle(items).touchAction, w: innerWidth, h: innerHeight };
  });
  check(`pay card + change buttons + OK inside ${s.name}, basket scrolls`,
    geo.card.ok && geo.ok.ok && geo.undo.ok && geo.rows.ok && geo.denoms.length === 10 && geo.denoms.every(d => d.ok)
    && geo.itemsScrollable && geo.scrolled && geo.touchAction === 'pan-y', JSON.stringify(geo));
  await page.screenshot({ path: `screenshots/viewport-pay-${s.width}x${s.height}.png` });
}
// back to landscape, remove stress rows, give exact change by tapping
// the denomination buttons at their real on-screen coordinates
await page.setViewportSize({ width: 844, height: 390 });
await page.waitForTimeout(350);
await page.evaluate(() => document.querySelectorAll('.stress-row').forEach(e => e.remove()));
st = await page.evaluate(() => window.__game.state());
const owed = st.checkout.received - st.checkout.total;
const moneyBefore = st.money;
let remaining = owed;
for (const v of [1000, 500, 200, 100, 50]) {
  while (remaining >= v) {
    const pt = await page.evaluate((val) => {
      const btn = [...document.querySelectorAll('.denom')].find(b => b.textContent.includes('₦' + val.toLocaleString()));
      const r = btn.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, inside: r.bottom <= innerHeight && r.top >= 0 };
    }, v);
    if (!pt.inside) { check(`denom ₦${v} tappable on-screen`, false, JSON.stringify(pt)); break; }
    await page.mouse.click(pt.x, pt.y);
    await page.waitForTimeout(160);
    remaining -= v;
  }
}
st = await page.evaluate(() => window.__game.state());
check('exact change tapped in landscape', st.checkout?.giving === owed, `owed=${owed} giving=${st.checkout?.giving}`);
const okPt = await page.evaluate(() => { const r = document.getElementById('pay-ok').getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, inside: r.bottom <= innerHeight && r.top >= 0 }; });
check('OK button on-screen landscape', okPt.inside, JSON.stringify(okPt));
await page.mouse.click(okPt.x, okPt.y);
await page.waitForFunction(() => !window.__game.state().checkout, null, { timeout: 15000 });
st = await page.evaluate(() => window.__game.state());
check('checkout completed, money up, served', st.served >= 1 && st.money > moneyBefore, `${moneyBefore}->${st.money}`);
check('zero console errors', errors.length === 0, errors.join(' | ').slice(0, 400));
console.log(results.join('\n'));
await browser.close();
