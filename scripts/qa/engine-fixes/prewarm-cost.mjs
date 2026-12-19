#!/usr/bin/env node
/**
 * engine-fixes QA: the zoom hitch with and without prewarm. For each garment, renderEditorLayers at a
 * new editor scale cold, versus the same call right after prewarm() at that scale, plus prewarm's
 * longest main-thread slice (Long Tasks API).
 *   node scripts/qa/engine-fixes/prewarm-cost.mjs [--garments=kurta,lehenga,saree]
 */
import { chromium } from 'playwright';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const garments = arg('garments', 'kurta,lehenga,saree,maxi-dress').split(',');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
await page.goto('http://localhost:5173/lab.html?view=engine-render-compare&noop=1', { waitUntil: 'networkidle', timeout: 180000 });
for (const id of garments) {
  const r = await page.evaluate(async (gid) => {
    const [{ getGarment }, kit, g, motif] = await Promise.all([
      import('/src/assets/garments/index.js'),
      import('/src/dev/views/engine-render-kit.js'),
      import('/src/engine/garment/index.js'),
      import('/src/engine/motif/index.js'),
    ]);
    const garment = getGarment(gid);
    const project = kit.labProject(garment);
    const resolvers = motif.createResolvers({});
    const flush = (stack) => stack.base.getContext('2d').getImageData(0, 0, 1, 1);
    const time = async (scale) => {
      const assets = await g.prepareGarmentAssets(project, garment, 'front', { scale, resolvers, includeMotifs: false });
      const t0 = performance.now();
      flush(g.renderEditorLayers(project, garment, 'front', { scale, assets }));
      return performance.now() - t0;
    };
    const out = {};
    // Cold renders at two new scales (images decoded first, so this is the engine's own cost).
    out.cold125 = await time(1.25);
    out.cold16 = await time(1.6);
    // Let the long-task entries of the cold renders arrive before observing prewarm.
    await new Promise((res) => setTimeout(res, 300));
    // Prewarm 0.9 on idle, then render it: the zoom step the canvas would take.
    const tasks = [];
    const observer = new PerformanceObserver((list) => list.getEntries().forEach((e) => tasks.push(e.duration)));
    observer.observe({ type: 'longtask' });
    const warm = await g.prewarm(project, garment, 'front', { scale: 0.9, resolvers });
    await new Promise((res) => setTimeout(res, 30));
    observer.disconnect();
    out.prewarmMs = warm.ms;
    out.prewarmLongest = tasks.length ? Math.max(...tasks) : 0;
    out.afterPrewarm09 = await time(0.9);
    const again = await g.prewarm(project, garment, 'front', { scale: 0.9, resolvers });
    out.secondPrewarm = `${again.reason} ${again.ms.toFixed(1)} ms`;
    return out;
  }, id);
  console.log(`${id.padEnd(11)} cold@1.25 ${r.cold125.toFixed(0).padStart(5)} ms · cold@1.6 ${r.cold16.toFixed(0).padStart(5)} ms · prewarm@0.9 ${r.prewarmMs.toFixed(0).padStart(5)} ms (longest slice ${r.prewarmLongest.toFixed(0)} ms) → render@0.9 after prewarm ${r.afterPrewarm09.toFixed(0).padStart(4)} ms · repeat prewarm: ${r.secondPrewarm}`);
}
await browser.close();
