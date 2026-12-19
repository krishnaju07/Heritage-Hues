#!/usr/bin/env node
/**
 * Profile paintPrintLayer through each warp in real Chrome (served by the running Vite dev
 * server): prints the median ms for a 1000 × 1250 px region, cold and warm.
 *
 *   node scripts/qa/engine-print/warp-profile.mjs [--base=http://localhost:5173]
 */
import { chromium } from 'playwright';

const base = process.argv.find((a) => a.startsWith('--base='))?.slice(7) ?? 'http://localhost:5173';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
try {
  await page.goto(`${base}/lab.html`, { waitUntil: 'networkidle' });
  const result = await page.evaluate(async () => {
    const { paintPrintLayer } = await import('/src/engine/pattern/index.js');
    const motif = document.createElement('canvas');
    motif.width = 128;
    motif.height = 128;
    const m = motif.getContext('2d');
    m.fillStyle = '#b3362f';
    m.beginPath();
    m.arc(64, 64, 52, 0, Math.PI * 2);
    m.fill();
    const canvas = document.createElement('canvas');
    canvas.width = 1000;
    canvas.height = 1250;
    const ctx = canvas.getContext('2d');
    const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const flush = () => {
      probe.drawImage(canvas, 0, 0, 1, 1, 0, 0, 1, 1);
      probe.getImageData(0, 0, 1, 1);
    };
    const bounds = { x: 0, y: 0, width: 1000, height: 1250 };
    const time = (fn) => {
      const start = performance.now();
      fn();
      flush();
      return performance.now() - start;
    };
    const median = (fn) => {
      const t = Array.from({ length: 9 }, () => time(fn)).sort((a, b) => a - b);
      return t[4];
    };
    const out = {};
    const warps = {
      none: { type: 'none' },
      flare: { type: 'flare', apex: [500, -400], spread: 0.7 },
      drape: { type: 'drape', angle: 12, amount: 0.6 },
    };
    for (const [name, warp] of Object.entries(warps)) {
      let size = 64;
      // Cold: a new layer each call (nothing reusable); warm: the same layer again.
      const cold = median(() => {
        size += 1;
        paintPrintLayer(ctx, { layer: { repeat: 'grid', size, spacingX: 10, spacingY: 10 }, bounds, warp, scale: 1, image: motif });
      });
      const layer = { repeat: 'grid', size: 64, spacingX: 10, spacingY: 10 };
      const warm = median(() => paintPrintLayer(ctx, { layer, bounds, warp, scale: 1, image: motif }));
      out[name] = { cold: cold.toFixed(2), warm: warm.toFixed(2) };
    }
    return out;
  });
  console.table(result);
} finally {
  await browser.close();
}
