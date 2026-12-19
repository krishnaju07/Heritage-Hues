#!/usr/bin/env node
/**
 * Print the accessibility (ARIA) snapshot of a route, plus console errors, so
 * end-to-end locators can be written against the real roles and names.
 *   node scripts/qa/e2e/snapshot.mjs "<path>" [--wait=<ms>] [--mobile] [--root=<selector>]
 *     [--click=<selector>]...   Playwright selectors clicked in order before the snapshot,
 *                               e.g. --click='role=button[name="Keep & export"]'
 */
import { chromium, devices } from 'playwright';

const args = process.argv.slice(2);
const path = args.find((a) => !a.startsWith('--')) ?? '/';
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const wait = Number(flag('wait') ?? 0);
const root = flag('root') ?? 'body';
const clicks = args.filter((a) => a.startsWith('--click=')).map((a) => a.slice('--click='.length));
const origin = process.env.E2E_BASE_URL ?? 'http://localhost:5173';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext(
  args.includes('--mobile')
    ? { ...devices['Pixel 7'] }
    : { viewport: { width: 1440, height: 900 } },
);
const page = await context.newPage();
page.setDefaultTimeout(120_000);
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
const started = Date.now();
await page.goto(`${origin}${path}`, { waitUntil: 'load', timeout: 120_000 });
await page.locator('h1').first().waitFor({ state: 'attached' });
console.log(`url ${page.url()} (${Date.now() - started} ms)`);
for (const selector of clicks) {
  await page.locator(selector).first().click();
  console.log(`clicked ${selector}`);
}
if (wait > 0) await page.waitForTimeout(wait);
console.log(await page.locator(root).first().ariaSnapshot());
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
