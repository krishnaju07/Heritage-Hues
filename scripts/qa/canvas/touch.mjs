#!/usr/bin/env node
// Touch gestures via CDP: one-finger pan on empty space, two-finger pinch zoom, tap to select.
// node scripts/qa/canvas/touch.mjs <outDir>
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const [outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto('http://localhost:5173/lab.html?view=canvas-playground&motifs=2&garment=kurta', { waitUntil: 'load', timeout: 60000 });
await page.waitForSelector('[aria-roledescription="design canvas"] canvas');
await page.waitForTimeout(3000);
const cdp = await context.newCDPSession(page);
const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, i) => ({ x: p.x, y: p.y, id: i + 1 })) });
const view = () => page.evaluate(() => { const e = window.__canvasLab.useEditorStore.getState(); return { zoom: e.zoom, pan: e.pan, selection: e.selection }; });

let v0 = await view();
// one finger pan on the workspace (left margin)
await touch('touchStart', [{ x: 30, y: 400 }]);
for (let i = 1; i <= 8; i += 1) await touch('touchMove', [{ x: 30 + i * 10, y: 400 + i * 5 }]);
await touch('touchEnd', []);
await page.waitForTimeout(300);
let v1 = await view();
console.log(`one-finger pan: Δ ${(v1.pan.x - v0.pan.x).toFixed(1)}, ${(v1.pan.y - v0.pan.y).toFixed(1)} (expect ≈ 80, 40)`);

// pinch out around the centre
await touch('touchStart', [{ x: 160, y: 420 }, { x: 230, y: 420 }]);
for (let i = 1; i <= 10; i += 1) await touch('touchMove', [{ x: 160 - i * 7, y: 420 }, { x: 230 + i * 7, y: 420 }]);
await touch('touchEnd', []);
await page.waitForTimeout(400);
const v2 = await view();
console.log(`pinch: zoom ${v1.zoom.toFixed(3)} → ${v2.zoom.toFixed(3)} (expect ≈ ×3)`);
await page.screenshot({ path: `${outDir}/t1-pinched.png` });

// tap a region
await page.evaluate(() => window.__canvasLab.useEditorStore.getState().fitToScreen());
await page.waitForTimeout(600);
const c = await page.evaluate(() => { const r = document.querySelector('[aria-roledescription="design canvas"]').getBoundingClientRect(); const e = window.__canvasLab.useEditorStore.getState(); return { x: r.left + e.pan.x + 600 * e.zoom, y: r.top + e.pan.y + 1100 * e.zoom }; });
await page.touchscreen.tap(c.x, c.y);
await page.waitForTimeout(400);
console.log('tap selects:', JSON.stringify((await view()).selection));
await page.screenshot({ path: `${outDir}/t2-tapped.png` });
console.log(errors.length ? `errors:\n${errors.join('\n')}` : 'no console errors');
await browser.close();
