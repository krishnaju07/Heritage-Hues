#!/usr/bin/env node
/**
 * Site QA (integration): the links between the site and the Atelier, clicked in a real browser.
 *   - Home and the lookbook link remixes as /studio/new?remix=01 … 10, studio extras as ?extra=<id>.
 *   - Inside a visitor's collection, "Remix a look" opens a remix (or an extra) that lands in that
 *     collection (&collection=<id>): the new design is stored with that collectionId.
 *   - Look details saved from the collection page go through useCollectionStore.updateLookMeta.
 *   - The Home live preview's garment chips switch the garment.
 *
 *   node scripts/qa/fix-site/links.mjs [--shots=<dir>]
 * Prints PASS / FAIL per check; exits 1 when any check fails.
 */
import { chromium } from 'playwright';

const origin = 'http://localhost:5173';
const shotDir = process.argv.find((a) => a.startsWith('--shots='))?.slice(8) ?? null;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => window.sessionStorage.setItem('hues:welcomed', '1'));
const page = await context.newPage();
page.setDefaultTimeout(90000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().split('\n')[0]));
let failures = 0;

async function check(name, fn) {
  try {
    await fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}: ${error.message.split('\n')[0]}`);
    if (shotDir)
      await page.screenshot({ path: `${shotDir}/links-fail-${failures}.png` }).catch(() => {});
  }
}
const expect = (condition, message) => {
  if (!condition) throw new Error(message);
};
const open = async (path) => {
  await page.goto(`${origin}${path}`, { waitUntil: 'load', timeout: 120000 });
  await page.locator('main#main h1').first().waitFor({ timeout: 120000 });
  await page.waitForTimeout(1200);
};
const hrefs = (selector) =>
  page.locator(selector).evaluateAll((links) => links.map((a) => a.getAttribute('href')));
const storedProject = (id) =>
  page.evaluate(async (projectId) => {
    const { projectRepo } = await import('/src/services/index.js');
    const project = await projectRepo.get(projectId);
    return project
      ? {
          collectionId: project.collectionId,
          name: project.name,
          garmentId: project.garmentId,
          look: project.look,
        }
      : null;
  }, id);
const LOOKS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'];

let collectionId = '';

await check('seed a collection with one look', async () => {
  await open('/collections');
  collectionId = await page.evaluate(async () => {
    const services = await import('/src/services/index.js');
    const model = await import('/src/model/index.js');
    const collection = model.createCollection({ name: 'Links QA' });
    const project = model.setProjectCollection(
      model.createProject({ garmentId: 'kurta', name: 'Links QA kurta' }),
      collection.id,
    );
    await services.projectRepo.save(project);
    await services.collectionRepo.save({ ...collection, projectIds: [project.id] });
    return collection.id;
  });
  expect(/^col_/.test(collectionId), `collection id ${collectionId}`);
});

await check('home: remix links use ?remix=01 … 10 and extras use ?extra=<id>', async () => {
  await open('/');
  const remix = await hrefs('#looks a[href*="remix="]');
  expect(
    JSON.stringify(remix) === JSON.stringify(LOOKS.map((n) => `/studio/new?remix=${n}`)),
    `home remix hrefs ${JSON.stringify(remix)}`,
  );
  const extras = await hrefs('main a[href*="extra="]');
  expect(
    JSON.stringify(extras) ===
      JSON.stringify([
        '/studio/new?extra=archive-09-saree',
        '/studio/new?extra=archive-10-dupatta',
      ]),
    `home extra hrefs ${JSON.stringify(extras)}`,
  );
});

await check('home: garment chips switch the live garment', async () => {
  const group = page.getByRole('group', { name: 'Garment' });
  await group.getByText('Cape blouse', { exact: true }).click();
  expect(await group.getByRole('radio', { name: 'Cape blouse' }).isChecked(), 'chip not checked');
  await page.keyboard.press('ArrowLeft');
  const checked = await group
    .locator('input:checked')
    .evaluate((input) => input.labels[0].innerText);
  expect(checked.trim() === 'Lattice maxi dress', `arrow key moved to ${checked}`);
});

await check('lookbook: grid and editorial remix links, studio extras section', async () => {
  await open('/collections/where-ajrakh-meets-kalamkari');
  const grid = await hrefs('main ul[aria-label="Looks"] a[href*="remix="]');
  expect(
    JSON.stringify(grid) === JSON.stringify(LOOKS.map((n) => `/studio/new?remix=${n}`)),
    `grid remix hrefs ${JSON.stringify(grid)}`,
  );
  const extras = await hrefs('#studio-extras a');
  expect(
    JSON.stringify(extras) ===
      JSON.stringify([
        '/studio/new?extra=archive-09-saree',
        '/studio/new?extra=archive-10-dupatta',
      ]),
    `extras hrefs ${JSON.stringify(extras)}`,
  );
  await open('/collections/where-ajrakh-meets-kalamkari?view=editorial');
  const spreads = await hrefs('main article a[href*="remix="]');
  expect(
    JSON.stringify(spreads) === JSON.stringify(LOOKS.map((n) => `/studio/new?remix=${n}`)),
    `spread remix hrefs ${JSON.stringify(spreads)}`,
  );
});

async function remixFromCollection(itemName, expectGarment) {
  await open(`/collections/${collectionId}`);
  await page.locator('main header').getByRole('button', { name: 'Remix a look' }).click();
  await page.getByRole('menuitem', { name: itemName }).click();
  await page.waitForURL(/\/studio\/prj_[a-z0-9-]+$/, { timeout: 120000 });
  const projectId = new URL(page.url()).pathname.split('/').pop();
  await page.waitForTimeout(1500);
  const stored = await storedProject(projectId);
  expect(stored, `project ${projectId} not stored`);
  expect(stored.collectionId === collectionId, `collectionId ${stored.collectionId}`);
  expect(stored.garmentId === expectGarment, `garment ${stored.garmentId}`);
  return stored;
}

await check('collection: "Remix a look" → look 05 lands in this collection', async () => {
  await remixFromCollection(/05\s*Plum Monochrome/, 'shirt');
});

await check('collection: "Remix a look" → studio extra lands in this collection', async () => {
  await remixFromCollection(/Paisley End Dupatta/, 'dupatta');
});

await check('collection: the remixes are listed as looks of the collection', async () => {
  await open(`/collections/${collectionId}`);
  await page.locator('main ul[aria-label="Looks"] li').nth(2).waitFor({ timeout: 60000 });
  const count = await page.locator('main ul[aria-label="Looks"] li').count();
  expect(count === 3, `${count} looks in the collection`);
});

await check(
  'collection: look details save through the store and show in the editorial view',
  async () => {
    await page.getByRole('button', { name: 'More actions for Links QA kurta' }).click();
    await page.getByRole('menuitem', { name: /Edit look details/ }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Description').fill('Indigo ground, madder border: a links QA note.');
    await dialog.getByRole('button', { name: 'Save details' }).click();
    await page.getByText('Look details saved').first().waitFor();
    await open(`/collections/${collectionId}?view=editorial`);
    await page
      .getByText('Indigo ground, madder border: a links QA note.')
      .waitFor({ timeout: 60000 });
  },
);

if (shotDir) await page.screenshot({ path: `${shotDir}/links-end.png` });
console.log(errors.length ? `console errors:\n${errors.join('\n')}` : 'no console errors');
await browser.close();
process.exit(failures ? 1 : 0);
