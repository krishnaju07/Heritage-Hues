#!/usr/bin/env node
/**
 * Keepsake export check: runs the keepsake-qa lab view (every format × template
 * × tier exported in a real browser) and prints the results.
 *
 *   node scripts/qa/keepsake-engine/exports.mjs [--look=01] [--base=http://localhost:5173]
 *
 * Exit code 1 when any export fails or the page logs an error.
 */
import { chromium } from 'playwright';

const flag = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = flag('base', 'http://localhost:5173');
const look = flag('look', '01');

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const logs = [];
page.on('console', (m) => m.type() === 'error' && logs.push(`[console.error] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

let failed = false;
try {
  await page.goto(`${base}/lab.html?view=keepsake-qa&look=${look}`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForFunction(() => window.__keepsakeQa?.done === true, null, { timeout: 600000, polling: 1000 });
  const qa = await page.evaluate(() => window.__keepsakeQa);
  if (qa.error) {
    console.log(`run failed: ${qa.error}`);
    failed = true;
  }
  for (const r of qa.results) {
    const pdf = r.pdfKb == null ? '' : ` pdf ${r.pdfKb} KB`;
    console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.format.padEnd(12)} ${r.template.padEnd(9)} ${r.tier.padEnd(8)} ${String(r.size ?? '').padEnd(10)} png ${r.pngKb ?? '-'} KB${pdf} ${r.ms} ms${r.ok ? '' : ` — ${r.issues.join('; ')}`}`);
    if (!r.ok) failed = true;
  }
  const total = qa.results.reduce((sum, r) => sum + r.ms, 0);
  console.log(`${qa.results.length} exports, ${qa.results.filter((r) => r.ok).length} ok, ${Math.round(total / 1000)} s total`);
} catch (error) {
  console.log(`[script] ${error.message}`);
  failed = true;
} finally {
  console.log(logs.length ? logs.join('\n') : 'no console errors');
  if (logs.length) failed = true;
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
