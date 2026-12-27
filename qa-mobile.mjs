// Mobile QA: playable EITHER WAY. Portrait 390x844 = vertical gameplay
// (no forced gate, clock runs, controls visible, auto-rotate toggle works);
// landscape 844x390 gets the full touch-controls flow.
import { chromium } from 'playwright-core';
const exe = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const errors = [];

// ---- portrait: vertical gameplay, no gate ----
async function runPortrait() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push('portrait: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('portrait: ' + String(e)));
  await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });
  await page.evaluate(() => window.__game.start());
  const before = await page.evaluate(() => ({ o: window.__game.orientation(), hour: window.__game.state().hour,
    joy: getComputedStyle(document.getElementById('joystick')).display !== 'none',
    hand: getComputedStyle(document.getElementById('btn-interact')).display !== 'none',
    rotateBtn: document.getElementById('btn-rotate').textContent }));
  await page.waitForTimeout(2500);
  const after = await page.evaluate(() => ({ o: window.__game.orientation(), hour: window.__game.state().hour }));
  await page.screenshot({ path: 'screenshots/mobile-portrait-vertical.png' });
  // auto-rotate toggle: ON persists + label flips; OFF unlocks again
  const toggle = await page.evaluate(() => {
    document.getElementById('btn-rotate').click();
    const on = { auto: window.__game.autoRotate(), label: document.getElementById('btn-rotate').textContent,
      saved: localStorage.getItem('naija-mart-auto-rotate') };
    document.getElementById('btn-rotate').click();
    return { on, off: window.__game.autoRotate() };
  });
  console.log('portrait vertical', JSON.stringify({ before, after, toggle }));
  await ctx.close();
  return before.o.portrait && !before.o.gateVisible && before.joy && before.hand
    && after.hour > before.hour && toggle.on.auto && toggle.on.saved === '1' && !toggle.off;
}

// ---- landscape: full touch flow ----
async function runLandscape() {
  const viewport = { width: 844, height: 390 }, name = 'landscape-844x390';
  const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  page.on('pageerror', (e) => errors.push(name + ': ' + String(e)));
  await page.goto('http://localhost:4174/?reset=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game?.state().modelsReady, null, { timeout: 180000 });
  await page.evaluate(() => {
    const g = window.__game; g.start(); g.setCustSpeed(6);
    g.buyFurniture('checkout'); g.setPlacement(5.4, 4.6, -0.5); g.confirmPlacement();
    g.buyFurniture('shelf'); g.setPlacement(-5, -2.5, 0.35); g.confirmPlacement();
    g.buyFurniture('fridge'); g.setPlacement(-6, -6.6, 0); g.confirmPlacement();
    g.orderStock('noodles'); g.fastForwardDelivery();
    g.teleport(0, 5.6, 0);
  });
  await page.waitForFunction(()=>{window.__game.fastForwardDelivery(); return window.__game.state().delivery.delivered>=1 && !window.__game.state().delivery.carrying;},null,{timeout:240000});
  const dropInfo = await page.evaluate(() => {
    const g = window.__game; const b = g.boxPos('noodles');
    if (b) { g.teleport(b.x, b.z + 1.3, 3.14); g.interact(); }
    const dropVisible = getComputedStyle(document.getElementById('btn-drop')).display !== 'none' &&
      !document.getElementById('btn-drop').classList.contains('hidden');
    const carrying = g.state().carrying;
    document.getElementById('btn-drop').click();
    return { carrying, dropVisible, afterDrop: g.state().carrying, boxes: g.state().boxDetails };
  });
  console.log(name + ' drop', JSON.stringify(dropInfo));
  await page.evaluate(() => { const g = window.__game; g.teleport(-5, 0.6, 0); g.player.pitch = -0.08; });
  await page.waitForTimeout(700);
  const longPress = await page.evaluate(async () => {
    const g = window.__game;
    const pt = g.furnitureScreen('shelf');
    const canvas = document.querySelector('#app canvas');
    const opts = { pointerId: 77, pointerType: 'touch', isPrimary: true, clientX: pt.x, clientY: pt.y, bubbles: true };
    canvas.dispatchEvent(new PointerEvent('pointerdown', opts));
    await new Promise(r => setTimeout(r, 800));
    const menu = g.state().furnitureMenu;
    const visible = !document.getElementById('furniture-menu').classList.contains('hidden');
    canvas.dispatchEvent(new PointerEvent('pointerup', opts));
    document.getElementById('furniture-menu-move').click();
    const placing = g.state().placing;
    const moving = g.state().placingMoving;
    document.getElementById('place-cancel').click();
    return { pt, menu, visible, placing, moving, after: g.state().placing };
  });
  console.log(name + ' long-press shelf', JSON.stringify(longPress));
  const info = await page.evaluate(() => ({
    joy: getComputedStyle(document.getElementById('joystick')).display !== 'none',
    hand: getComputedStyle(document.getElementById('btn-interact')).display !== 'none',
    sprint: getComputedStyle(document.getElementById('btn-sprint')).display !== 'none',
    gateVisible: window.__game.orientation().gateVisible,
    render: window.__game.renderInfo(),
    state: window.__game.state(),
  }));
  console.log(name, JSON.stringify(info));
  await page.screenshot({ path: 'screenshots/mobile-landscape.png' });
  await ctx.close();
  return { ...info, dropInfo, longPress };
}

const portraitOk = await runPortrait();
const landscape = await runLandscape();
const ok = portraitOk && landscape.joy && landscape.hand && !landscape.gateVisible
  && landscape.dropInfo.dropVisible && !landscape.dropInfo.afterDrop
  && landscape.longPress.menu === 'shelf' && landscape.longPress.visible && landscape.longPress.moving
  && errors.length === 0;
console.log(ok ? 'PASS either-way: portrait vertical playable + auto-rotate toggle, landscape controls, zero errors' : 'FAIL mobile ' + errors.join(' | '));
if (!ok) process.exitCode = 1;
await browser.close();
