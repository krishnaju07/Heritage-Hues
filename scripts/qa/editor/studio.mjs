#!/usr/bin/env node
/**
 * Editor QA runner: opens a fresh design in the Atelier and runs scripted steps.
 *
 *   node scripts/qa/editor/studio.mjs <outDir> [--w=1440] [--h=900] [--theme=dark] [--mobile]
 *        [--tour] [--reduced-motion] [--path=/studio/new?garment=kurta]
 *        [--steps="wait:1500;;shot:base;;click:<css>;;key:Control+z;;type:<css>::text;;hover:<css>;;eval:<js>"]
 *   (steps are separated by ";;" so eval:<js> may contain semicolons)
 *
 * The welcome doorway is skipped (sessionStorage) and the first-visit tour is
 * marked seen unless --tour is given. Each `shot:<name>` writes <outDir>/<name>.png.
 * Console errors, page errors and horizontal overflow are printed at the end.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [outDir, ...rest] = process.argv.slice(2);
if (!outDir) {
  console.error('usage: node scripts/qa/editor/studio.mjs <outDir> [options]');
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
const theme = flag('theme', 'light');
const path = flag('path', '/studio/new?garment=kurta');
const steps = flag('steps', 'wait:1500;;shot:base')
  .split(';;')
  .map((s) => s.trim())
  .filter(Boolean);

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  isMobile: mobile,
  hasTouch: mobile,
  reducedMotion: has('reduced-motion') ? 'reduce' : 'no-preference',
});
await context.addInitScript(
  ({ themeValue, tour }) => {
    window.sessionStorage.setItem('hues:welcomed', '1');
    window.localStorage.setItem('hues:theme', themeValue);
    if (!tour)
      window.localStorage.setItem(
        'hues:onboarding-seen',
        JSON.stringify({ version: 1, outcome: 'skipped' }),
      );
  },
  { themeValue: theme, tour: has('tour') },
);
const page = await context.newPage();
const logs = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning')
    logs.push(`[console.${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

try {
  await page.goto(`http://localhost:5173${path}`, { waitUntil: 'load', timeout: 90000 });
  // The dev server can be slow under load: wait for the studio (or an error page) to appear.
  await page.waitForSelector('[data-coach="canvas"], main h1', { timeout: 90000 });
  await page.waitForTimeout(1500);
  for (const step of steps) {
    const at = step.indexOf(':');
    const kind = step.slice(0, at);
    const arg = step.slice(at + 1);
    if (kind === 'wait') await page.waitForTimeout(Number(arg));
    else if (kind === 'shot') {
      await page.screenshot({ path: join(outDir, `${arg}.png`) });
      console.log(`shot ${arg}`);
    } else if (kind === 'click') {
      await page.click(arg, { timeout: 8000 });
      await page.waitForTimeout(450);
    } else if (kind === 'hover') {
      await page.hover(arg, { timeout: 8000 });
      await page.waitForTimeout(450);
    } else if (kind === 'key') {
      await page.keyboard.press(arg);
      await page.waitForTimeout(350);
    } else if (kind === 'type') {
      const [selector, text] = arg.split('::');
      await page.fill(selector, text ?? '', { timeout: 8000 });
      await page.waitForTimeout(350);
    } else if (kind === 'eval') {
      console.log(`eval ${arg} →`, JSON.stringify(await page.evaluate(arg)));
    } else if (kind === 'url') {
      console.log('url', page.url());
    }
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  if (overflow > 0) logs.push(`[layout] horizontal overflow of ${overflow}px`);
} catch (error) {
  logs.push(`[script] ${error.message}`);
  process.exitCode = 1;
} finally {
  console.log(logs.length ? logs.join('\n') : 'no console errors');
  await browser.close();
}
