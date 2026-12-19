#!/usr/bin/env node
/**
 * engine-render QA: cold cost of the shading sub-steps (fold field, occlusion, sheen, overlays) for a view.
 *   node scripts/qa/engine-render/shading.mjs [--garment=kurta] [--side=front] [--scale=0.8333]
 */
import { chromium } from 'playwright';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
await page.goto(`${process.env.BASE_URL ?? 'http://localhost:5173'}/lab.html`, { waitUntil: 'networkidle', timeout: 180000 });
const rows = await page.evaluate(
  async ({ garmentId, viewId, scale }) => {
    const { getGarment } = await import('/src/assets/garments/index.js');
    const fabric = await import('/src/engine/fabric/index.js');
    const view = getGarment(garmentId).views[viewId];
    const width = Math.round(1200 * scale);
    const height = Math.round(1500 * scale);
    const sink = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
    const flush = (canvas) => {
      sink.drawImage(canvas, 0, 0);
      sink.getImageData(0, 0, 1, 1);
    };
    const out = [];
    const time = (label, fn) => {
      const t = performance.now();
      const result = fn();
      if (result?.width) flush(result);
      out.push([label, performance.now() - t]);
      return result;
    };
    const field = time('fold field', () => fabric.getFoldField(garmentId, viewId, view, { width, height, scale }).shade);
    time('fold field, cell 4', () => fabric.getFoldField(garmentId, viewId, view, { width: 720, height: 900, scale: 0.6 }).shade);
    time('fold field, cell 2', () => fabric.getFoldField(garmentId, viewId, view, { width: 1500, height: 1875, scale: 1.25 }).shade);
    time('flatten folds', () => fabric.foldPolylines(view).length && null);
    time('occlusion', () => fabric.getAmbientOcclusion(view, { width, height, scale }));
    time('occlusion (cached)', () => fabric.getAmbientOcclusion(view, { width, height, scale }));
    const f = fabric.getFoldField(garmentId, viewId, view, { width, height, scale });
    time('sheen (silk)', () => fabric.getSheenCanvas(f, { strength: 0.72, angle: 24, width: 0.42 }, 'satin'));
    time('texture tile (silk)', () => fabric.getFabricTexture('silk', { scale, seed: 7 }));
    time('texture tile (cotton)', () => fabric.getFabricTexture('cotton', { scale, seed: 7 }));
    return out.concat([['field cells', f.cols * f.rows], ['regions', view.regions.length], ['folds', view.folds.length], ['has field', field ? 1 : 0]]);
  },
  { garmentId: arg('garment', 'kurta'), viewId: arg('side', 'front'), scale: Number(arg('scale', '0.8333')) },
);
for (const [label, value] of rows) console.log(`${label.padEnd(24)} ${typeof value === 'number' ? value.toFixed(1) : value}`);
await browser.close();
