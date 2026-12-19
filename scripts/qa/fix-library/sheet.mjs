#!/usr/bin/env node
/**
 * Library QA: compose screenshots into 2 × 2 contact sheets, each image scaled to half size, so many
 * renders can be reviewed at once.
 *
 *   node scripts/qa/fix-library/sheet.mjs <outPrefix> <a.png> <b.png> ... [--cell=1080x1200]
 *
 * Writes <outPrefix>-1.png, <outPrefix>-2.png, ... and prints which images each sheet holds.
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const args = process.argv.slice(2);
const cellFlag = args.find((a) => a.startsWith('--cell='))?.slice(7) ?? '1080x1200';
const [prefix, ...files] = args.filter((a) => !a.startsWith('--'));
const [cellW, cellH] = cellFlag.split('x').map(Number);
if (!prefix || files.length === 0 || !(cellW > 0) || !(cellH > 0)) {
  console.error('usage: node scripts/qa/fix-library/sheet.mjs <outPrefix> <a.png> ... [--cell=WxH]');
  process.exit(2);
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: cellW * 2, height: cellH * 2 } });
  for (let i = 0; i < files.length; i += 4) {
    const group = files.slice(i, i + 4);
    const cells = group
      .map((file) => `<img src="data:image/png;base64,${readFileSync(file).toString('base64')}" style="width:${cellW}px;height:${cellH}px;object-fit:contain;display:block">`)
      .join('');
    await page.setContent(`<body style="margin:0;display:grid;grid-template-columns:${cellW}px ${cellW}px;background:#fff">${cells}</body>`);
    await page.waitForFunction(() => [...document.images].every((img) => img.complete));
    const out = `${prefix}-${i / 4 + 1}.png`;
    await page.screenshot({ path: out, fullPage: true });
    console.log(`${out}: ${group.map((f) => basename(f)).join(', ')}`);
  }
} finally {
  await browser.close();
}
