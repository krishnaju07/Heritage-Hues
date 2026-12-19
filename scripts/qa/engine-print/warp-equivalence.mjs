#!/usr/bin/env node
/**
 * Pixel check in real Chrome: a flare with a vanishing spread must reproduce the unwarped print
 * (both the tile-sampling path used by tiling repeats and the raster path used by the others),
 * and a drape with a vanishing amount likewise. Prints mean / max channel differences.
 *
 *   node scripts/qa/engine-print/warp-equivalence.mjs [--base=http://localhost:5173]
 */
import { chromium } from 'playwright';

const base = process.argv.find((a) => a.startsWith('--base='))?.slice(7) ?? 'http://localhost:5173';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  await page.goto(`${base}/lab.html`, { waitUntil: 'networkidle' });
  const rows = await page.evaluate(async () => {
    const { paintPrintLayer } = await import('/src/engine/pattern/index.js');
    const motif = document.createElement('canvas');
    motif.width = 96;
    motif.height = 96;
    const m = motif.getContext('2d');
    m.fillStyle = '#b3362f';
    m.fillRect(10, 10, 50, 30);
    m.fillStyle = '#1f2a44';
    m.beginPath();
    m.arc(60, 60, 26, 0, Math.PI * 2);
    m.fill();
    const bounds = { x: 40, y: 30, width: 420, height: 520 };
    const render = (layer, warp) => {
      const canvas = document.createElement('canvas');
      canvas.width = 500;
      canvas.height = 600;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#f4efe6';
      ctx.fillRect(0, 0, 500, 600);
      ctx.save();
      ctx.beginPath();
      ctx.rect(bounds.x + 4, bounds.y + 4, bounds.width - 8, bounds.height - 8);
      ctx.clip();
      paintPrintLayer(ctx, { layer, bounds, grain: 7, warp, scale: 1, image: motif });
      ctx.restore();
      return ctx.getImageData(0, 0, 500, 600).data;
    };
    const compare = (a, b) => {
      let sum = 0;
      let max = 0;
      for (let i = 0; i < a.length; i += 1) {
        const d = Math.abs(a[i] - b[i]);
        sum += d;
        if (d > max) max = d;
      }
      return { mean: (sum / a.length).toFixed(3), max };
    };
    const layers = {
      'grid (tile path)': { repeat: 'grid', size: 70, spacingX: 14, spacingY: 9, rotation: 20, angle: 11, offsetX: 13, offsetY: -7 },
      'mirror (tile path)': { repeat: 'mirror', size: 60, spacingX: 8, spacingY: 8, rotation: 30 },
      'scatter (raster path)': { repeat: 'scatter', size: 50, scatter: { seed: 3, density: 0.5, jitter: 0.6 } },
    };
    const out = [];
    for (const [name, layer] of Object.entries(layers)) {
      const flat = render(layer, { type: 'none' });
      out.push({ case: `${name} vs flare 1e-6`, ...compare(flat, render(layer, { type: 'flare', apex: [250, -200], spread: 1e-6 })) });
      out.push({ case: `${name} vs drape 1e-6`, ...compare(flat, render(layer, { type: 'drape', angle: 0, amount: 1e-6 })) });
    }
    return out;
  });
  console.table(rows);
} finally {
  await browser.close();
}
