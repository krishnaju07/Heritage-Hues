#!/usr/bin/env node
/**
 * Garment QA: screenshot lab views of the garment library in one browser session.
 *
 *   node scripts/qa/garments/shots.mjs <outDir> <name>=<lab query> [<name>=<lab query> ...]
 *          [--w=1500] [--h=1300] [--wait=900]
 *
 * Example: node scripts/qa/garments/shots.mjs ./out kurta-f="view=garments-inspect&garment=kurta"
 * Vite's HMR error overlay (raised by other modules while they are being built) is
 * hidden so it cannot cover the view; page errors are still printed.
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const [outDir, ...rest] = process.argv.slice(2);
const flag = (name, fallback) => {
  const hit = rest.find((a) => a.startsWith(`--${name}=`));
  return hit ? Number(hit.slice(name.length + 3)) : fallback;
};
const jobs = rest.filter((a) => !a.startsWith('--')).map((a) => a.split(/=(.*)/s).slice(0, 2));
if (!outDir || !jobs.length) {
  console.error('usage: node scripts/qa/garments/shots.mjs <outDir> <name>=<lab query> ...');
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({
  viewport: { width: flag('w', 1500), height: flag('h', 1300) },
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

for (const [name, query] of jobs) {
  errors.length = 0;
  await page.goto(`http://localhost:5173/lab.html?${query}`, {
    waitUntil: 'networkidle',
    timeout: 45000,
  });
  await page.addStyleTag({ content: 'vite-error-overlay { display: none !important; }' });
  await page.waitForTimeout(flag('wait', 900));
  const file = resolve(outDir, `${name}.png`);
  await page.screenshot({ path: file });
  console.log(`${name}: ${errors.length ? errors.join(' | ') : 'ok'}`);
}
await browser.close();
