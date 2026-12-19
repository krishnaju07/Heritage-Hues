#!/usr/bin/env node
/**
 * engine-render QA: renderGarment versus the live editor stack (base → motifs → overlays → details).
 * Opens the lab compare view for each view and prints the max channel difference per garment.
 *
 *   node scripts/qa/engine-render/compare.mjs [--garments=a,b] [--scale=0.5] [--threshold=2]
 *
 * Exit code 1 when any garment exceeds the threshold or fails to render.
 */
import { chromium } from 'playwright';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const garments = arg('garments', '');
const scale = arg('scale', '0.5');
const threshold = Number(arg('threshold', '2'));

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
let failed = false;
for (const view of ['front', 'back']) {
  const url = `${BASE}/lab.html?view=engine-render-compare&side=${view}&scale=${scale}${garments ? `&garments=${garments}` : ''}`;
  await page.goto(url, { waitUntil: 'networkidle', timeout: 180000 });
  await page.waitForSelector('#compare-summary[data-done="true"]', { timeout: 120000 });
  const results = JSON.parse(await page.getAttribute('#compare-summary', 'data-results'));
  for (const r of results) {
    const ok = r.status === 'ready' && r.maxDiff <= threshold;
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${view.padEnd(5)} ${r.id.padEnd(12)} max diff ${r.maxDiff ?? '-'}  changed px ${r.changed ?? '-'}  (${r.status})`);
  }
}
if (errors.length) {
  failed = true;
  console.log(errors.join('\n'));
}
await browser.close();
process.exitCode = failed ? 1 : 0;
