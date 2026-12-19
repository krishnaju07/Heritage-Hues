// Probe: engine cost of renderEditorLayers per render scale (first render vs cached). node scripts/qa/canvas/engine-cost.mjs [garment]
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto('http://localhost:5173/lab.html?view=canvas-playground&motifs=0&garment=' + (process.argv[2] ?? 'kurta'), { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(3000);
const result = await page.evaluate(async () => {
  const g = await import('/src/engine/garment/index.js');
  const m = await import('/src/engine/motif/index.js');
  const { useProjectStore } = window.__canvasLab;
  const project = useProjectStore.getState().project;
  const garments = await import('/src/assets/garments/index.js');
  const garment = garments.getGarment(project.garmentId);
  const resolvers = m.createResolvers({});
  const out = [];
  for (const scale of [0.3, 0.5, 0.6, 0.75, 0.9, 1.1, 1.3, 1.6, 1.1, 0.5]) {
    const t0 = performance.now();
    const assets = await g.prepareGarmentAssets(project, garment, 'front', { scale, resolvers, includeMotifs: false });
    const t1 = performance.now();
    g.renderEditorLayers(project, garment, 'front', { scale, assets });
    const t2 = performance.now();
    // second render same scale (cached fields)
    const p2 = { ...project, regions: { ...project.regions } };
    g.renderEditorLayers(p2, garment, 'front', { scale, assets });
    const t3 = performance.now();
    out.push(`scale ${scale}: prepare ${(t1 - t0).toFixed(0)} ms, first render ${(t2 - t1).toFixed(0)} ms, again ${(t3 - t2).toFixed(0)} ms`);
  }
  return out;
});
console.log(result.join('\n'));
await browser.close();
