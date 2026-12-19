#!/usr/bin/env node
/**
 * Studio link and navigation checks for the editor integration pass.
 *
 *   node scripts/qa/fix-editor/links.mjs <outDir> [--theme=dark]
 *
 * - Bad /studio/new links show the friendly error page (garment, look, extra, collection).
 * - ?name and ?collection with a real collection: the look is filed and named.
 * - "New design" inside the studio lands on /studio/<new id> with the chosen garment.
 * - Back from the second design to the first (both pages are mounted while the room
 *   transition runs): the first design opens and stays open after the transition.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [outDir, ...rest] = process.argv.slice(2);
if (!outDir) {
  console.error('usage: node scripts/qa/fix-editor/links.mjs <outDir> [options]');
  process.exit(2);
}
const theme = rest.find((a) => a.startsWith('--theme='))?.slice(8) ?? 'light';
const BASE = 'http://localhost:5173';
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript((themeValue) => {
  if (window.location.protocol !== 'http:') return;
  window.sessionStorage.setItem('hues:welcomed', '1');
  window.localStorage.setItem('hues:theme', themeValue);
  window.localStorage.setItem(
    'hues:onboarding-seen',
    JSON.stringify({ version: 1, outcome: 'skipped' }),
  );
}, theme);
const page = await context.newPage();
await page.routeWebSocket(/\/\/localhost:5173\//, () => {});
const logs = [];
const results = [];
page.on('console', (m) => m.type() === 'error' && logs.push(`[console.error] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
const pass = (name, ok, detail = '') => {
  results.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};

async function stores() {
  return page.evaluate(async () => {
    const url =
      performance
        .getEntriesByType('resource')
        .map((e) => e.name)
        .find((n) => /\/src\/stores\/index\.js(\?|$)/.test(n)) ?? '/src/stores/index.js';
    const m = await import(url);
    const s = m.useProjectStore.getState();
    return {
      id: s.project?.id ?? null,
      name: s.project?.name ?? null,
      garmentId: s.project?.garmentId ?? null,
      collectionId: s.project?.collectionId ?? null,
      status: s.status,
    };
  });
}

async function openStudio(path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForURL(/\/studio\/prj_/, { timeout: 120000 });
  await page.waitForSelector('[aria-roledescription="design canvas"]', { timeout: 120000 });
  await page.waitForTimeout(2500);
}

try {
  const bad = [
    ['unknown garment', '/studio/new?garment=spacesuit', 'That garment is not in the Atelier yet'],
    ['unknown look', '/studio/new?remix=42', 'We could not find that look'],
    ['unknown extra', '/studio/new?extra=nope', 'We could not find that design'],
    ['broken collection', '/studio/new?garment=kurta&collection=..%2F..', 'That collection link looks broken'],
    ['missing collection', '/studio/new?garment=kurta&collection=col_abcdefabcdef', 'We could not start this design'],
  ];
  for (const [name, path, heading] of bad) {
    await page.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 120000 });
    const shown = await page
      .getByRole('heading', { level: 1, name: heading })
      .waitFor({ timeout: 60000 })
      .then(() => true, () => false);
    await page.screenshot({ path: join(outDir, `bad-${name.replace(/\s+/g, '-')}.png`) });
    pass(`friendly error: ${name}`, shown && page.url().includes('/studio/new'), heading);
  }

  // A real collection: create one through the store, then file a named look in it.
  await openStudio('/studio/new?garment=saree');
  const collectionId = await page.evaluate(async () => {
    const url =
      performance
        .getEntriesByType('resource')
        .map((e) => e.name)
        .find((n) => /\/src\/stores\/index\.js(\?|$)/.test(n)) ?? '/src/stores/index.js';
    const { useCollectionStore } = await import(url);
    await useCollectionStore.getState().load();
    const created = await useCollectionStore.getState().createCollection({ name: 'QA links' });
    return typeof created === 'string' ? created : created?.id;
  });
  await openStudio(`/studio/new?garment=blouse&name=Filed%20blouse&collection=${collectionId}`);
  let s = await stores();
  pass('name + collection', s.name === 'Filed blouse' && s.collectionId === collectionId && s.garmentId === 'blouse', JSON.stringify(s));
  await openStudio(`/studio/new?remix=02&collection=${collectionId}&name=Filed%20remix`);
  s = await stores();
  pass('remix filed in a collection', s.name === 'Filed remix' && s.collectionId === collectionId, JSON.stringify(s));

  // "New design" from inside the studio.
  await openStudio('/studio/new?garment=kurta');
  const first = await stores();
  await page.getByRole('button', { name: 'New design' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Start a new design' });
  await dialog.waitFor({ timeout: 30000 });
  await dialog.locator('label', { has: page.getByRole('radio', { name: /Saree/ }) }).first().click();
  await page.getByRole('button', { name: /Open in the Atelier/ }).click();
  await page.waitForURL((url) => /\/studio\/prj_/.test(url.pathname) && !url.pathname.endsWith(first.id), { timeout: 120000 });
  await page.waitForTimeout(4000);
  const second = await stores();
  await page.screenshot({ path: join(outDir, 'new-design.png') });
  pass('New design from the studio', second.status === 'ready' && second.garmentId === 'saree' && second.id !== first.id && page.url().endsWith(second.id), `${first.id} → ${second.id}`);

  // Back: both studio pages are mounted during the frame transition; the first must stay open.
  await page.goBack({ waitUntil: 'load' });
  await page.waitForTimeout(5000);
  const back = await stores();
  const canvas = await page.locator('[aria-roledescription="design canvas"]').count();
  await page.screenshot({ path: join(outDir, 'back.png') });
  pass('Back to the first design stays open', back.status === 'ready' && back.id === first.id && page.url().endsWith(first.id) && canvas === 1, JSON.stringify(back));
} catch (error) {
  logs.push(`[script] ${error.message.split('\n')[0]}`);
  await page.screenshot({ path: join(outDir, 'zz-failure.png') }).catch(() => {});
  process.exitCode = 1;
} finally {
  console.log(`${results.filter(Boolean).length}/${results.length} passed`);
  console.log(logs.length ? logs.join('\n') : 'no console errors');
  await browser.close();
}
