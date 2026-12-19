#!/usr/bin/env node
/**
 * 'system' theme probe: with the stored setting on 'system', <html data-theme>
 * follows the OS colour scheme live (no reload); an explicit choice ignores it.
 *   node scripts/qa/fix-ui-kit/theme-system.mjs [url]
 */
import { chromium } from 'playwright';

const url = process.argv[2] ?? 'http://localhost:5173/projects';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
await context.addInitScript(() => {
  if (!window.sessionStorage.getItem('probe:seeded')) {
    window.localStorage.setItem('hues:theme', 'system');
    window.sessionStorage.setItem('probe:seeded', '1');
  }
  window.sessionStorage.setItem('hues:welcomed', '1');
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.goto(url, { waitUntil: 'load', timeout: 120000 });
await page.locator('button[aria-label^="Switch to"]:visible').first().waitFor({ timeout: 120000 });
const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
const results = { systemLight: await theme() };
await page.emulateMedia({ colorScheme: 'dark' });
await page.waitForTimeout(300);
results.systemDark = await theme();
await page.evaluate(() => window.localStorage.setItem('hues:theme', 'light'));
await page.reload({ waitUntil: 'load' });
await page.locator('button[aria-label^="Switch to"]:visible').first().waitFor({ timeout: 120000 });
results.explicitLightWhileOsDark = await theme();
console.log(JSON.stringify({ url, ...results, errors }));
await browser.close();
