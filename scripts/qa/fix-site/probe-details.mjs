#!/usr/bin/env node
/**
 * Site QA probe: save look details (description + fabric) from a collection's grid and list every
 * element that shows the saved fabric text in the editorial view (it must appear once).
 *   node scripts/qa/fix-site/probe-details.mjs
 */
import { chromium } from 'playwright';

const origin = 'http://localhost:5173';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => window.sessionStorage.setItem('hues:welcomed', '1'));
const page = await context.newPage();
page.setDefaultTimeout(90000);
await page.goto(`${origin}/collections`, { waitUntil: 'load', timeout: 120000 });
await page.locator('main#main h1').first().waitFor({ timeout: 120000 });
const collectionId = await page.evaluate(async () => {
  const services = await import('/src/services/index.js');
  const model = await import('/src/model/index.js');
  const collection = model.createCollection({ name: 'Probe' });
  const project = model.setProjectCollection(
    model.createProject({ garmentId: 'blouse', name: 'Bravo' }),
    collection.id,
  );
  await services.projectRepo.save(project);
  await services.collectionRepo.save({ ...collection, projectIds: [project.id] });
  return collection.id;
});
await page.goto(`${origin}/collections/${collectionId}`, { waitUntil: 'load', timeout: 120000 });
await page.getByRole('button', { name: 'More actions for Bravo' }).click();
await page.getByRole('menuitem', { name: /Edit look details/ }).click();
const dialog = page.getByRole('dialog', { name: 'Bravo' });
await dialog.getByLabel('Description').fill('A cape blouse in madder and indigo.');
await dialog.getByLabel('Fabric').fill('Ajrakh silk · Cotton-linen');
await dialog.getByRole('button', { name: 'Save details' }).click();
await page.getByText('Look details saved').first().waitFor();
await page.getByRole('radio', { name: 'Editorial' }).click();
await page.getByText('A cape blouse in madder and indigo.').waitFor();
const hits = await page.getByText('Ajrakh silk · Cotton-linen').evaluateAll((els) =>
  els.map((el) => ({
    tag: el.tagName,
    text: el.textContent.slice(0, 80),
    inDialog: Boolean(el.closest('[role="dialog"]')),
    room: el.closest('[data-room]')?.dataset.room ?? null,
    parent: el.parentElement?.outerHTML.slice(0, 200),
  })),
);
console.log(JSON.stringify(hits, null, 1));
await browser.close();
