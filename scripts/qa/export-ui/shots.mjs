#!/usr/bin/env node
/**
 * Export Studio visual QA: screenshots of both tabs, every design-file target and the
 * scrolled choice column, at one viewport and theme.
 *
 *   node scripts/qa/export-ui/shots.mjs <outDir> [--w=1440] [--h=900] [--theme=dark] [--garment=kurta]
 *        [--mobile] [--reduced-motion] [--filed] [--only=keepsakes,files]
 *
 * Prints console errors; exit code 1 when there are any.
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [outArg, ...rest] = process.argv.slice(2);
if (!outArg) {
  console.error('usage: node scripts/qa/export-ui/shots.mjs <outDir> [options]');
  process.exit(2);
}
const flag = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const has = (name) => rest.includes(`--${name}`);
const outDir = resolve(outArg);
mkdirSync(outDir, { recursive: true });
const mobile = has('mobile');
const width = Number(flag('w', mobile ? 390 : 1440));
const height = Number(flag('h', mobile ? 844 : 900));
const theme = flag('theme', 'light');
const garment = flag('garment', 'kurta');
const only = flag('only', 'keepsakes,files').split(',');
const tag = `${width}-${theme}`;

/** Choose a radio the way people do: click its card (native radios) or the segment itself. */
async function choose(radio) {
  const isNative = await radio.evaluate((el) => el.tagName === 'INPUT');
  if (isNative) await radio.locator('xpath=ancestor::label[1]').click();
  else await radio.click();
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  isMobile: mobile,
  hasTouch: mobile,
  reducedMotion: has('reduced-motion') ? 'reduce' : 'no-preference',
});
const page = await context.newPage();
const logs = [];
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && logs.push(`[console.${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

const shot = async (name) => {
  const path = join(outDir, `${tag}-${name}.png`);
  await page.screenshot({ path });
  console.log(`saved ${path}`);
};
/** Scroll the choice column (role=group) to a fraction of its height. */
const scrollAside = async (fraction) => {
  await page.evaluate((f) => {
    const aside = document.querySelector('[role="dialog"] [role="group"]');
    if (aside) aside.scrollTop = (aside.scrollHeight - aside.clientHeight) * f;
  }, fraction);
  await page.waitForTimeout(350);
};
const settle = (ms = 2500) => page.waitForTimeout(ms);

try {
  const url = `http://localhost:5173/lab.html?view=export-studio&garment=${garment}&open=keepsakes&theme=${theme}${has('filed') ? '&filed=1' : ''}`;
  await page.goto(url, { waitUntil: 'networkidle', timeout: 45_000 });
  const dialog = page.getByRole('dialog');
  await dialog.waitFor({ timeout: 20_000 });
  await settle(4000);

  if (only.includes('keepsakes')) {
    await shot('keepsakes-top');
    await scrollAside(0.55);
    await shot('keepsakes-mid');
    await scrollAside(1);
    await shot('keepsakes-bottom');
    await scrollAside(0);
    await choose(dialog.getByRole('radio', { name: /Social card/ }));
    await settle(3000);
    await shot('keepsakes-social');
  }

  if (only.includes('files')) {
    await dialog.getByRole('tab', { name: 'Design files' }).click();
    await settle(4500);
    await shot('files-canvas');
    await scrollAside(1);
    await shot('files-canvas-bottom');
    for (const [name, label] of [
      ['garment', /Garment only/],
      ['tile', /Pattern tile/],
      ['border', /Border artwork/],
      ['motif', /^Motif/],
      ['presentation', /Collection presentation/],
    ]) {
      await scrollAside(0);
      const radio = dialog.getByRole('radio', { name: label });
      if (!(await radio.isEnabled())) {
        console.log(`skip ${name}: disabled`);
        continue;
      }
      await choose(radio);
      await settle(name === 'presentation' ? 7000 : 3500);
      await scrollAside(0.6);
      await shot(`files-${name}`);
    }
  }
} catch (error) {
  logs.push(`[script] ${error.message}`);
} finally {
  console.log(logs.length ? logs.join('\n') : 'no console errors');
  await browser.close();
  if (logs.length) process.exitCode = 1;
}
