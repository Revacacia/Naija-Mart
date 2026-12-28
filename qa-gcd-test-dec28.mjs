// OpenGame GCD runtime-fetch test (NOT shipped, no GLB committed):
// loads 3 photoreal life-sim characters direct from characters.opengame.io
// in a standalone page, plays standard_walk, screenshots.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'], proxy: process.env.https_proxy ? { server: process.env.https_proxy, bypass: 'localhost,127.0.0.1' } : undefined });
const page = await (await browser.newContext({ viewport: { width: 780, height: 900 } })).newPage();
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
await page.goto('http://localhost:4175/test.html', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__gcd?.loaded >= 1, null, { timeout: 180000 }).catch(() => {});
await page.waitForTimeout(2500);
const info = await page.evaluate(() => ({ gcd: window.__gcd, calls: window.__gcd?.calls?.() }));
console.log(JSON.stringify(info, null, 1));
console.log('ERRORS', errors.length, errors.slice(0, 3).join(' | '));
await page.screenshot({ path: 'screenshots/gcd-runtime-test.png' });
await browser.close();
