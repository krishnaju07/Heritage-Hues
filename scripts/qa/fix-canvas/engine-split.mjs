#!/usr/bin/env node
// Engine probe: how a cold render at a new scale splits (fold field, prepare, the rest), and the cost at a warmed scale after a region edit.
//   node scripts/qa/fix-canvas/engine-split.mjs
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto('http://localhost:5173/lab.html?view=canvas-playground&motifs=0&garment=kurta', { waitUntil: 'load', timeout: 90000 });
await page.waitForSelector('[aria-roledescription="design canvas"] canvas', { timeout: 60000 });
await page.waitForTimeout(4000);
const out = await page.evaluate(async () => {
  const g = await import('/src/engine/garment/index.js');
  const f = await import('/src/engine/fabric/index.js');
  const m = await import('/src/engine/motif/index.js');
  const garments = await import('/src/assets/garments/index.js');
  const { useProjectStore } = window.__canvasLab;
  const project = useProjectStore.getState().project;
  const garment = garments.getGarment(project.garmentId);
  const view = garment.views.front;
  const resolvers = m.createResolvers({});
  const lines = [];
  for (const scale of [1, 1.5, 0.4444]) {
    const w = Math.round(1200 * scale), h = Math.round(1500 * scale);
    let t = performance.now();
    f.getFoldField(garment.id, 'front', view, { width: w, height: h, scale });
    const fold = performance.now() - t;
    t = performance.now();
    const assets = await g.prepareGarmentAssets(project, garment, 'front', { scale, resolvers, includeMotifs: false });
    const prep = performance.now() - t;
    t = performance.now();
    g.renderEditorLayers(project, garment, 'front', { scale, assets });
    const rest = performance.now() - t;
    // edit a region colour, render again at the warmed scale
    const rid = Object.keys(project.regions)[0];
    const edited = { ...project, regions: { ...project.regions, [rid]: { ...project.regions[rid], color: '#335577' } } };
    t = performance.now();
    g.renderEditorLayers(edited, garment, 'front', { scale, assets });
    const afterEdit = performance.now() - t;
    lines.push(`scale ${scale}: fold field ${fold.toFixed(0)} ms, prepare ${prep.toFixed(0)} ms, rest of first render ${rest.toFixed(0)} ms, warmed + one region edited ${afterEdit.toFixed(0)} ms`);
  }
  return lines;
});
console.log(out.join('\n'));
await browser.close();
