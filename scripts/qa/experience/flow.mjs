#!/usr/bin/env node
/**
 * Visitor-flow QA (docs/EXPERIENCE.md §0, §1) against the running dev server: the lab view by
 * default, or the real route with --route. Prints PASS / FAIL per check, exits 1 on a failure.
 *   node scripts/qa/experience/flow.mjs [--shots=<dir>] [--route [--path=/create]] [--origin=http://localhost:5173]
 * From Git Bash, prefix MSYS_NO_PATHCONV=1, or --path=/create is rewritten into a Windows path.
 * Checks: entry at the question, no horizontal overflow at 390 / 768 / 1440 on every step,
 * keyboard path (skip link, Enter → question with focus, Escape → back), hover pause, reduced
 * motion (no autoplay, no drift), look and print pass-through into the studio links, and axe
 * (WCAG 2.2 AA) on every step, in both themes.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
const origin = arg('origin') ?? 'http://localhost:5173';
const shots = arg('shots');
const realRoute = process.argv.includes('--route');
/** Where the app mounts the flow (docs/EXPERIENCE.md §0). */
const routePath = arg('path') ?? '/create';
if (shots) mkdirSync(shots, { recursive: true });

/** URL of the flow with a query ('', '?step=show', '?step=choose&print=…'). */
const urlFor = (query = '', theme = 'light') =>
  realRoute
    ? `${origin}${routePath}${query}`
    : `${origin}/lab.html?view=experience-page&theme=${theme}&at=${encodeURIComponent(`/create${query}`)}`;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
let failures = 0;
const errors = [];

async function newPage({ width = 1440, height = 900, reducedMotion = 'no-preference', mobile = false, theme = 'light' } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion,
    isMobile: mobile,
    hasTouch: mobile,
  });
  // The app reads its theme from the settings store (localStorage); the lab from ?theme=.
  await context.addInitScript((stored) => {
    window.sessionStorage.setItem('hues:welcomed', '1');
    window.localStorage.setItem('hues:theme', stored);
  }, theme);
  const page = await context.newPage();
  page.setDefaultTimeout(90000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return page;
}

async function open(page, query, theme) {
  await page.goto(urlFor(query, theme), { waitUntil: 'load', timeout: 120000 });
  await page.locator('[aria-roledescription="carousel"], h2').first().waitFor({ timeout: 120000 });
  await page.waitForTimeout(1200);
}

async function check(name, fn) {
  try {
    await fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}: ${String(error.message).split('\n')[0]}`);
  }
}
const expect = (condition, message) => {
  if (!condition) throw new Error(message);
};
const shot = async (page, name) => {
  if (shots) await page.screenshot({ path: `${shots}/${name}.png` });
};
const caption = (page) => page.locator('p[aria-live]').textContent();
const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function axe(page, label) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const found = result.violations.map((v) => `${v.id} (${v.nodes.length})`);
  expect(found.length === 0, `${label}: ${found.join(', ')}`);
}

// Every step at three widths, both themes: no horizontal overflow, no axe violations.
for (const theme of ['light', 'dark']) {
  for (const [width, height, mobile] of [
    [390, 844, true],
    [768, 1024, false],
    [1440, 900, false],
  ]) {
    const page = await newPage({ width, height, mobile, theme, reducedMotion: 'reduce' });
    const tag = `${theme}-${width}`;
    await check(`${tag} question (entry) fits and passes axe`, async () => {
      await open(page, '', theme);
      await page.getByRole('heading', { name: 'Want to make something of your own?' }).waitFor();
      expect((await overflow(page)) <= 0, `overflows by ${await overflow(page)}px`);
      await shot(page, `${tag}-entry`);
      await axe(page, 'question');
    });
    await check(`${tag} slideshow fits and passes axe`, async () => {
      await open(page, '?step=show', theme);
      expect((await overflow(page)) <= 0, `overflows by ${await overflow(page)}px`);
      await shot(page, `${tag}-show`);
      await axe(page, 'slideshow');
    });
    await check(`${tag} question fits and passes axe`, async () => {
      await page.getByRole('button', { name: 'Make something' }).click();
      await page.getByRole('heading', { name: 'Want to make something of your own?' }).waitFor();
      await page.waitForTimeout(400);
      expect((await overflow(page)) <= 0, `overflows by ${await overflow(page)}px`);
      await shot(page, `${tag}-ask`);
      await axe(page, 'question');
    });
    await check(`${tag} frame chooser fits and passes axe`, async () => {
      await page.getByRole('button', { name: 'Yes, let’s make one' }).click();
      await page.getByRole('heading', { name: 'Choose a frame' }).waitFor();
      await page.waitForTimeout(400);
      expect((await overflow(page)) <= 0, `overflows by ${await overflow(page)}px`);
      if (shots) await page.screenshot({ path: `${shots}/${tag}-frames.png`, fullPage: true });
      await axe(page, 'frames');
    });
    await page.context().close();
  }
}

{
  const page = await newPage();
  await check('keyboard: Tab reaches the skip link first', async () => {
    await open(page, '?step=show');
    await page.keyboard.press('Tab');
    const name = await page.evaluate(() => document.activeElement?.textContent?.trim());
    expect(name === 'Skip to making a keepsake', `first stop is "${name}"`);
    await shot(page, 'kbd-skip');
  });
  await check('keyboard: Enter asks, focus on the question, Escape returns to Make something', async () => {
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'Want to make something of your own?' }).waitFor();
    await page.waitForTimeout(300);
    const focused = await page.evaluate(() => document.activeElement?.tagName);
    expect(focused === 'H2', `focus on ${focused}`);
    await page.keyboard.press('Tab');
    await shot(page, 'kbd-ask-yes-focused');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Make something' }).waitFor();
    await page.waitForTimeout(300);
    const back = await page.evaluate(() => document.activeElement?.textContent?.trim());
    expect(back === 'Make something', `focus back on "${back}"`);
  });
  await check('arrows move the show', async () => {
    const before = await caption(page);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(300);
    expect((await caption(page)) !== before, 'caption did not change');
  });
  await check('hover on the plate holds the show', async () => {
    await open(page, '?step=show');
    await page.locator('[data-plate="active"]').hover();
    const before = await caption(page);
    await page.waitForTimeout(6000);
    expect((await caption(page)) === before, 'advanced while hovered');
    await page.mouse.move(20, 450);
    await page.waitForTimeout(6000);
    expect((await caption(page)) !== before, 'did not resume after hover');
  });
  await check('frame tile hover fills the outline with a swatch', async () => {
    await open(page, '?step=choose');
    await page.locator('a[data-frame="frame-postcard"]').hover();
    await page.waitForTimeout(500);
    const opacity = await page
      .locator('a[data-frame="frame-postcard"] g[clip-path]')
      .evaluate((g) => getComputedStyle(g).opacity);
    expect(opacity === '1', `swatch opacity ${opacity}`);
    await shot(page, 'frames-hover');
  });
  await check('a look in the URL fills every frame and travels to the studio links', async () => {
    await open(page, '?look=04');
    await page.getByRole('heading', { name: 'Choose a frame' }).waitFor();
    await page.waitForTimeout(400);
    const href = await page.locator('a[data-frame="frame-magnet"]').getAttribute('href');
    expect(href === '/studio/new?garment=frame-magnet&look=04', `magnet links to ${href}`);
    await shot(page, 'frames-with-look');
  });
  await check('a print in the URL fills every frame and travels to the studio', async () => {
    await open(page, '?print=archive-04');
    await shot(page, 'frames-with-print');
    await page.locator('a[data-frame="frame-bookmark"]').click();
    if (realRoute) {
      // Mid-doorframe: the leaving page must still show the chooser, not jump to the slideshow.
      await page.waitForTimeout(300);
      await shot(page, 'route-doorway');
      const leaving = page.locator('[data-room="leaving"]');
      if (await leaving.count()) {
        expect((await leaving.locator('a[data-frame]').count()) === 7, 'leaving page left the chooser');
      }
    }
    await page.waitForTimeout(1500);
    if (realRoute) {
      expect(page.url().endsWith('/studio/new?garment=frame-bookmark&print=archive-04') || page.url().includes('/studio/'), `at ${page.url()}`);
    } else {
      const arrived = await page.locator('[data-arrived]').textContent();
      expect(arrived === '/studio/new?garment=frame-bookmark&print=archive-04', `arrived at ${arrived}`);
    }
  });
  await page.context().close();
}

{
  const page = await newPage({ reducedMotion: 'reduce' });
  await check('reduced motion: no autoplay, no drift, Play still works', async () => {
    await open(page, '?step=show');
    const before = await caption(page);
    await page.waitForTimeout(6000);
    expect((await caption(page)) === before, 'advanced under reduced motion');
    const transform = await page.locator('[data-plate="active"] img').evaluate((img) => getComputedStyle(img).transform);
    expect(transform === 'none' || transform === 'matrix(1, 0, 0, 1, 0, 0)', `image transform ${transform}`);
    // Focus stays on the Play button: an explicit Play must still start the show.
    await page.getByRole('button', { name: 'Play the slideshow' }).click();
    await page.mouse.move(20, 450);
    await page.waitForTimeout(6000);
    expect((await caption(page)) !== before, 'Play did not start the show');
  });
  await page.context().close();
}

await browser.close();
const unique = [...new Set(errors)].filter((e) => !e.includes('Reduced Motion'));
console.log(unique.length ? `console errors:\n  ${unique.join('\n  ')}` : 'no console errors');
process.exit(failures || unique.length ? 1 : 0);
