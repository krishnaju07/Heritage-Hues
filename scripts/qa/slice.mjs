#!/usr/bin/env node
/**
 * Slice a tall full-page screenshot into viewport-sized crops so it can be
 * reviewed at readable size (no image library needed: Chrome does the cropping).
 *
 *   node scripts/qa/slice.mjs <input.png> <outDir> [--h=900] [--only=0,2,5]
 *
 * Writes <outDir>/<name>-<index>.png and prints each crop's y-range.
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [input, outDir, ...rest] = process.argv.slice(2);
if (!input || !outDir) {
  console.error('usage: node scripts/qa/slice.mjs <input.png> <outDir> [--h=900] [--only=0,2]');
  process.exit(2);
}
const flag = (name) => rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const sliceHeight = Number(flag('h') ?? 900);
const only = flag('only')?.split(',').map(Number);

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
// Wrap the image in a plain document: Chrome's own image viewer centres and rescales it.
const wrapper = resolve(outDir, '_slice.html');
writeFileSync(wrapper, `<!doctype html><body style="margin:0"><img src="${pathToFileURL(resolve(input)).href}" style="display:block">`);
await page.goto(pathToFileURL(wrapper).href);
await page.evaluate(() => document.images[0].decode());
const { width, height } = await page.evaluate(() => {
  const img = document.images[0];
  return { width: img.naturalWidth, height: img.naturalHeight };
});
await page.setViewportSize({ width, height: Math.min(sliceHeight, height) });

const name = basename(input, '.png');
const count = Math.ceil(height / sliceHeight);
for (let index = 0; index < count; index += 1) {
  if (only && !only.includes(index)) continue;
  const y = index * sliceHeight;
  const clipHeight = Math.min(sliceHeight, height - y);
  await page.screenshot({ path: `${outDir}/${name}-${index}.png`, fullPage: true, clip: { x: 0, y, width, height: clipHeight } });
  console.log(`${name}-${index}.png  y=${y}–${y + clipHeight}`);
}
await browser.close();
