#!/usr/bin/env node
/**
 * Dev QA helper: screenshot a page in headless Chrome and report console errors.
 *
 *   node scripts/shot.mjs <url> <out.png> [--w=1440] [--h=900] [--full] [--wait=1200]
 *                         [--reduced-motion] [--mobile] [--scroll=<px>]
 *                         [--click=<css selector>]... [--type=<selector>::<text>]...
 *
 * Steps run in order: load → wait → clicks/types (in argument order) → scroll → wait → shot.
 * Exit code 0 even with console errors; they are printed so callers can act.
 */
import { chromium } from 'playwright';

const [url, out, ...rest] = process.argv.slice(2);
if (!url || !out) {
  console.error('usage: node scripts/shot.mjs <url> <out.png> [options]');
  process.exit(2);
}

const flag = (name, fallback) => {
  const hit = rest.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const has = (name) => rest.includes(`--${name}`);
const mobile = has('mobile');
const width = Number(flag('w', mobile ? 390 : 1440));
const height = Number(flag('h', mobile ? 844 : 900));
const wait = Number(flag('wait', 1200));

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  isMobile: mobile,
  hasTouch: mobile,
  reducedMotion: has('reduced-motion') ? 'reduce' : 'no-preference',
  acceptDownloads: true,
});
const page = await context.newPage();
const logs = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') logs.push(`[console.${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
page.on('requestfailed', (r) => {
  const reason = r.failure()?.errorText ?? '';
  // Vite aborts in-flight dep requests when it re-optimises deps — not an app error.
  if (reason.includes('ERR_ABORTED') && r.url().includes('/node_modules/.vite/')) return;
  logs.push(`[requestfailed] ${r.url()} ${reason}`);
});

try {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForTimeout(wait);
  for (const arg of rest) {
    if (arg.startsWith('--click=')) {
      await page.click(arg.slice(8), { timeout: 8000 });
      await page.waitForTimeout(400);
    } else if (arg.startsWith('--type=')) {
      const [selector, text] = arg.slice(7).split('::');
      await page.fill(selector, text ?? '', { timeout: 8000 });
      await page.waitForTimeout(300);
    }
  }
  const scroll = flag('scroll', null);
  if (scroll) {
    await page.evaluate((y) => window.scrollTo(0, Number(y)), scroll);
    await page.waitForTimeout(900);
  }
  await page.screenshot({ path: out, fullPage: has('full') });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 0) logs.push(`[layout] horizontal overflow of ${overflow}px`);
  console.log(`saved ${out} (${width}x${height})`);
} catch (error) {
  logs.push(`[script] ${error.message}`);
  process.exitCode = 1;
} finally {
  console.log(logs.length ? logs.join('\n') : 'no console errors');
  await browser.close();
}
