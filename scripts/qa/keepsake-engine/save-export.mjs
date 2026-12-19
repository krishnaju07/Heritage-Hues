#!/usr/bin/env node
/**
 * Save one keepsake export (PNG, plus PDF for the print tier) to a folder, via
 * the keepsake-qa lab view, so the real files can be inspected.
 *
 *   node scripts/qa/keepsake-engine/save-export.mjs <outDir> --format=a5-print --template=plate
 *        [--tier=print] [--look=01] [--ground=charcoal] [--base=http://localhost:5173]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [outDir] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const flag = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
if (!outDir) {
  console.error('usage: node scripts/qa/keepsake-engine/save-export.mjs <outDir> --format=<id> --template=<id> [--tier=print]');
  process.exit(2);
}
const job = {
  format: flag('format', 'a5-print'),
  template: flag('template', 'plate'),
  tier: flag('tier', 'digital'),
  look: flag('look', '01'),
  background: flag('ground', undefined),
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
const logs = [];
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
try {
  await page.goto(`${flag('base', 'http://localhost:5173')}/lab.html?view=keepsake-qa&run=none`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForFunction(() => typeof window.__keepsakeExportOne === 'function', null, { timeout: 30000 });
  const result = await page.evaluate((j) => window.__keepsakeExportOne(j), job);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, result.fileName), Buffer.from(result.png, 'base64'));
  console.log(`saved ${join(outDir, result.fileName)}`);
  if (result.pdf) {
    writeFileSync(join(outDir, result.pdfFileName), Buffer.from(result.pdf, 'base64'));
    console.log(`saved ${join(outDir, result.pdfFileName)}`);
  }
} catch (error) {
  console.log(`[script] ${error.message}`);
  process.exitCode = 1;
} finally {
  console.log(logs.length ? logs.join('\n') : 'no page errors');
  await browser.close();
}
