#!/usr/bin/env node
/**
 * Export Studio on the real route: creates a design at /studio/new?garment=<id>, opens the
 * Export Studio with Ctrl+E, downloads a keepsake and checks its PNG size.
 *
 *   node scripts/qa/export-ui/route.mjs <screenshotDir> [--garment=lehenga]
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [outArg, ...rest] = process.argv.slice(2);
const outDir = resolve(outArg ?? 'export-ui-route');
mkdirSync(outDir, { recursive: true });
const garment = rest.find((a) => a.startsWith('--garment='))?.slice(10) ?? 'lehenga';
const logs = [];
const failures = [];
const check = (label, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(label);
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })).newPage();
page.on('console', (m) => m.type() === 'error' && logs.push(`[console.error] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
try {
  await page.goto(`http://localhost:5173/studio/new?garment=${garment}`, { waitUntil: 'networkidle', timeout: 45_000 });
  await page.waitForURL(/\/studio\/prj_/, { timeout: 20_000 });
  await page.waitForTimeout(4000);
  await page.keyboard.press('Control+e');
  const dialog = page.getByRole('dialog');
  await dialog.waitFor({ timeout: 10_000 });
  await page.waitForTimeout(4000);
  await page.screenshot({ path: join(outDir, `route-${garment}.png`) });
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), dialog.getByRole('button', { name: 'Download PNG' }).click()]);
  const path = join(outDir, file.suggestedFilename());
  await file.saveAs(path);
  const buffer = readFileSync(path);
  const size = buffer.toString('latin1', 12, 16) === 'IHDR' ? { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) } : null;
  check('keepsake from the studio route is a 600 × 1800 bookmark PNG', size?.width === 600 && size?.height === 1800, `${file.suggestedFilename()} ${JSON.stringify(size)}`);
} catch (error) {
  failures.push(error.message);
  console.log(`FAIL  script — ${error.message}`);
} finally {
  await browser.close();
}
console.log(logs.length ? logs.join('\n') : 'no console errors');
if (failures.length || logs.length) process.exitCode = 1;
