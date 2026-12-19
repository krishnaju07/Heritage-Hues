#!/usr/bin/env node
/**
 * engine-render QA: crop a region of a large PNG at native resolution (for 4× export review).
 *
 *   node scripts/qa/engine-render/crop.mjs <input.png> <out.png> <x> <y> <width> <height>
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [input, out, ...box] = process.argv.slice(2);
const [x, y, width, height] = box.map(Number);
if (!input || !out || ![x, y, width, height].every(Number.isFinite)) {
  console.error('usage: node scripts/qa/engine-render/crop.mjs <input.png> <out.png> <x> <y> <width> <height>');
  process.exit(2);
}
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
await page.goto(pathToFileURL(resolve(input)).href);
const dataUrl = await page.evaluate(
  async ({ x, y, width, height }) => {
    const img = document.images[0] ?? document.querySelector('img');
    await img.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    canvas.getContext('2d').drawImage(img, x, y, width, height, 0, 0, width, height);
    return canvas.toDataURL('image/png');
  },
  { x, y, width, height },
);
writeFileSync(out, Buffer.from(dataUrl.split(',')[1], 'base64'));
console.log(`saved ${out} (${width}x${height} from ${x},${y})`);
await browser.close();
