#!/usr/bin/env node
/**
 * Screenshot an engine-print lab view and print its timing table.
 * Other modules' transient Vite error overlays are removed before capture (they belong to
 * files outside this lab's module graph); real console errors from the page are still printed.
 *
 *   node scripts/qa/engine-print/shot-lab.mjs "<lab url>" <out.png> [--w=1440] [--h=900] [--wait=4000]  [--clip=x,y,w,h] [--dpr=1] [--ready=<css>|none]
 */
import { chromium } from 'playwright';

const [url, out, ...rest] = process.argv.slice(2);
if (!url || !out) {
  console.error('usage: node scripts/qa/engine-print/shot-lab.mjs <url> <out.png> [--w=] [--h=] [--wait=] [--clip=x,y,w,h]');
  process.exit(2);
}
const flag = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const width = Number(flag('w', 1440));
const height = Number(flag('h', 900));
const wait = Number(flag('wait', 4000));
const clip = flag('clip', null)?.split(',').map(Number);
const dpr = Number(flag('dpr', 1));
const ready = flag('ready', '[data-testid="timings"]');

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr });
const logs = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') logs.push(`[console.${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

/** One capture attempt; throws if the page reloads underneath it (other modules saving files). */
async function capture() {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
  // The timing table renders last, after every image has loaded and been measured.
  if (ready !== 'none') await page.waitForSelector(ready, { timeout: 60000 });
  await page.waitForTimeout(wait);
  // A reload while waiting (another module saved a file) resets the view: wait until it is ready again.
  if (ready !== 'none') await page.waitForSelector(ready, { timeout: 60000 });
  const overlays = await page.evaluate(() => {
    const found = document.querySelectorAll('vite-error-overlay');
    found.forEach((el) => el.remove());
    return found.length;
  });
  if (overlays) logs.push(`[note] removed ${overlays} Vite overlay(s) from other modules`);
  await page.screenshot({ path: out, fullPage: !clip, ...(clip ? { clip: { x: clip[0], y: clip[1], width: clip[2], height: clip[3] } } : {}) });
  return page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="timings"] dt')].map((dt) => `${dt.textContent}: ${dt.nextElementSibling?.textContent ?? ''}`),
  );
}

try {
  let timings = null;
  for (let attempt = 1; attempt <= 5 && !timings; attempt += 1) {
    try {
      timings = await capture();
    } catch (error) {
      if (!/context was destroyed|navigation/i.test(error.message) || attempt === 5) throw error;
      logs.push(`[note] page reloaded during capture (attempt ${attempt}); retrying`);
    }
  }
  console.log(`saved ${out}`);
  if (timings.length) console.log(timings.join('\n'));
} catch (error) {
  logs.push(`[script] ${error.message}`);
  process.exitCode = 1;
} finally {
  console.log(logs.length ? logs.join('\n') : 'no console errors');
  await browser.close();
}
