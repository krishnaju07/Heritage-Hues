#!/usr/bin/env node
/**
 * Site QA: end-to-end flows of the site module against the running dev server, with role-based
 * locators. Prints PASS / FAIL per check and exits 1 when any check fails.
 *   node scripts/qa/site/flows.mjs [--origin=http://localhost:5173] [--shots=<dir>] [--only=<name part>]
 */
import { chromium } from 'playwright';

const origin =
  process.argv.find((a) => a.startsWith('--origin='))?.slice(9) ?? 'http://localhost:5173';
const shotDir = process.argv.find((a) => a.startsWith('--shots='))?.slice(8) ?? null;
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7) ?? null;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => window.sessionStorage.setItem('hues:welcomed', '1'));
const page = await context.newPage();
page.setDefaultTimeout(60000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
let failures = 0;

async function check(name, fn) {
  if (only && !name.includes(only)) return;
  try {
    await fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}: ${error.message.split('\n')[0]}`);
    if (shotDir) await page.screenshot({ path: `${shotDir}/fail-${failures}.png` }).catch(() => {});
  }
}
const expect = (condition, message) => {
  if (!condition) throw new Error(message);
};
const open = async (path) => {
  await page.goto(`${origin}${path}`, { waitUntil: 'load', timeout: 120000 });
  await page.locator('main#main h1').first().waitFor({ timeout: 120000 });
  await page.waitForTimeout(900);
};
const tileNames = () => page.locator('main ul[aria-label="Looks"] h3 a').allInnerTexts();
const menuFor = async (name) => {
  await page.getByRole('button', { name: `More actions for ${name}` }).click();
};

let collectionUrl = '';

await check('collections: empty state, then create a collection', async () => {
  await open('/collections');
  await page.getByText('No collections yet').waitFor();
  await page.getByRole('button', { name: 'New collection' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'New collection' });
  await dialog.getByRole('button', { name: 'Create collection' }).click();
  await dialog.getByText('Give the collection a name.').waitFor();
  await dialog.getByLabel('Name').fill('QA Monsoon');
  await dialog.getByLabel('Description').fill('Rain-washed blues for the first showers.');
  await dialog.getByRole('button', { name: 'Create collection' }).click();
  await page.waitForURL(/\/collections\/col_/);
  await page.getByRole('heading', { level: 1, name: 'QA Monsoon' }).waitFor();
  collectionUrl = new URL(page.url()).pathname;
  expect((await page.title()).startsWith('QA Monsoon —'), `title is ${await page.title()}`);
});

await check(
  'collection: "New look" opens the dialog with the collection preselected and builds the studio URL',
  async () => {
    await page.getByRole('button', { name: 'Create the first look' }).click();
    const dialog = page.getByRole('dialog', { name: 'Start a new design' });
    await dialog.getByText('Kurta', { exact: true }).click();
    await dialog.getByLabel('Name').fill('Night kurta');
    const collectionValue = await dialog.getByRole('combobox', { name: 'Collection' }).innerText();
    expect(collectionValue.includes('QA Monsoon'), `collection shows "${collectionValue}"`);
    await dialog.getByRole('button', { name: 'Open in the Atelier' }).click();
    await page.waitForURL(/\/studio\//);
    const url = new URL(page.url());
    expect(url.pathname.startsWith('/studio/'), `went to ${url}`);
  },
);

await check('seed three looks through the live store', async () => {
  await open(collectionUrl);
  const id = collectionUrl.split('/').pop();
  await page.evaluate(async (collectionId) => {
    const { useCollectionStore } = await import('/src/stores/index.js');
    const store = useCollectionStore.getState();
    for (const [garmentId, name] of [
      ['kurta', 'Alpha'],
      ['blouse', 'Bravo'],
      ['shirt', 'Charlie'],
    ]) {
      await store.createLook(collectionId, { garmentId, name });
    }
  }, id);
  await page.waitForTimeout(800);
  const names = await tileNames();
  expect(
    ['Alpha', 'Bravo', 'Charlie'].every((n) => names.includes(n)),
    `tiles: ${names.join(', ')}`,
  );
});

await check('reorder from the keyboard and persist', async () => {
  const before = await tileNames();
  const handle = page.getByRole('button', { name: 'Reorder Alpha' });
  await handle.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await page.waitForTimeout(800);
  const after = await tileNames();
  const from = before.indexOf('Alpha');
  expect(
    after.indexOf('Alpha') === from + 1,
    `before ${before.join(',')} after ${after.join(',')}`,
  );
  await open(collectionUrl);
  const reloaded = await tileNames();
  expect(reloaded.join() === after.join(), `after reload ${reloaded.join(',')}`);
});

await check('reorder with "Move earlier" from the menu', async () => {
  const before = await tileNames();
  await menuFor('Alpha');
  await page.getByRole('menuitem', { name: 'Move earlier' }).click();
  await page.waitForTimeout(800);
  const after = await tileNames();
  expect(
    after.indexOf('Alpha') === before.indexOf('Alpha') - 1,
    `before ${before.join(',')} after ${after.join(',')}`,
  );
});

await check('reorder by dragging a tile', async () => {
  const before = await tileNames();
  const items = page.locator('main ul[aria-label="Looks"] > li');
  await items.nth(0).dragTo(items.nth(2));
  await page.waitForTimeout(1200);
  const after = await tileNames();
  expect(
    after[0] !== before[0] && after.includes(before[0]),
    `before ${before.join(',')} after ${after.join(',')}`,
  );
  await open(collectionUrl);
  const reloaded = await tileNames();
  expect(reloaded.join() === after.join(), `after reload ${reloaded.join(',')}`);
});

await check('edit look details and see them in the editorial view', async () => {
  await menuFor('Bravo');
  await page.getByRole('menuitem', { name: /Edit look details/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Bravo' });
  await dialog.getByLabel('Description').fill('A cape blouse in madder and indigo.');
  await dialog.getByLabel('Fabric').fill('Ajrakh silk · Cotton-linen');
  await dialog.getByRole('button', { name: 'Save details' }).click();
  await page.getByText('Look details saved').first().waitFor();
  await page.getByRole('radio', { name: 'Editorial' }).click();
  await page.getByText('A cape blouse in madder and indigo.').waitFor();
  await page.getByText('Ajrakh silk · Cotton-linen').waitFor();
  await page.getByRole('radio', { name: 'Grid' }).click();
});

await check('rename, duplicate and delete a look', async () => {
  await menuFor('Charlie');
  await page.getByRole('menuitem', { name: /Rename/ }).click();
  const rename = page.getByRole('dialog', { name: 'Rename look' });
  await rename.getByLabel('Name').fill('Charlie renamed');
  await rename.getByRole('button', { name: 'Rename' }).click();
  await page.getByRole('link', { name: 'Charlie renamed' }).waitFor();
  const count = (await tileNames()).length;
  await menuFor('Charlie renamed');
  await page.getByRole('menuitem', { name: 'Duplicate' }).click();
  await page.waitForTimeout(1200);
  expect((await tileNames()).length === count + 1, 'duplicate did not add a tile');
  await menuFor('Alpha');
  await page.getByRole('menuitem', { name: /Delete/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete design' }).click();
  await page.waitForTimeout(1200);
  expect(!(await tileNames()).includes('Alpha'), 'Alpha still listed');
});

await check('season filter chips filter the grid', async () => {
  const total = (await tileNames()).length;
  const id = collectionUrl.split('/').pop();
  await page.evaluate(async (collectionId) => {
    const { useCollectionStore } = await import('/src/stores/index.js');
    const { projectRepo } = await import('/src/services/index.js');
    const { updateLook } = await import('/src/model/index.js');
    const meta = useCollectionStore
      .getState()
      .projects.find((p) => p.collectionId === collectionId && p.name === 'Bravo');
    await projectRepo.save(updateLook(await projectRepo.get(meta.id), { season: 'resort' }));
    await useCollectionStore.getState().load();
  }, id);
  await page.getByRole('button', { name: /Resort/ }).click();
  await page.waitForTimeout(600);
  const filtered = await tileNames();
  expect(filtered.length === 1 && filtered[0] === 'Bravo', `filtered: ${filtered.join(',')}`);
  expect(page.url().includes('season=resort'), 'season not kept in the URL');
  await page.getByRole('button', { name: /All seasons/ }).click();
  await page.waitForTimeout(400);
  expect((await tileNames()).length === total, 'All seasons did not restore the grid');
});

await check('projects: search, garment filter and sort', async () => {
  await open('/projects');
  await page.getByRole('searchbox', { name: 'Search designs' }).fill('renamed');
  await page.waitForTimeout(500);
  const names = await page.locator('main article h3').allInnerTexts();
  expect(
    names.length >= 1 && names.every((n) => n.includes('renamed')),
    `results: ${names.join(',')}`,
  );
  expect(page.url().includes('q=renamed'), 'query not kept in the URL');
  await page
    .getByRole('button', { name: 'Clear search' })
    .click()
    .catch(() => page.getByRole('searchbox').fill(''));
  await page.getByRole('radio', { name: 'Name' }).click();
  await page.waitForTimeout(500);
  const sorted = await page.locator('main article h3').allInnerTexts();
  const copy = [...sorted].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true }),
  );
  expect(sorted.join() === copy.join(), `not sorted: ${sorted.join(',')}`);
});

await check('collections: delete a collection, its looks stay in Projects', async () => {
  await open('/collections');
  const looksBefore = await page.evaluate(async () => {
    const { useCollectionStore } = await import('/src/stores/index.js');
    return useCollectionStore.getState().projects.length;
  });
  await page.getByRole('button', { name: 'More actions for QA Monsoon' }).click();
  await page.getByRole('menuitem', { name: /Delete collection/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete collection' }).click();
  await page.getByText('No collections yet').waitFor();
  const looksAfter = await page.evaluate(async () => {
    const { useCollectionStore } = await import('/src/stores/index.js');
    return useCollectionStore.getState().projects.length;
  });
  expect(looksAfter === looksBefore, `looks ${looksBefore} → ${looksAfter}`);
});

await check('home: links, print archive and live preview controls', async () => {
  await open('/');
  const remix = await page.getByRole('link', { name: /Remix look 03/ }).getAttribute('href');
  expect(remix === '/studio/new?remix=03', `remix href ${remix}`);
  const garment = await page.getByRole('link', { name: 'Design a kurta' }).getAttribute('href');
  expect(garment === '/studio/new?garment=kurta', `garment href ${garment}`);
  await page.getByRole('button', { name: /Pattern 05/ }).click();
  await page.waitForTimeout(600);
  expect(
    (await page.getByRole('button', { name: /Pattern 05/ }).getAttribute('aria-pressed')) ===
      'true',
    'archive not pressed',
  );
  await page.getByText('Black Radial Medallion').first().waitFor();
  await page.getByRole('button', { name: 'Next print' }).click();
  await page.getByText('Pattern 06').first().waitFor();
});

await check('theme toggle switches the document theme', async () => {
  const before = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.getByRole('button', { name: /Switch to (dark|light) theme/ }).click();
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => document.documentElement.dataset.theme);
  expect(before !== after, `theme stayed ${before}`);
});

await check('keyboard: skip link is first and moves focus to main', async () => {
  await open('/projects');
  await page.keyboard.press('Tab');
  const first = await page.evaluate(() => document.activeElement?.textContent?.trim());
  expect(first === 'Skip to content', `first focus: ${first}`);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  const hash = new URL(page.url()).hash;
  expect(hash === '#main', `hash ${hash}`);
});

await check('lookbook deep link lands on the look in the editorial view', async () => {
  await open('/collections/where-ajrakh-meets-kalamkari?view=editorial#look-05');
  await page.waitForTimeout(2500);
  const top = await page.evaluate(
    () => document.getElementById('look-05')?.getBoundingClientRect().top,
  );
  expect(typeof top === 'number' && Math.abs(top) < 200, `look-05 top at ${top}`);
  const pressed = await page.getByRole('radio', { name: 'Editorial' }).getAttribute('aria-checked');
  expect(pressed === 'true', `editorial radio aria-checked=${pressed}`);
});

await check('not found page', async () => {
  await open('/no/such/page');
  await page.getByRole('heading', { level: 1, name: /This thread leads/ }).waitFor();
  expect((await page.title()).startsWith('Page not found —'), await page.title());
});

const relevant = errors.filter((e) => !e.includes('ToastProvider') || !e.includes('?t='));
console.log(
  relevant.length ? `console errors:\n  ${relevant.slice(0, 8).join('\n  ')}` : 'no console errors',
);
console.log(failures ? `${failures} check(s) failed` : 'all checks passed');
await browser.close();
process.exitCode = failures ? 1 : 0;
