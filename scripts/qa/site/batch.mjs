#!/usr/bin/env node
/**
 * Site QA batch: many screenshots in one browser, one context per variant (viewport, theme,
 * motion), so Vite's modules are fetched once per variant instead of once per shot.
 *
 *   node scripts/qa/site/batch.mjs <plan.json>
 *
 * plan.json: { "outDir": "…", "seed": 8, "collections": 2,   (clicks run in order, `after` ms apart)
 *   "variants": [{ "name": "1440", "w": 1440, "h": 900, "dark": false, "mobile": false, "reducedMotion": false }],
 *   "shots": [{ "name": "home", "path": "/", "full": true, "wait": 1500, "eval": "…", "clicks": ["css"] }] }
 * Each shot runs in every variant: <outDir>/<shot>-<variant>.png. Prints console errors and
 * horizontal overflow per shot. Seeding (optional) uses the app's own model and repositories.
 */
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const plan = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const origin = plan.origin ?? 'http://localhost:5173';
const browser = await chromium.launch({ channel: 'chrome', headless: true });

async function seed(page) {
  await page.goto(`${origin}/lab.html`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => document.querySelector('#root')?.childElementCount > 0, null, {
    timeout: 120000,
  });
  return page.evaluate(
    async ({ count, collectionCount }) => {
      const services = await import('/src/services/index.js');
      const model = await import('/src/model/index.js');
      const { GARMENT_IDS } = await import('/src/assets/garments/index.js');
      const existing = await services.projectRepo.list();
      if (existing.length >= count) return { existing: existing.length };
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
      ];
      const seasons = ['spring-summer', 'autumn-winter', 'festive', 'resort', 'bridal', null];
      const ids = [];
      for (let i = 0; i < count; i += 1) {
        const garmentId = GARMENT_IDS[i % GARMENT_IDS.length];
        let project = model.createProject({ garmentId, name: names[i % names.length] });
        const garment = model.lookupGarment(garmentId);
        for (const region of garment.regions.filter(
          (r) => r.group === 'body' || r.group === 'drape',
        )) {
          project = model.applyPrintPreset(
            project,
            region.id,
            `archive-${String((i % 10) + 1).padStart(2, '0')}`,
          );
        }
        project = model.updateLook(project, {
          season: seasons[i % seasons.length],
          description:
            i % 2
              ? 'A study in block-printed rhythm: the star repeat set small across the body, the border kept quiet.'
              : '',
          fabric: 'Hand-block printed cotton · Silk organza',
          details: 'Side slits · Piped neckline',
        });
        ids.push((await services.projectRepo.save(project)).id);
      }
      for (let c = 0; c < collectionCount; c += 1) {
        const members = ids.filter((_, i) => i % collectionCount === c);
        const collection = model.createCollection({
          name: c === 0 ? 'Indigo Monsoon' : 'Festive Edit',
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
    { count: plan.seed, collectionCount: plan.collections ?? 0 },
  );
}

for (const variant of plan.variants) {
  const context = await browser.newContext({
    viewport: { width: variant.w, height: variant.h },
    deviceScaleFactor: 1,
    isMobile: Boolean(variant.mobile),
    hasTouch: Boolean(variant.mobile),
    reducedMotion: variant.reducedMotion ? 'reduce' : 'no-preference',
    colorScheme: variant.dark ? 'dark' : 'light',
  });
  await context.addInitScript((dark) => {
    window.localStorage.setItem('hues:theme', dark ? 'dark' : 'light');
    window.sessionStorage.setItem('hues:welcomed', '1');
  }, Boolean(variant.dark));
  const page = await context.newPage();
  const logs = [];
  page.on(
    'console',
    (m) =>
      ['error', 'warning'].includes(m.type()) && logs.push(`[console.${m.type()}] ${m.text()}`),
  );
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  if (plan.seed) console.log(`[${variant.name}] seed`, JSON.stringify(await seed(page)));
  for (const shot of plan.shots) {
    logs.length = 0;
    const out = `${plan.outDir}/${shot.name}-${variant.name}.png`;
    try {
      await page.goto(`${origin}${shot.path}`, { waitUntil: 'load', timeout: 120000 });
      await page.waitForFunction(() => document.querySelector('main#main h1, main#main h2'), null, {
        timeout: 120000,
      });
      await page.waitForTimeout(shot.wait ?? 1500);
      for (const selector of shot.clicks ?? []) {
        await page.click(selector, { timeout: 15000 });
        await page.waitForTimeout(shot.after ?? 1200);
      }
      if (shot.eval) {
        await page.evaluate(shot.eval);
        await page.waitForTimeout(800);
      }
      if (shot.probe) console.log(`  probe: ${JSON.stringify(await page.evaluate(shot.probe))}`);
      if (shot.full) {
        const total = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < total; y += Math.round(variant.h * 0.7)) {
          await page.evaluate((top) => window.scrollTo(0, top), y);
          await page.waitForTimeout(220);
        }
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(1200);
      }
      await page.screenshot({ path: out, fullPage: Boolean(shot.full) });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      if (overflow > 0) logs.push(`[layout] horizontal overflow of ${overflow}px`);
      console.log(
        `saved ${out} "${await page.title()}" ${logs.length ? `\n  ${logs.join('\n  ')}` : '(no console errors)'}`,
      );
    } catch (error) {
      console.log(`FAILED ${out}: ${error.message.split('\n')[0]} ${logs.join(' | ')}`);
    }
  }
  await context.close();
}
await browser.close();
