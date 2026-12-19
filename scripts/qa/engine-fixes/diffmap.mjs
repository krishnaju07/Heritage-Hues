#!/usr/bin/env node
/**
 * engine-fixes QA: where do two PNGs differ? Writes an amplified diff map and prints the bounding
 * box, a 6×6 grid of changed-pixel counts and the largest differences.
 *   node scripts/qa/engine-fixes/diffmap.mjs <a.png> <b.png> <out.png>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const [a, b, out] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
const result = await page.evaluate(async ({ a, b }) => {
  const load = async (b64) => {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0);
    return { w: bitmap.width, h: bitmap.height, data: ctx.getImageData(0, 0, bitmap.width, bitmap.height).data };
  };
  const [x, y] = await Promise.all([load(a), load(b)]);
  const canvas = new OffscreenCanvas(x.w, x.h);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(x.w, x.h);
  let minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
  const grid = Array.from({ length: 36 }, () => 0);
  const top = [];
  for (let i = 0; i < x.data.length; i += 4) {
    const d = Math.max(Math.abs(x.data[i] - y.data[i]), Math.abs(x.data[i + 1] - y.data[i + 1]), Math.abs(x.data[i + 2] - y.data[i + 2]), Math.abs(x.data[i + 3] - y.data[i + 3]));
    const p = i / 4;
    const px = p % x.w;
    const py = Math.floor(p / x.w);
    const g = x.data[i] * 0.3 + x.data[i + 1] * 0.59 + x.data[i + 2] * 0.11;
    img.data[i] = d ? 255 : g * 0.35;
    img.data[i + 1] = d ? Math.max(0, 255 - d * 8) : g * 0.35;
    img.data[i + 2] = d ? 0 : g * 0.35;
    img.data[i + 3] = 255;
    if (!d) continue;
    minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py);
    grid[Math.min(5, Math.floor((py / x.h) * 6)) * 6 + Math.min(5, Math.floor((px / x.w) * 6))] += 1;
    if (d > 8 && top.length < 12) top.push({ px, py, d, a: [...x.data.slice(i, i + 4)], b: [...y.data.slice(i, i + 4)] });
  }
  ctx.putImageData(img, 0, 0);
  const blob = await canvas.convertToBlob({ type: 'image/png' });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { png: btoa(s), box: [minX, minY, maxX, maxY], grid, top };
}, { a: readFileSync(a).toString('base64'), b: readFileSync(b).toString('base64') });
writeFileSync(out, Buffer.from(result.png, 'base64'));
console.log('bbox', result.box.join(','));
for (let r = 0; r < 6; r += 1) console.log(result.grid.slice(r * 6, r * 6 + 6).map((n) => String(n).padStart(7)).join(''));
for (const t of result.top) console.log(JSON.stringify(t));
await browser.close();
