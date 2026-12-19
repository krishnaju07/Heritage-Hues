#!/usr/bin/env node
/**
 * Site QA: full-page screenshot after scrolling through the page (so in-view reveals run),
 * optionally in the dark theme and with seeded designs and collections.
 *
 *   node scripts/qa/site/fullshot.mjs <url> <out.png> [--w=1440] [--h=900] [--mobile] [--dark]
 *        [--reduced-motion] [--seed=<projects>] [--collections=<n>] [--wait=1500] [--viewport]
 *        [--eval=<js run after load>]
 *
 * Seeding goes through the app's own modules (model factories + repositories) served by the
 * running Vite dev server, so the data is exactly what the Atelier would have saved.
 * Prints console errors and horizontal overflow.
 */
import { chromium } from 'playwright';

const [url, out, ...rest] = process.argv.slice(2);
if (!url || !out) {
  console.error('usage: node scripts/qa/site/fullshot.mjs <url> <out.png> [options]');
  process.exit(2);
}
const flag = (name, fallback) =>
  rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const has = (name) => rest.includes(`--${name}`);
const mobile = has('mobile');
const width = Number(flag('w', mobile ? 390 : 1440));
const height = Number(flag('h', mobile ? 844 : 900));
const seed = Number(flag('seed', 0));
const collections = Number(flag('collections', seed ? 2 : 0));

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  isMobile: mobile,
  hasTouch: mobile,
  reducedMotion: has('reduced-motion') ? 'reduce' : 'no-preference',
  colorScheme: has('dark') ? 'dark' : 'light',
});
await context.addInitScript((dark) => {
  try {
    window.localStorage.setItem('hues:theme', dark ? 'dark' : 'light');
  } catch {
    /* storage blocked: the theme falls back to the OS colour scheme set on the context */
  }
}, has('dark'));
const page = await context.newPage();
const logs = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning')
    logs.push(`[console.${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

try {
  const origin = new URL(url).origin;
  if (seed) {
    await page.goto(`${origin}/lab.html`, { waitUntil: 'networkidle' });
    const result = await page.evaluate(
      async ({ seed: count, collections: collectionCount }) => {
        const services = await import('/src/services/index.js');
        const model = await import('/src/model/index.js');
        const { GARMENT_IDS } = await import('/src/assets/garments/index.js');
        const names = [
          'Indigo Monsoon Kurta',
          'Madder Rose Saree',
          'Temple Gold Lehenga',
          'Kalamkari Garden Jacket',
          'Plum Lattice Blouse',
          'Chartreuse Botanical Blazer',
          'Ochre Paisley Maxi',
          'Night Market Shirt',
          'Lotus Pond Dupatta',
          'Sienna Star Jumpsuit',
          'Coral Medallion Kurta',
          'Cypress Stripe Dress',
        ];
        const seasons = ['spring-summer', 'autumn-winter', 'festive', 'resort', 'bridal', null];
        const existing = await services.projectRepo.list();
        if (existing.length >= count) return { skipped: existing.length };
        const ids = [];
        for (let i = 0; i < count; i += 1) {
          const garmentId = GARMENT_IDS[i % GARMENT_IDS.length];
          let project = model.createProject({ garmentId, name: names[i % names.length] });
          const garment = model.lookupGarment(garmentId);
          const body = garment.regions.find((r) => r.group === 'body') ?? garment.regions[0];
          project = model.applyPrintPreset(
            project,
            body.id,
            `archive-${String((i % 10) + 1).padStart(2, '0')}`,
          );
          project = model.updateLook(project, {
            season: seasons[i % seasons.length],
            description:
              i % 2
                ? 'A study in block-printed rhythm: the star repeat set small across the body, the border kept quiet.'
                : '',
            fabric: 'Hand-block printed cotton · Silk organza',
            details: 'Side slits · Piped neckline',
          });
          const saved = await services.projectRepo.save(project);
          ids.push(saved.id);
        }
        for (let c = 0; c < collectionCount; c += 1) {
          const members = ids.filter((_, i) => i % collectionCount === c);
          const collection = model.createCollection({
            name: c === 0 ? 'Indigo Monsoon' : `Festive Edit ${c}`,
            description:
              c === 0
                ? 'Rain-washed blues and madder reds for the first showers: Ajrakh stars at a small scale, Kalamkari vines on the borders.'
                : '',
            season: c === 0 ? 'spring-summer' : 'festive',
            projectIds: members,
          });
          await services.collectionRepo.save(collection);
          for (const id of members) {
            const project = await services.projectRepo.get(id);
            await services.projectRepo.save(model.setProjectCollection(project, collection.id));
          }
        }
        return { created: ids.length };
      },
      { seed, collections },
    );
    console.log('seed', JSON.stringify(result));
  }
  await page.goto(url, { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForTimeout(Number(flag('wait', 1500)));
  const script = flag('eval', null);
  if (script) {
    await page.evaluate(script);
    await page.waitForTimeout(800);
  }
  if (!has('viewport')) {
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += Math.round(height * 0.7)) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(250);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(900);
  }
  await page.screenshot({ path: out, fullPage: !has('viewport') });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  if (overflow > 0) logs.push(`[layout] horizontal overflow of ${overflow}px`);
  console.log(`saved ${out} (${width}x${height}) title="${await page.title()}"`);
} catch (error) {
  logs.push(`[script] ${error.message}`);
  process.exitCode = 1;
} finally {
  console.log(logs.length ? logs.join('\n') : 'no console errors');
  await browser.close();
}
