#!/usr/bin/env node
// How long the canvas playground takes to show its canvas, per theme (dev server load check).
//   node scripts/qa/fix-canvas/load-time.mjs [light|dark ...]
import { chromium } from 'playwright';
const themes = process.argv.slice(2).length ? process.argv.slice(2) : ['light', 'dark'];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const theme of themes) {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const t0 = Date.now();
  await page.goto(`http://localhost:5173/lab.html?view=canvas-playground&motifs=6&garment=kurta&theme=${theme}`, { waitUntil: 'load', timeout: 120000 });
  const loaded = Date.now() - t0;
  await page.waitForSelector('[aria-roledescription="design canvas"] canvas', { timeout: 120000 });
  console.log(`${theme}: load event ${(loaded / 1000).toFixed(1)} s, canvas ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await page.context().close();
}
await browser.close();
