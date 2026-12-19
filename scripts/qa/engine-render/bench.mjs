#!/usr/bin/env node
/**
 * engine-render QA: micro-benchmarks run inside Chrome against the dev server's modules
 * (pixel remap, readback, fold field build).
 *
 *   node scripts/qa/engine-render/bench.mjs
 */
import { chromium } from 'playwright';

const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
await page.goto(`${BASE}/lab.html`, { waitUntil: 'networkidle' });
const results = await page.evaluate(async () => {
  const { remapPixels } = await import('/src/engine/fabric/remap.js');
  const out = {};
  const w = 1000;
  const h = 1000;
  const src = new Uint8ClampedArray(w * h * 4).map((_, i) => (i % 4 === 3 ? 255 : i % 251));
  const cols = 400;
  const rows = 500;
  const grid = { cols, rows, cell: 3, dx: new Float32Array(cols * rows), dy: new Float32Array(cols * rows) };
  for (let i = 0; i < grid.dx.length; i += 1) {
    grid.dx[i] = Math.sin(i * 0.01) * 4;
    grid.dy[i] = Math.cos(i * 0.013) * 3;
  }
  for (let run = 0; run < 3; run += 1) {
    const dst = src.slice();
    const t = performance.now();
    remapPixels(src, dst, w, h, grid, { scale: 0.8333, amount: 0.7 });
    out[`remap 1M px run ${run}`] = performance.now() - t;
  }
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#a33';
  ctx.fillRect(0, 0, w, h);
  let t = performance.now();
  const image = ctx.getImageData(0, 0, w, h);
  out['getImageData 1M (cpu canvas)'] = performance.now() - t;
  t = performance.now();
  ctx.putImageData(image, 0, 0);
  out['putImageData 1M (cpu canvas)'] = performance.now() - t;
  const gpu = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
  gpu.fillRect(0, 0, w, h);
  t = performance.now();
  gpu.getImageData(0, 0, w, h);
  out['getImageData 1M (gpu canvas)'] = performance.now() - t;
  return out;
});
for (const [k, v] of Object.entries(results)) console.log(`${v.toFixed(1).padStart(8)} ms  ${k}`);
await browser.close();
