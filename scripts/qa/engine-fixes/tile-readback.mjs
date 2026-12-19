#!/usr/bin/env node
/**
 * engine-fixes QA: cost of reading a repeat tile's pixels (pattern/tileSample.js readTilePixels) in
 * the default (GPU canvas) headless Chrome: the tile canvas itself vs a willReadFrequently scratch.
 *   node scripts/qa/engine-fixes/tile-readback.mjs
 */
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
const warnings = [];
page.on('console', (m) => {
  if (m.type() === 'warning' || m.type() === 'error') warnings.push(m.text());
});
await page.goto('http://localhost:5173/lab.html?view=engine-render-compare&noop=1', { waitUntil: 'networkidle', timeout: 180000 });
const out = await page.evaluate(async () => {
  const pattern = await import('/src/engine/pattern/index.js');
  const sample = await import('/src/engine/pattern/tileSample.js');
  const motif = await import('/src/engine/motif/index.js');
  const resolvers = motif.createResolvers({});
  const image = await motif.loadSourceImage({ kind: 'motif', motifId: 'paisley-buta' }, {}, 512, resolvers);
  const rows = [];
  for (const [size, ps] of [[96, 2], [160, 3], [220, 4]]) {
    const layer = { id: 'l', source: { kind: 'motif', motifId: 'paisley-buta' }, repeat: 'half-drop', size, spacingX: 20, spacingY: 20, visible: true, opacity: 1 };
    const tile = pattern.renderTile(layer, image, ps);
    // Draw something with the tile first so it is a live (GPU) canvas with pending work.
    const probe = document.createElement('canvas');
    probe.width = 64;
    probe.height = 64;
    probe.getContext('2d').drawImage(tile, 0, 0);
    const t0 = performance.now();
    const pixels = sample.readTilePixels(tile);
    const t1 = performance.now();
    const again = sample.readTilePixels(tile);
    rows.push({ tile: `${tile.width}x${tile.height}`, mp: ((tile.width * tile.height) / 1e6).toFixed(2), firstMs: (t1 - t0).toFixed(1), cached: again === pixels });
  }
  return rows;
});
console.table(out);
const readbackWarnings = warnings.filter((w) => /willReadFrequently|readback/i.test(w));
console.log(`readback warnings: ${readbackWarnings.length}${readbackWarnings.length ? `\n  ${readbackWarnings.join('\n  ')}` : ''}`);
await browser.close();
