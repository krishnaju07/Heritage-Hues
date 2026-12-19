#!/usr/bin/env node
/**
 * Browser QA for the fix-state integration: runs against the dev server in real Chrome,
 * driving the app's own store modules (same module instances the page uses).
 *
 *   node scripts/qa/fix-state/state-flows.mjs <outDir> [--base=http://localhost:5173]
 *
 * Checks, each cleaned up afterwards:
 *  1. a design created and renamed through the project store appears on /projects without a reload;
 *  2. deleting an upload takes it off the open design and a stored design; undo cannot bring it back;
 *  3. a thumbnail of a design whose upload is gone renders with no console error.
 * Prints one line per check and every console error; exits 1 when a check fails.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [outDir, ...rest] = process.argv.slice(2);
if (!outDir) {
  console.error('usage: node scripts/qa/fix-state/state-flows.mjs <outDir> [--base=url]');
  process.exit(2);
}
const base = (rest.find((a) => a.startsWith('--base=')) ?? '--base=http://localhost:5173').slice(7);
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));

let failed = false;
const report = (name, ok, detail) => {
  if (!ok) failed = true;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

try {
  // The shared dev server is busy (other agents' HMR): wait for the page itself, not network idle.
  await page.goto(`${base}/projects`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('main h1', { timeout: 180000 });
  await page.waitForTimeout(6000);
  await page.screenshot({ path: join(outDir, '1-projects-before.png') });
  // Import the exact module URLs the page loaded (HMR adds ?t=…), so the stores are the page's own.
  await page.evaluate(() => {
    window.__qaImport = (path) => {
      const loaded = performance
        .getEntriesByType('resource')
        .map((e) => e.name)
        .find((name) => new URL(name).pathname === path);
      return import(/* @vite-ignore */ loaded ?? path);
    };
  });

  // 1. Lists follow saves made through the project store (no reload).
  const created = await page.evaluate(async () => {
    const { useCollectionStore, useProjectStore } = await window.__qaImport('/src/stores/index.js');
    await useCollectionStore.getState().load();
    const id = await useProjectStore.getState().create({ garmentId: 'kurta', name: 'QA Draft' });
    const { renameProject } = await window.__qaImport('/src/model/index.js');
    useProjectStore.getState().apply(renameProject, 'QA Monsoon Bloom');
    await useProjectStore.getState().saveNow();
    useProjectStore.getState().close();
    const meta = useCollectionStore.getState().projects.find((m) => m.id === id);
    return { id, name: meta?.name ?? null };
  });
  await page.waitForTimeout(1500);
  const shown = await page
    .getByText('QA Monsoon Bloom')
    .first()
    .isVisible()
    .catch(() => false);
  await page.screenshot({ path: join(outDir, '2-projects-after-save.png') });
  report(
    'saved design listed without reload',
    created.name === 'QA Monsoon Bloom' && shown,
    `meta ${created.name}, on page ${shown}`,
  );

  // 2 + 3. Deleting an upload; undo; thumbnail of a stored design that used it.
  const removal = await page.evaluate(async (stillOpenId) => {
    const stores = await window.__qaImport('/src/stores/index.js');
    const model = await window.__qaImport('/src/model/index.js');
    const services = await window.__qaImport('/src/services/index.js');
    const { useLibraryStore, useProjectStore, useCollectionStore } = stores;
    await useLibraryStore.getState().load();
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="#7a2e1d"/></svg>';
    const [upload] = await useLibraryStore
      .getState()
      .upload([new File([svg], 'QA dot.svg', { type: 'image/svg+xml' })]);
    const source = { kind: 'asset', assetId: upload.id };

    let stored = model.createProject({ garmentId: 'shirt', name: 'QA Stored' });
    stored = model.addPrintLayer(stored, 'front-body', { source });
    stored = await services.projectRepo.save(stored);

    await useProjectStore.getState().load(stillOpenId);
    useProjectStore.getState().apply(model.addPrintLayer, 'front-body', { source });
    useProjectStore.getState().apply(model.updateRegion, 'collar', { color: '#1f3b2d' });
    const before = useProjectStore.getState().past.length;
    await useLibraryStore.getState().removeAsset(upload.id);
    const open = useProjectStore.getState();
    const result = {
      openUses: model.listUsedAssetIds(open.project),
      oneStep: open.past.length === before + 1,
    };
    useProjectStore.getState().undo();
    result.afterUndo = model.listUsedAssetIds(useProjectStore.getState().project);
    result.undoReachedColour =
      useProjectStore.getState().project.regions.collar.color !== '#1f3b2d';
    result.storedUses = model.listUsedAssetIds(await services.projectRepo.get(stored.id));

    // A design still pointing at the deleted upload (e.g. an old copy) renders quietly.
    const dangling = model.addPrintLayer(
      model.createProject({ garmentId: 'kurta' }),
      'front-body',
      {
        source,
      },
    );
    const url = await services.renderThumbnail(dangling, { getAsset: stores.getLibraryAsset });
    result.thumbnail = url.slice(0, 15);

    useProjectStore.getState().close();
    await useCollectionStore.getState().removeLook(stored.id);
    await useCollectionStore.getState().removeLook(stillOpenId);
    return result;
  }, created.id);
  report(
    'open design loses the upload in one undo step',
    removal.openUses.length === 0 && removal.oneStep,
    JSON.stringify(removal.openUses),
  );
  report(
    'undo does not restore the deleted upload',
    removal.afterUndo.length === 0 && removal.undoReachedColour,
    JSON.stringify(removal.afterUndo),
  );
  report(
    'stored design cleaned',
    removal.storedUses.length === 0,
    JSON.stringify(removal.storedUses),
  );
  report(
    'thumbnail with a missing upload renders',
    removal.thumbnail.startsWith('data:image/'),
    removal.thumbnail,
  );
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(outDir, '3-projects-after-cleanup.png') });
  report('no console errors', errors.length === 0, errors.join(' | '));
} catch (error) {
  failed = true;
  console.log(`FAIL  run aborted — ${error.message}`);
  for (const e of errors) console.log(`  console: ${e}`);
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
