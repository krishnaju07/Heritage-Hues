#!/usr/bin/env node
/**
 * Site QA probe: load a URL in headless Chrome, evaluate an expression, print the JSON result
 * and any console errors.  node scripts/qa/site/probe.mjs <url> "<js expression>" [--w=1440]
 */
import { chromium } from 'playwright';

const [url, expression, ...rest] = process.argv.slice(2);
const width = Number(rest.find((a) => a.startsWith('--w='))?.slice(4) ?? 1440);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width, height: 900 } });
const logs = [];
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) logs.push(`[console.${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(Number(rest.find((a) => a.startsWith('--wait='))?.slice(7) ?? 1500));
console.log(JSON.stringify(await page.evaluate(expression), null, 1));
console.log(logs.length ? logs.join('\n') : 'no console errors');
await browser.close();
