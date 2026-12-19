#!/usr/bin/env node
/**
 * UI-kit QA flow runner: load a page, run steps in order, take screenshots
 * between them and print evaluated expressions. Keyboard flows (Tab, arrows,
 * Escape) need real key presses, which scripts/shot.mjs does not offer.
 *
 *   node scripts/qa/ui-kit/flow.mjs <url> [steps...]
 *
 * Steps:
 *   --click=<css>  --hover=<css>  --rightclick=<css>  --focus=<css>
 *   --press=<key>  (Playwright key names: Tab, Shift+Tab, ArrowDown, Escape, Shift+F10 …)
 *   --type=<text>  --wait=<ms>  --shot=<png path>  --fullshot=<png path>  --eval=<js expression>
 *   --w=<px> --h=<px> --theme-reduced (reduced motion) --mobile
 *
 * Vite's HMR error overlay (broadcast from other modules' edits) is removed
 * so screenshots show this page. Page errors are printed; exit code 1 if any.
 */
import { chromium } from 'playwright';

const [url, ...steps] = process.argv.slice(2);
if (!url) {
  console.error('usage: node scripts/qa/ui-kit/flow.mjs <url> [--click=css] [--press=Key] [--shot=out.png] [--eval=expr] …');
  process.exit(2);
}
const option = (name, fallback) => steps.find((s) => s.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const mobile = steps.includes('--mobile');

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({
  viewport: { width: Number(option('w', mobile ? 390 : 1440)), height: Number(option('h', mobile ? 844 : 900)) },
  deviceScaleFactor: 1,
  isMobile: mobile,
  hasTouch: mobile,
  reducedMotion: steps.includes('--reduced') ? 'reduce' : 'no-preference',
});
await context.addInitScript(() => {
  const strip = () => document.querySelectorAll('vite-error-overlay').forEach((node) => node.remove());
  new MutationObserver(strip).observe(document, { childList: true, subtree: true });
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(`[pageerror] ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`[console.error] ${message.text()}`);
});

/** One pass over the steps; returns false when a dev-server reload interrupted it. */
async function runSteps() {
  let reloaded = false;
  const onNavigate = (frame) => {
    if (frame === page.mainFrame()) reloaded = true;
  };
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForSelector('main', { timeout: 20000 });
    await page.waitForTimeout(800);
  } catch (error) {
    if (/interrupted by another navigation|context was destroyed/i.test(error.message)) return { ok: false, output: [] };
    throw error;
  }
  page.on('framenavigated', onNavigate);
  const output = [];
  try {
    for (const step of steps) {
      if (reloaded) return { ok: false, output };
      const eq = step.indexOf('=');
      if (!step.startsWith('--') || eq < 0) continue;
      const name = step.slice(2, eq);
      const value = step.slice(eq + 1);
      if (name === 'click') await page.click(value, { timeout: 8000 });
      else if (name === 'rightclick') await page.click(value, { button: 'right', timeout: 8000 });
      else if (name === 'hover') await page.hover(value, { timeout: 8000 });
      else if (name === 'focus') await page.focus(value, { timeout: 8000 });
      else if (name === 'press') await page.keyboard.press(value);
      else if (name === 'type') await page.keyboard.type(value, { delay: 30 });
      else if (name === 'wait') await page.waitForTimeout(Number(value));
      else if (name === 'shot' || name === 'fullshot') {
        await page.waitForTimeout(350);
        await page.screenshot({ path: value, fullPage: name === 'fullshot' });
        output.push(`saved ${value}`);
        continue;
      } else if (name === 'eval') {
        output.push(`${value}\n  => ${JSON.stringify(await page.evaluate(value))}`);
        continue;
      } else continue;
      await page.waitForTimeout(220);
    }
    return { ok: !reloaded, output };
  } catch (error) {
    if (reloaded || /context was destroyed|navigation/i.test(error.message)) return { ok: false, output };
    throw error;
  } finally {
    page.off('framenavigated', onNavigate);
  }
}

try {
  let result = { ok: false, output: [] };
  for (let attempt = 1; attempt <= 6 && !result.ok; attempt += 1) {
    result = await runSteps();
    if (!result.ok) console.log(`(dev server reloaded the page; retrying, attempt ${attempt + 1})`);
  }
  console.log(result.output.join('\n'));
  if (!result.ok) errors.push('[script] flow kept being interrupted by reloads');
} catch (error) {
  errors.push(`[script] ${error.message}`);
} finally {
  console.log(errors.length ? errors.join('\n') : 'no page errors');
  if (errors.length) process.exitCode = 1;
  await browser.close();
}
