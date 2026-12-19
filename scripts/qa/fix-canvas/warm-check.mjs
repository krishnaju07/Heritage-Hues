#!/usr/bin/env node
// Is the next render scale warm after the canvas rests? Times one engine render per scale in the playground.
//   node scripts/qa/fix-canvas/warm-check.mjs [--idle=12000] [--dpr=1]
import { chromium } from 'playwright';
const rest = process.argv.slice(2);
const flag = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: Number(flag('dpr', 1)) })).newPage();
await page.goto('http://localhost:5173/lab.html?view=canvas-playground&motifs=6&garment=kurta', { waitUntil: 'load', timeout: 90000 });
await page.waitForSelector('[aria-roledescription="design canvas"] canvas', { timeout: 60000 });
await page.waitForTimeout(Number(flag('idle', 12000)));
const out = await page.evaluate(async () => {
  const g = await import('/src/engine/garment/index.js');
  const { getGarment } = await import('/src/assets/garments/index.js');
  const { createResolvers } = await import('/src/engine/motif/index.js');
  const project = window.__canvasLab.useProjectStore.getState().project;
  const garment = getGarment(project.garmentId);
  const lines = [];
  for (const scale of [0.666667, 1, 1.5, 0.444444]) {
    const assets = await g.prepareGarmentAssets(project, garment, 'front', { scale, resolvers: createResolvers({}), includeMotifs: false });
    const t = performance.now();
    g.renderEditorLayers(project, garment, 'front', { scale, assets });
    lines.push(`scale ${scale}: ${(performance.now() - t).toFixed(0)} ms`);
  }
  return lines;
});
console.log(out.join('\n'));
await browser.close();
