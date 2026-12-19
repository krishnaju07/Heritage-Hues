#!/usr/bin/env node
/**
 * Site QA: load a URL and list failed module responses (status >= 400) and console errors,
 * with the Vite error overlay text when there is one.  node scripts/qa/site/errors.mjs <url>
 */
import { chromium } from 'playwright';

const [url] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
const lines = [];
page.on('response', (r) => {
  if (r.status() >= 400) lines.push(`[${r.status()}] ${r.url()}`);
});
page.on('console', (m) => {
  if (m.type() === 'error') lines.push(`[console.error] ${m.text()}`);
});
page.on('pageerror', (e) => lines.push(`[pageerror] ${e.message}`));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);
const overlay = await page
  .evaluate(
    () =>
      document.querySelector('vite-error-overlay')?.shadowRoot?.textContent?.slice(0, 1500) ?? '',
  )
  .catch((error) => `(page reloaded while reading: ${error.message.split('\n')[0]})`);
console.log(lines.join('\n') || 'no errors');
if (overlay) console.log(`[overlay] ${overlay}`);
await browser.close();
