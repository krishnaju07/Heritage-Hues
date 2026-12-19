#!/usr/bin/env node
/**
 * Capture frames of the welcome door (and optionally a room transition) at fixed times.
 *   node scripts/qa/transitions/frames.mjs <outDir> [--route=/projects] [--w=1440] [--h=900]
 * Without --route: loads /?welcome=1 and shoots the intro. With --route: loads / (no intro),
 * then clicks the first link whose href is the route and shoots the doorway.
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const [outDir, ...rest] = process.argv.slice(2);
const flag = (n, d) => rest.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const route = flag('route', null);
const width = Number(flag('w', 1440));
const height = Number(flag('h', 900));
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width, height } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const times = [60, 250, 450, 700, 1000, 1300, 1700];
if (!route) {
  await page.goto(flag('url', 'http://localhost:5173/?welcome=1'), { waitUntil: 'domcontentloaded' });
  const t0 = Date.now();
  for (const t of times) {
    await page.waitForTimeout(Math.max(0, t - (Date.now() - t0)));
    await page.screenshot({ path: `${outDir}/welcome-${t}.png` });
  }
} else {
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(4000);
  const link = page.locator(`a[href="${route}"]`).first();
  const t0 = Date.now();
  await link.click();
  for (const t of [40, 160, 300, 450, 600, 900]) {
    await page.waitForTimeout(Math.max(0, t - (Date.now() - t0)));
    await page.screenshot({ path: `${outDir}/room-${t}.png` });
  }
}
console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
await browser.close();
