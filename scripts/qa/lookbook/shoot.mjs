#!/usr/bin/env node
/**
 * QA screenshot of a long, image-heavy lab page (the lookbook gallery):
 * scrolls through once so every lazy image loads, waits until all images have decoded,
 * then takes a full-page shot.
 *
 *   node scripts/qa/lookbook/shoot.mjs <url> <out.png> [--w=1440] [--h=900] [--mobile] [--reduced-motion]
 *
 * Vite's error overlay is removed before the shot when the error comes from a file outside
 * the page under test (other modules are built concurrently); it is still reported.
 */
import { chromium } from 'playwright';

const [url, out, ...rest] = process.argv.slice(2);
if (!url || !out) {
  console.error(
    'usage: node scripts/qa/lookbook/shoot.mjs <url> <out.png> [--w=] [--h=] [--mobile] [--reduced-motion]',
  );
  process.exit(2);
}
const flag = (name, fallback) =>
  rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const mobile = rest.includes('--mobile');
const viewport = {
  width: Number(flag('w', mobile ? 390 : 1440)),
  height: Number(flag('h', mobile ? 844 : 900)),
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const logs = [];
let imageCount = 0;
try {
  const context = await browser.newContext({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: rest.includes('--reduced-motion') ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  page.on(
    'console',
    (m) =>
      ['error', 'warning'].includes(m.type()) && logs.push(`[console.${m.type()}] ${m.text()}`),
  );
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  page.on('requestfailed', (r) =>
    logs.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText ?? ''}`),
  );

  // Concurrent edits elsewhere make Vite reload the page now and then: capture again (8 tries).
  const RELOAD = /context was destroyed|navigat|interrupted|Target closed|Timeout/i;
  for (let attempt = 1; ; attempt += 1) {
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
      await page.evaluate(
        async (step) => {
          const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
          for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
            window.scrollTo(0, y);
            await pause(120);
          }
          window.scrollTo(0, 0);
          await Promise.all([...document.images].map((img) => img.decode().catch(() => null)));
        },
        Math.round(viewport.height * 0.8),
      );
      const broken = await page.evaluate(() =>
        [...document.images]
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.src),
      );
      broken.forEach((src) => logs.push(`[image] not loaded: ${src}`));
      const overlay = await page.evaluate(() => {
        const el = document.querySelector('vite-error-overlay');
        const text = el?.shadowRoot?.querySelector('.message')?.textContent?.trim() ?? null;
        el?.remove();
        return text;
      });
      if (overlay) logs.push(`[vite-overlay removed] ${overlay.slice(0, 160)}`);
      imageCount = await page.evaluate(() => document.images.length);
      await page.screenshot({ path: out, fullPage: true, timeout: 90000 });
      break;
    } catch (error) {
      if (attempt >= 8 || !RELOAD.test(error.message)) throw error;
      // Requests aborted by the reload are noise, not failures of the page under test.
      for (let i = logs.length - 1; i >= 0; i -= 1)
        if (logs[i].includes('ERR_ABORTED')) logs.splice(i, 1);
      logs.push(`[retry] page reloaded during capture (${attempt})`);
      await page.waitForTimeout(1500);
    }
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  if (overflow > 0) logs.push(`[layout] horizontal overflow of ${overflow}px`);
  console.log(`saved ${out} (${viewport.width}x${viewport.height}, ${imageCount} images)`);
} catch (error) {
  logs.push(`[script] ${error.message}`);
  process.exitCode = 1;
} finally {
  console.log(logs.length ? logs.join('\n') : 'no console errors');
  await browser.close();
}
