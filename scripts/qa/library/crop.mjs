#!/usr/bin/env node
/**
 * Library QA helper: crop regions of a reference image (zoomed) and sample colours.
 * No image library needed: headless Chrome does the decoding and canvas work.
 *
 *   node scripts/qa/library/crop.mjs <input.png> <outDir> <name>:<x>,<y>,<w>,<h>[@zoom] ...
 *        [--format=png|webp] [--quality=0.86] [--palette=8]
 *
 * For each region writes <outDir>/<name>.<format> and prints the region's dominant colours
 * (coarse 5-bit buckets, most frequent first) so palettes can be derived from the source.
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [input, outDir, ...rest] = process.argv.slice(2);
const flag = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const regions = rest
  .filter((a) => !a.startsWith('--'))
  .map((spec) => {
    const match = /^([\w-]+):(\d+),(\d+),(\d+),(\d+)(?:@([\d.]+))?$/.exec(spec);
    if (!match) throw new Error(`Bad region "${spec}", expected name:x,y,w,h[@zoom]`);
    const [, name, x, y, w, h, zoom] = match;
    return { name, x: +x, y: +y, w: +w, h: +h, zoom: zoom ? +zoom : 1 };
  });

if (!input || !outDir || regions.length === 0) {
  console.error('usage: node scripts/qa/library/crop.mjs <input.png> <outDir> name:x,y,w,h[@zoom] ...');
  process.exit(2);
}

const format = flag('format', 'png');
const quality = Number(flag('quality', '0.86'));
const paletteSize = Number(flag('palette', '8'));

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  // A data URL keeps the canvas untainted (file:// images are cross-origin), so pixels can be read.
  const src = `data:image/png;base64,${readFileSync(resolve(input)).toString('base64')}`;
  await page.setContent(`<!doctype html><body style="margin:0"><img src="${src}">`);
  await page.evaluate(() => document.images[0].decode());
  for (const region of regions) {
    const result = await page.evaluate(
      ({ region, format, quality, paletteSize }) => {
        const img = document.images[0];
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(region.w * region.zoom);
        canvas.height = Math.round(region.h * region.zoom);
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, region.x, region.y, region.w, region.h, 0, 0, canvas.width, canvas.height);
        const sample = document.createElement('canvas');
        sample.width = region.w;
        sample.height = region.h;
        const sctx = sample.getContext('2d');
        sctx.drawImage(img, region.x, region.y, region.w, region.h, 0, 0, region.w, region.h);
        const data = sctx.getImageData(0, 0, region.w, region.h).data;
        const buckets = new Map();
        for (let i = 0; i < data.length; i += 4) {
          const key = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
          const entry = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
          entry.n += 1;
          entry.r += data[i];
          entry.g += data[i + 1];
          entry.b += data[i + 2];
          buckets.set(key, entry);
        }
        const hex = (v) => Math.round(v).toString(16).padStart(2, '0');
        const total = region.w * region.h;
        const palette = [...buckets.values()]
          .sort((a, b) => b.n - a.n)
          .slice(0, paletteSize)
          .map((e) => `#${hex(e.r / e.n)}${hex(e.g / e.n)}${hex(e.b / e.n)} ${((e.n / total) * 100).toFixed(1)}%`);
        const mime = format === 'webp' ? 'image/webp' : 'image/png';
        return { dataUrl: canvas.toDataURL(mime, quality), palette };
      },
      { region, format, quality, paletteSize },
    );
    const file = resolve(outDir, `${region.name}.${format}`);
    writeFileSync(file, Buffer.from(result.dataUrl.split(',')[1], 'base64'));
    console.log(`${region.name}: ${result.palette.join('  ')}`);
  }
} finally {
  await browser.close();
}
