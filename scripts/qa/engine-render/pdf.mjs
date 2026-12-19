#!/usr/bin/env node
/**
 * engine-render QA: generate a print PDF in the export lab, save the download and parse it with pypdf.
 *
 *   node scripts/qa/engine-render/pdf.mjs <outDir> [--garment=kurta]
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2];
if (!outDir) {
  console.error('usage: node scripts/qa/engine-render/pdf.mjs <outDir> [--garment=id]');
  process.exit(2);
}
const garment = process.argv.find((a) => a.startsWith('--garment='))?.slice(10) ?? '';
const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1400, height: 900 } });
const page = await context.newPage();
await page.goto(`${BASE}/lab.html?view=engine-render-export&run=pdf${garment ? `&garment=${garment}` : ''}`, { waitUntil: 'networkidle', timeout: 180000 });
await page.waitForSelector('[data-job="pdf"][data-status="done"]', { timeout: 120000 });
const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-job="pdf"] button:has-text("Download")')]);
const file = join(outDir, download.suggestedFilename());
await download.saveAs(file);
await browser.close();
console.log(`saved ${file}`);
const check = [
  'import sys',
  'from pypdf import PdfReader',
  'r = PdfReader(sys.argv[1])',
  'p = r.pages[0]',
  'print(len(r.pages), p.mediabox, "trim", p.trimbox, "bleed", p.bleedbox)',
  'im = p["/Resources"]["/XObject"]["/Im1"]',
  'print("title", r.metadata.title, "| image", im["/Width"], "x", im["/Height"], im["/Filter"], im["/ColorSpace"])',
].join('\n');
console.log(execFileSync('python', ['-I', '-c', check, file], { encoding: 'utf8' }));
