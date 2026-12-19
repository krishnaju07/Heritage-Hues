#!/usr/bin/env node
/**
 * engine-render QA: run every export job in the export lab and report status, files and pixel sizes.
 *
 *   node scripts/qa/engine-render/exports.mjs [--garment=kurta] [--scale=1] [--shot=<png>] [--only=job,job] [--save=<dir>]
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const only = arg('only', '').split(',').filter(Boolean);
const saveDir = arg('save', '');
if (saveDir) mkdirSync(saveDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1400, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${BASE}/lab.html?view=engine-render-export&garment=${arg('garment', 'kurta')}&scale=${arg('scale', '1')}`, { waitUntil: 'networkidle', timeout: 180000 });
const jobs = (await page.$$eval('[data-job]', (nodes) => nodes.map((n) => n.dataset.job))).filter((j) => only.length === 0 || only.includes(j));
for (const job of jobs) {
  const started = Date.now();
  await page.click(`[data-job="${job}"] button:first-of-type`);
  await page.waitForSelector(`[data-job="${job}"]:is([data-status="done"], [data-status="error"])`, { timeout: 240000 });
  const report = await page.$eval(`[data-job="${job}"]`, (node) => ({
    status: node.dataset.status,
    error: node.querySelector('[data-error-code]')?.textContent ?? '',
    files: [...node.querySelectorAll('[data-result]')].map((f) => `${f.dataset.result} ${f.dataset.width}x${f.dataset.height}`),
  }));
  console.log(`${report.status.padEnd(5)} ${job.padEnd(14)} ${String(Date.now() - started).padStart(6)} ms  ${report.error || report.files.join(' | ')}`);
  if (saveDir && report.status === 'done') {
    for (const button of await page.$$(`[data-job="${job}"] [data-result] button`)) {
      const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
      await download.saveAs(join(saveDir, download.suggestedFilename()));
    }
  }
}
const shot = arg('shot', '');
if (shot) await page.screenshot({ path: shot, fullPage: true });
if (errors.length) console.log(errors.join('\n'));
await browser.close();
