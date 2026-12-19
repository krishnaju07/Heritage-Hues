#!/usr/bin/env node
/**
 * engine-render QA: load a lab page, print console output, page errors, elapsed time and the
 * start of the rendered DOM (for diagnosing views that render nothing).
 *
 *   node scripts/qa/engine-render/inspect.mjs <url> [waitMs]
 */
import { chromium } from 'playwright';

const [url, wait = '4000'] = process.argv.slice(2);
if (!url) {
  console.error('usage: node scripts/qa/engine-render/inspect.mjs <url> [waitMs]');
  process.exit(2);
}
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
page.on('console', (m) => console.log(`[console.${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => console.log(`[pageerror] ${e.message}`));
const started = Date.now();
await page.goto(url, { waitUntil: 'networkidle', timeout: 180000 });
await page.waitForTimeout(Number(wait));
console.log(`elapsed ${Date.now() - started} ms`);
console.log((await page.evaluate(() => document.getElementById('root')?.innerHTML ?? '')).slice(0, 1200));
await browser.close();
