#!/usr/bin/env node
/**
 * Measure main-thread long tasks while a route loads (e.g. a cold studio render), to tell a
 * slow page from a frozen one when an e2e assertion gets no answer.
 *   node scripts/qa/e2e/longtasks.mjs "<path>" [--wait=<ms>]
 */
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const path = args.find((a) => !a.startsWith('--')) ?? '/';
const wait = Number(args.find((a) => a.startsWith('--wait='))?.slice(7) ?? 15000);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.routeWebSocket(/.*/, () => {});
await context.addInitScript(() => {
  window.__longTasks = [];
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries())
      window.__longTasks.push([Math.round(entry.startTime), Math.round(entry.duration)]);
  }).observe({ type: 'longtask', buffered: true });
});
const page = await context.newPage();
const started = Date.now();
await page.goto(`http://localhost:5173${path}`, { timeout: 180_000 });
await page.locator('h1').first().waitFor({ state: 'attached', timeout: 180_000 });
console.log(`h1 after ${Date.now() - started} ms: ${await page.locator('h1').first().innerText()}`);
await page.waitForTimeout(wait);
const tasks = await page.evaluate(() => window.__longTasks);
const worst = [...tasks].sort((a, b) => b[1] - a[1]).slice(0, 8);
console.log(
  `long tasks: ${tasks.length}, total ${tasks.reduce((s, t) => s + t[1], 0)} ms, worst [start, ms]:`,
  JSON.stringify(worst),
);
await browser.close();
