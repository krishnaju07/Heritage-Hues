#!/usr/bin/env node
/**
 * Theme toggle probe: click the header / top-bar theme toggle and sample, on
 * every animation frame for ~300 ms, how many visible elements still show a
 * colour that differs from their final colour. 0 on the first frame = the
 * switch is instant (no transition flash). Also checks data-theme, the
 * theme-color meta and the stored setting, and takes before / after shots.
 *
 *   node scripts/qa/fix-ui-kit/theme-switch.mjs <url> <outDir> [--from=light|dark] [--wait=ms]
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [url, outDir] = process.argv.slice(2);
const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const from = arg('from', 'light');
const wait = Number(arg('wait', 6000));
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
await context.addInitScript((theme) => {
  try {
    window.localStorage.setItem('hues:theme', theme);
    window.sessionStorage.setItem('hues:welcomed', '1');
  } catch {
    /* storage blocked: the probe still runs on the default theme */
  }
  const strip = () => document.querySelectorAll('vite-error-overlay').forEach((node) => node.remove());
  new MutationObserver(strip).observe(document, { childList: true, subtree: true });
}, from);
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.goto(url, { waitUntil: 'load', timeout: 120000 });
const toggle = page.locator('button[aria-label^="Switch to"]:visible').first();
await toggle.waitFor({ timeout: 120000 });
await page.waitForTimeout(wait);
const tag = from === 'light' ? 'light-to-dark' : 'dark-to-light';
await page.screenshot({ path: join(outDir, `${tag}-before.png`) });

const label = await toggle.getAttribute('aria-label');
await page.evaluate(() => {
  const sample = () =>
    Array.from(document.querySelectorAll('body, body *'))
      .filter((el) => el.getClientRects().length > 0)
      .slice(0, 1500)
      .map((el) => {
        const style = getComputedStyle(el);
        return `${style.backgroundColor}|${style.color}|${style.borderTopColor}`;
      });
  window.__elements = Array.from(document.querySelectorAll('body, body *')).filter((el) => el.getClientRects().length > 0).slice(0, 1500);
  window.__frames = [];
  document.addEventListener(
    'click',
    () => {
      const start = performance.now();
      const tick = () => {
        window.__frames.push(sample());
        if (performance.now() - start < 300) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    { capture: true, once: true },
  );
});
await toggle.click();
await page.waitForTimeout(1200);
const result = await page.evaluate(() => {
  const final = Array.from(document.querySelectorAll('body, body *'))
    .filter((el) => el.getClientRects().length > 0)
    .slice(0, 1500)
    .map((el) => {
      const style = getComputedStyle(el);
      return `${style.backgroundColor}|${style.color}|${style.borderTopColor}`;
    });
  // Compare element by element (the DOM can change after the click, e.g. the icon swap).
  const finalOf = (el) => {
    const style = getComputedStyle(el);
    return `${style.backgroundColor}|${style.color}|${style.borderTopColor}`;
  };
  const finals = window.__elements.map((el) => (el.isConnected ? finalOf(el) : null));
  const stale = window.__frames.map((frame) => frame.filter((value, i) => finals[i] !== null && value !== finals[i]).length);
  const last = window.__frames[window.__frames.length - 1] ?? [];
  const staleDetail = last
    .map((value, i) => ({ value, i }))
    .filter(({ value, i }) => finals[i] !== null && value !== finals[i])
    .slice(0, 5)
    .map(({ value, i }) => `${window.__elements[i].tagName}.${String(window.__elements[i].className).slice(0, 80)} ${value} -> ${finals[i]}`);
  return {
    theme: document.documentElement.dataset.theme,
    meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
    stored: window.localStorage.getItem('hues:theme'),
    elements: final.length,
    staleByFrame: stale,
    staleDetail,
  };
});
await page.screenshot({ path: join(outDir, `${tag}-after.png`) });
console.log(JSON.stringify({ url, clicked: label, ...result, errors }, null, 2));
await browser.close();
