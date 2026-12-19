#!/usr/bin/env node
/**
 * Library QA: batch screenshots of lab views in one browser session.
 * Removes Vite's error overlay before each capture (other modules are built concurrently and
 * their transient import errors would otherwise cover the view), and prints console errors.
 *
 *   node scripts/qa/library/shots.mjs <outDir> <name>=<url> [<name>=<url> ...]
 *        [--w=1440] [--h=900] [--full] [--wait=1500] [--theme=dark]
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const [outDir, ...rest] = process.argv.slice(2);
const flag = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const jobs = rest
  .filter((a) => !a.startsWith('--'))
  .map((spec) => {
    const at = spec.indexOf('=');
    if (at < 1) throw new Error(`Bad job "${spec}", expected name=url`);
    return { name: spec.slice(0, at), url: spec.slice(at + 1) };
  });
if (!outDir || jobs.length === 0) {
  console.error('usage: node scripts/qa/library/shots.mjs <outDir> name=url ... [--w= --h= --full --wait=]');
  process.exit(2);
}

mkdirSync(outDir, { recursive: true });
const width = Number(flag('w', 1440));
const height = Number(flag('h', 900));
const wait = Number(flag('wait', 1500));
const full = rest.includes('--full');

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  for (const job of jobs) {
    const page = await context.newPage();
    const logs = [];
    page.on('console', (m) => {
      if (m.type() === 'error') logs.push(`[console.error] ${m.text()}`);
    });
    page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
    await page.goto(job.url, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForTimeout(wait);
    await page.evaluate(() => document.querySelectorAll('vite-error-overlay').forEach((el) => el.remove()));
    const file = resolve(outDir, `${job.name}.png`);
    await page.screenshot({ path: file, fullPage: full });
    console.log(`${job.name}: saved${logs.length ? `\n  ${logs.join('\n  ')}` : ''}`);
    await page.close();
  }
} finally {
  await browser.close();
}
