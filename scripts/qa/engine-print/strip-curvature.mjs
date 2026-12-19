#!/usr/bin/env node
/**
 * Render a synthetic strip (crisp horizontal rules and vertical ticks) in strip mode along tight
 * curves at 3× device pixels, straight off the dev server, to inspect slicing for kinks or seams.
 *
 *   node scripts/qa/engine-print/strip-curvature.mjs <out.png> [--base=http://localhost:5173]
 */
import { chromium } from 'playwright';

const out = process.argv[2];
if (!out) {
  console.error('usage: node scripts/qa/engine-print/strip-curvature.mjs <out.png>');
  process.exit(2);
}
const base = process.argv.find((a) => a.startsWith('--base='))?.slice(7) ?? 'http://localhost:5173';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1 });
  await page.goto(`${base}/lab.html`, { waitUntil: 'networkidle' });
  const dataUrl = await page.evaluate(async () => {
    const { paintBorder } = await import('/src/engine/border/index.js');
    const art = document.createElement('canvas');
    art.width = 240;
    art.height = 120;
    const a = art.getContext('2d');
    a.fillStyle = '#f3ead8';
    a.fillRect(0, 0, 240, 120);
    a.fillStyle = '#1f2c55';
    for (const y of [8, 30, 56, 82, 106]) a.fillRect(0, y, 240, 4);
    a.fillStyle = '#a3262a';
    for (let x = 0; x < 240; x += 24) a.fillRect(x + 10, 14, 4, 92);
    const scale = 3;
    const canvas = document.createElement('canvas');
    canvas.width = 900 * scale / 3;
    canvas.height = 700 * scale / 3;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const style = {
      visible: true,
      width: 48,
      background: null,
      lines: { outer: { visible: true, width: 1, color: '#000', inset: 0 }, inner: { visible: true, width: 1, color: '#000', inset: 0 } },
      layers: [{ visible: true, mode: 'strip', source: { kind: 'motif', motifId: 'x' }, size: 1, spacing: 0 }],
    };
    // Tight S-bend and a small closed ring (radius 60, band 48 → inner radius 36).
    paintBorder(ctx, { viewBorder: { path: 'M10 150 C60 30 140 30 160 120 S220 220 290 90', side: 'left' }, style, scale, getImage: () => art });
    paintBorder(ctx, { viewBorder: { path: 'M90 170 A60 60 0 1 1 210 170 A60 60 0 1 1 90 170 Z', side: 'left' }, style, scale, getImage: () => art });
    return canvas.toDataURL('image/png');
  });
  const { writeFileSync } = await import('node:fs');
  writeFileSync(out, Buffer.from(dataUrl.split(',')[1], 'base64'));
  console.log(`saved ${out}`);
} finally {
  await browser.close();
}
