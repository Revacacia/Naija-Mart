// City developing QA: construction workers, house = more customers,
// competitor chance, progression across days, persistence.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 90000 });
const log = [];
const check = (name, ok, extra = '') => { log.push(`${ok ? '✓' : '✗'} ${name} ${extra}`); if (!ok) process.exitCode = 1; };

// Day 1: construction already started across the street, workers visible
await page.evaluate(() => { const g = window.__game; g.start(); g.teleport(-13.5, 16.6, Math.PI); g.player.pitch = 0.02; });
await page.waitForTimeout(1600);
let st = await page.evaluate(() => window.__game.state());
console.log('day1 city', JSON.stringify(st.city));
check('plot 1 building day 1', st.city.plots[0].state === 'building' && st.city.plots[0].progress > 0);
check('3 workers on site', st.city.workers === 3, JSON.stringify(st.city.workerJobs));
check('no houses yet, demand 1x', st.city.houses === 0 && st.city.demandMul === 1);
await page.evaluate(() => window.__game.cityFastForward(1)); // mid-build: walls + scaffold up
await page.waitForTimeout(1400);
await page.screenshot({ path: 'screenshots/city-construction.png' });

// Progress creeps during daytime work
const p0 = st.city.plots[0].progress;
await page.waitForTimeout(3000);
st = await page.evaluate(() => window.__game.state());
check('progress advancing', st.city.plots[0].progress > p0, `${p0} -> ${st.city.plots[0].progress}`);

// Fast-forward ~2.2 days: first building completes as a HOUSE
let city = await page.evaluate(() => window.__game.cityFastForward(1.6));
console.log('after FF', JSON.stringify(city));
check('first house done', city.houses === 1 && city.plots[0].kind === 'house');
check('demand up with house', city.demandMul > 1.3, 'mul=' + city.demandMul);
check('max customers up', city.maxCustomers === 7);
await page.waitForTimeout(900);
await page.screenshot({ path: 'screenshots/city-house.png' });

// Next plot starts next day, force competitor to verify the 😩 path
await page.evaluate(() => { const g = window.__game; g.endDay(); });
await page.waitForTimeout(400);
const summary = await page.evaluate(() => document.getElementById('summary-rows').textContent);
check('summary shows city', /City across street/.test(summary) && /house/.test(summary), summary.replace(/\s+/g, ' ').slice(0, 160));
await page.evaluate(() => window.__game.startNextDay());
await page.waitForTimeout(1200);
st = await page.evaluate(() => window.__game.state());
console.log('day2 city', JSON.stringify(st.city));
check('next plot building day 2', st.city.plots[1].state === 'building');
const kind = await page.evaluate(() => window.__game.cityCompleteNext('shop'));
city = await page.evaluate(() => window.__game.state().city);
console.log('competitor', kind, JSON.stringify(city));
check('competitor shop opened', kind === 'shop' && city.competitors === 1);
check('competitor cuts demand', city.demandMul < 1.35 && city.demandMul > 1.0, 'mul=' + city.demandMul);
await page.evaluate(() => { const g = window.__game; g.teleport(-4.5, 11.5, Math.PI); g.player.pitch = 0.02; g.setHour(16.5); });
await page.waitForTimeout(1200);
await page.screenshot({ path: 'screenshots/city-competitor.png' });

// Remaining plots complete as houses (only one competitor), city full
city = await page.evaluate(() => window.__game.cityFastForward(10));
console.log('city full', JSON.stringify(city));
check('city fully built', city.plots.every((p) => p.state === 'done'));
check('3 houses + 1 competitor', city.houses === 3 && city.competitors === 1);
check('net demand still up', city.demandMul > 1.7, 'mul=' + city.demandMul);
await page.evaluate(() => { const g = window.__game; g.teleport(0, 10.5, Math.PI); g.player.pitch = 0.05; g.setHour(10); });
await page.waitForTimeout(1200);
await page.screenshot({ path: 'screenshots/city-full-street.png' });

// Persistence: reload (no reset) keeps the built city
await page.goto('http://localhost:4174/', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 90000 });
city = await page.evaluate(() => window.__game.state().city);
console.log('reloaded city', JSON.stringify(city));
check('city persists across reload', city.houses === 3 && city.competitors === 1);

console.log(log.join('\n'));
console.log(errors.length ? 'FAIL errors: ' + errors.join(' | ') : 'PASS city developing, zero console errors');
if (errors.length) process.exitCode = 1;
await browser.close();
