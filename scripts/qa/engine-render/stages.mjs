#!/usr/bin/env node
/**
 * engine-render QA: cold cost of each compositor stage at 1000 × 1250 for one garment view
 * (fresh scale per measurement so every cache misses; GPU flushed by a pixel read).
 *
 *   node scripts/qa/engine-render/stages.mjs [--garment=lehenga] [--side=front]
 */
import { chromium } from 'playwright';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
await page.goto(`${process.env.BASE_URL ?? 'http://localhost:5173'}/lab.html`, { waitUntil: 'networkidle', timeout: 180000 });
const rows = await page.evaluate(
  async ({ garmentId, viewId }) => {
    const { getGarment } = await import('/src/assets/garments/index.js');
    const { createProject } = await import('/src/model/index.js');
    const { createResolvers } = await import('/src/engine/motif/index.js');
    const engine = await import('/src/engine/garment/index.js');
    const garment = getGarment(garmentId);
    const project = createProject({ garmentId });
    const resolvers = createResolvers({ getAsset: () => null });
    const stages = [
      ['stage + shadow', { base: false, prints: false, borders: false, motifs: false, shading: false, texture: false, details: false }],
      ['+ regions & prints', { borders: false, motifs: false, shading: false, texture: false, details: false }],
      ['+ borders', { motifs: false, shading: false, texture: false, details: false }],
      ['+ shading', { motifs: false, texture: false, details: false }],
      ['+ texture', { motifs: false, details: false }],
      ['+ details (all)', {}],
    ];
    const out = [];
    let nudge = 0;
    for (const [label, layers] of stages) {
      nudge += 0.0001;
      const scale = 0.8333 + nudge;
      const assets = await engine.prepareGarmentAssets(project, garment, viewId, { scale, resolvers });
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(1200 * scale), height: Math.round(1500 * scale) });
      const ctx = canvas.getContext('2d');
      const t = performance.now();
      engine.renderGarment(ctx, { project, garment, viewId, scale, assets, layers });
      ctx.getImageData(0, 0, 1, 1);
      const cold = performance.now() - t;
      const t2 = performance.now();
      engine.renderGarment(ctx, { project, garment, viewId, scale, assets, layers });
      ctx.getImageData(0, 0, 1, 1);
      out.push([label, cold, performance.now() - t2]);
    }
    return out;
  },
  { garmentId: arg('garment', 'lehenga'), viewId: arg('side', 'front') },
);
for (const [label, cold, warm] of rows) console.log(`${label.padEnd(22)} cold ${cold.toFixed(1).padStart(7)}  warm ${warm.toFixed(1).padStart(7)} ms`);
await browser.close();
