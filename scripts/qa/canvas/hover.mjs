#!/usr/bin/env node
// Hover / select highlights: hovers a border band and a region, clicks the band. node scripts/qa/canvas/hover.mjs <outDir> [garment] [gx,gy border point]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const [outDir, garment = 'saree', point = '840,1385'] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const [bx, by] = point.split(',').map(Number);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(`http://localhost:5173/lab.html?view=canvas-playground&motifs=0&garment=${garment}`, { waitUntil: 'load', timeout: 60000 });
await page.waitForSelector('[aria-roledescription="design canvas"] canvas');
await page.waitForTimeout(3000);
const toClient = (gx, gy) => page.evaluate(([x, y]) => {
  const r = document.querySelector('[aria-roledescription="design canvas"]').getBoundingClientRect();
  const e = window.__canvasLab.useEditorStore.getState();
  return { x: r.left + e.pan.x + x * e.zoom, y: r.top + e.pan.y + y * e.zoom };
}, [gx, gy]);
const b = await toClient(bx, by);
await page.mouse.move(b.x - 5, b.y - 5);
await page.mouse.move(b.x, b.y, { steps: 3 });
await page.waitForTimeout(400);
console.log('hover:', JSON.stringify(await page.evaluate(() => window.__canvasLab.useEditorStore.getState().hover)));
await page.screenshot({ path: `${outDir}/h1-border-hover.png` });
await page.mouse.click(b.x, b.y);
await page.waitForTimeout(400);
console.log('selection:', JSON.stringify(await page.evaluate(() => window.__canvasLab.useEditorStore.getState().selection)));
const r = await toClient(600, 800);
await page.mouse.move(r.x, r.y, { steps: 3 });
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/h2-border-selected-region-hover.png` });
await browser.close();
