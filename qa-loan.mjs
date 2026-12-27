// Loan shark QA: advertise on low/missed funds, accept terms, overdue
// collectors block customers, late fee, repay clears.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const errors = [], results = [];
const check = (name, ok, extra = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!ok) process.exitCode = 1; };
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });
await page.evaluate(() => window.__game.start());

// low money -> shark advertises (toast only, never visits uninvited)
let r = await page.evaluate(() => {
  const g = window.__game; g.G.money = 4000;
  const shown = g.maybeAdvertiseLoan('low');
  const autoOpen = !document.getElementById('loan').classList.contains('hidden');
  g.openLoanPanel();
  return { shown, autoOpen, visible: !document.getElementById('loan').classList.contains('hidden'),
    text: document.getElementById('loan-body').textContent,
    buttons: [...document.querySelectorAll('#loan-actions button')].map(b => b.textContent),
    capital: g.economyState().startingCapital };
});
check('advertises when money low, no auto panel, installment terms clear',
  r.shown && !r.autoOpen && r.visible && /daily installments/.test(r.text) && r.buttons.length === 4, JSON.stringify(r.buttons));
check('starting capital 70000 (challenge preserved)', r.capital === 70000, String(r.capital));
await page.screenshot({ path: 'screenshots/loan-offer.png' });

// decline -> no spam same day
r = await page.evaluate(() => {
  [...document.querySelectorAll('#loan-actions button')].at(-1).click();
  return window.__game.maybeAdvertiseLoan('missed');
});
check('decline = no spam same day', r === false);

// missed funds next day -> ring shark -> comes to you -> face him -> sign -> cash 20k, owe 26k
r = await page.evaluate(() => {
  const g = window.__game; g.G.day += 1; g.finishTutorial();
  const shown = g.maybeAdvertiseLoan('missed');
  g.openLoanPanel();
  document.querySelector('#loan-actions .loan-take').click(); // ring dem
  return { shown, money: g.state().money, loan: g.loanState(), visit: g.loanVisitState() };
});
check('ring shark: no instant cash/loan before signature', r.shown && r.money === 4000 && !r.loan && r.visit.phase !== 'idle', JSON.stringify(r));
await page.evaluate(() => { window.__game.teleport(0, 0, 0); window.__game.fastForwardLoanVisit(); });
await page.waitForFunction(() => window.__game.loanVisitState().phase === 'waiting', null, { timeout: 120000 });
await page.evaluate(() => { const g = window.__game; const st = g.loanVisitState(); const p = g.state().player;
  g.player.yaw = Math.atan2(st.sharkPos.x - p.x, -(st.sharkPos.z - p.z)); g.interact(); });
await page.screenshot({ path: 'screenshots/loan-office-sign.png' });
r = await page.evaluate(() => {
  const g = window.__game;
  const signed = g.signLoan();
  return { signed, money: g.state().money, loan: g.loanState(), visit: g.loanVisitState() };
});
check('sign face-to-face: +20k cash, owe 23k in 4 daily installments', r.signed && r.money === 24000 && r.loan.owed === 23000 && r.loan.schedule.length === 4 && r.loan.schedule[0].amount === 5750 && r.loan.nextInstallment.day === r.loan.takenDay + 1, JSON.stringify(r.loan));

// partial repay counts toward first installment
r = await page.evaluate(() => { const g = window.__game; g.repayLoan(5000); return { money: g.state().money, loan: g.loanState() }; });
check('partial repay 5k toward installment 1', r.money === 19000 && r.loan.owed === 18000 && r.loan.schedule[0].paid === 5000, JSON.stringify(r.loan));

// finish installment 1 on time -> next morning NO collectors
r = await page.evaluate(() => {
  const g = window.__game;
  g.repayLoan(750); // installment 1 complete (5750)
  g.G.open = false; g.setAmbient(false);
  g.endDay(false); g.startNextDay(); // installment 1 due yesterday, paid
  return { loan: g.loanState(), day: g.state().day };
});
check('paid installment on time: no collectors, no arrears',
  r.loan.collectors === 0 && r.loan.arrears === 0 && !r.loan.overdue, JSON.stringify(r.loan));

// miss installment 2 (pay nothing) -> collectors + late interest on arrears
r = await page.evaluate(() => {
  const g = window.__game;
  g.endDay(false); g.startNextDay(); // installment 2 due today
  g.endDay(false); g.startNextDay(); // due yesterday, unpaid = missed
  return { loan: g.loanState(), day: g.state().day };
});
check('missed installment: arrears + late interest',
  r.loan.arrears === 5750 && r.loan.lateInterest > 0 && r.loan.owed > 23000 - 5750, JSON.stringify(r.loan));
await page.waitForTimeout(1500);
r = await page.evaluate(() => {
  const g = window.__game;
  let turned = 0;
  for (let i = 0; i < 20; i++) if (!g.spawnCustomer(['noodles'])) turned++;
  return { loan: g.loanState(), turned, customers: g.state().customers };
});
check('missed: collectors block door', r.loan.overdue && r.loan.collectors === 2, JSON.stringify(r.loan));
check('collectors intimidate customers away', r.turned >= 8, `turned ${r.turned}/20`);
await page.evaluate(() => window.__game.teleport(0.8, 12.5, 3.14));
await page.waitForTimeout(1200);
await page.screenshot({ path: 'screenshots/loan-collectors.png' });

// catch up arrears -> collectors leave immediately (not only on full clear)
r = await page.evaluate(() => {
  const g = window.__game; g.G.money = 60000;
  g.repayLoan(g.loanState().arrears);
  return { loan: g.loanState() };
});
check('catch up arrears: collectors leave, loan continues',
  r.loan.collectors === 0 && r.loan.arrears === 0 && r.loan.owed > 0, JSON.stringify(r.loan));

// miss two more installments -> seizure eligible
r = await page.evaluate(() => {
  const g = window.__game;
  g.endDay(false); g.startNextDay();
  g.endDay(false); g.startNextDay();
  return { loan: g.loanState() };
});
check('two missed installments: collectors back, seizure eligible',
  r.loan.missed >= 2 && r.loan.collectors === 2, JSON.stringify(r.loan));

// seizure: collectors carry furniture, load mini van, credit half value
r = await page.evaluate(() => {
  const g = window.__game;
  g.G.money = 60000;
  g.buyFurniture('checkout'); g.setPlacement(5.4, 4.6, 0); g.confirmPlacement();
  g.buyFurniture('shelf'); g.setPlacement(-5, -2.5, 0); g.confirmPlacement();
  const before = { furniture: g.state().furniture.length, owed: g.loanState().owed, van: g.sharkVanState() };
  const started = g.seizeAsset();
  return { before, started, seizure: g.seizureState(), furnitureAfter: g.state().furniture.map(f => f.type) };
});
check('seizure starts: shelf taken (terminal last), van present',
  r.started && r.furnitureAfter.length === 1 && r.furnitureAfter[0] === 'checkout' && r.seizure.label.includes('Shelf'),
  JSON.stringify(r));
await page.waitForFunction(() => !window.__game.seizureState(), null, { timeout: 600000 });
r = await page.evaluate(() => ({ loan: window.__game.loanState(), van: window.__game.sharkVanState() }));
check('asset loaded in van, half value credited, van departs',
  r.loan.seized.length === 1 && r.loan.owed < 20000 && ['departing', 'gone'].includes(r.van.phase),
  JSON.stringify(r));
await page.evaluate(() => window.__game.teleport(0.8, 12.5, 3.14));
await page.waitForTimeout(800);
await page.screenshot({ path: 'screenshots/loan-van.png' });

// repay all -> collectors leave, debt cleared
r = await page.evaluate(() => {
  const g = window.__game; g.G.money = 999999;
  g.repayLoan(g.loanState().owed);
  return { loan: g.loanState(), money: g.state().money };
});
check('repay all clears debt + collectors leave', r.loan === null, JSON.stringify(r));

// customer-player collision: customer must sidestep, never enter player
await page.evaluate(() => {
  const g = window.__game;
  g.setStoreOpen(true); g.setCustSpeed(3);
  g.teleport(0.8, 6.9, 0); // stand in the doorway path
  g.spawnCustomer(['noodles']);
  window.__minDist = 99;
  window.__distTimer = setInterval(() => {
    for (const c of g.G.customers) {
      const d = Math.hypot(c.pos.x - g.player.pos.x, c.pos.z - g.player.pos.z);
      if (d < window.__minDist) window.__minDist = d;
    }
  }, 50);
});
await page.waitForTimeout(9000);
r = await page.evaluate(() => { clearInterval(window.__distTimer); return { minDist: window.__minDist, customers: window.__game.G.customers.map(c => c.state) }; });
check('customer avoids player body (min dist >= 0.5m)', r.minDist >= 0.5, JSON.stringify(r));

check('zero console errors', errors.length === 0, errors.join(' | ').slice(0, 300));
console.log(results.join('\n'));
await browser.close();
