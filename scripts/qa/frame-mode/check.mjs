#!/usr/bin/env node
/**
 * Frame studio QA (docs/EXPERIENCE.md §0, §3): opens keepsake frames from
 * /studio/new links, exercises the five building blocks (each must change the
 * rendered frame), undo, and Keep it, then checks that the downloaded PNG's
 * IHDR size equals the keepsake format's digital size.
 *
 *   node scripts/qa/frame-mode/check.mjs [--base=http://localhost:5173] [--out=<dir>]
 *
 * Runs at 1440 (desktop) and 390 (phone) widths, light and dark. Exits 1 on any
 * failed check. Screenshots and downloaded PNGs go to --out.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { KEEPSAKE_FORMATS } from '../../../src/assets/keepsakes/formats.js';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=') ?? fallback;
const BASE = arg('base', 'http://localhost:5173');
const OUT = arg('out', join(process.cwd(), 'e2e-results', 'frame-mode'));
mkdirSync(OUT, { recursive: true });

const SIGNATURE = 'The inspiration is ours. The expression is yours.';
const BLOCKS = [
  ['Motifs', 'Choose individual floral, geometric and heritage-inspired elements.'],
  ['Colour stories', 'Experiment with indigo, ochre, terracotta and other palettes.'],
  ['Borders', 'Add, remove or replace decorative borders.'],
  ['Prints', 'Mix and match different patterns.'],
  ['Composition', 'Arrange elements and see your interpretation come alive.'],
];
const FORMAT_OF = { 'frame-bookmark': 'bookmark', 'frame-postcard': 'postcard', 'frame-wallpaper': 'wallpaper' };

const failures = [];
const results = [];
function check(ok, message) {
  console.log(`${ok ? '  ok ' : '  FAIL'} ${message}`);
  if (!ok) failures.push(message);
  return ok;
}

/** Width and height from a PNG's IHDR chunk. */
function pngSize(bytes) {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!sig.every((b, i) => bytes[i] === b) || bytes.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const canvasHash = async (page) => {
  const clip = await page.locator('main[aria-label="Design canvas"]').boundingBox();
  const shot = await page.screenshot({ clip, animations: 'disabled' });
  return createHash('sha1').update(shot).digest('hex');
};
/** Wait until the canvas stops changing, then return its hash. */
async function settledHash(page) {
  let last = await canvasHash(page);
  for (let i = 0; i < 12; i += 1) {
    await sleep(450);
    const next = await canvasHash(page);
    if (next === last) return next;
    last = next;
  }
  return last;
}
async function expectChange(page, before, label) {
  for (let i = 0; i < 16; i += 1) {
    const now = await settledHash(page);
    if (now !== before) return check(true, `${label} changes the frame`) && now;
    await sleep(400);
  }
  check(false, `${label} changes the frame`);
  return before;
}

async function openFrame(page, query) {
  await page.goto(`${BASE}/studio/new?${query}`);
  await page.waitForURL(/\/studio\/prj_/, { timeout: 30000 });
  await page.locator('main[aria-label="Design canvas"] canvas').first().waitFor({ timeout: 30000 });
  await sleep(2500);
}

async function skipTourIfShown(page, expectTour) {
  const card = page.getByRole('dialog', { name: 'Motifs' });
  const shown = await card.waitFor({ timeout: expectTour ? 6000 : 1500 }).then(() => true, () => false);
  if (expectTour) {
    check(shown, 'first-visit coach mark opens on Motifs');
    if (shown) {
      check(await card.getByText(BLOCKS[0][1]).isVisible(), 'coach mark carries the client copy');
      check((await card.textContent()).includes('Step 1 of 5'), 'coach marks walk the five building blocks');
    }
  }
  if (shown) await card.getByRole('button', { name: 'Skip tour' }).click();
}

async function keepIt(page, garmentId, tag) {
  const format = KEEPSAKE_FORMATS.find((f) => f.id === FORMAT_OF[garmentId]);
  await page.getByRole('button', { name: 'Keep it' }).click();
  const dialog = page.getByRole('dialog').filter({ hasText: 'Download PNG' });
  await dialog.waitFor();
  const sizeLine = `${format.name} · ${format.digital.width} × ${format.digital.height} px`;
  check(await dialog.getByText(sizeLine).isVisible(), `Keep it shows "${sizeLine}"`);
  const sig = dialog.locator('[data-keepsake-signature]');
  check((await sig.textContent()) === SIGNATURE, 'Keep it shows the keepsake signature');
  const sigStyle = await sig.evaluate((el) => ({ font: getComputedStyle(el).fontFamily, style: getComputedStyle(el).fontStyle }));
  check(/Playfair/i.test(sigStyle.font) && sigStyle.style === 'italic', `signature set in Playfair italic (${sigStyle.font}, ${sigStyle.style})`);
  check((await dialog.getByText(/print-ready/i).count()) === 0, 'no print-ready option while FEATURES.printReadyKeepsakes is off');
  const preview = dialog.locator('img[data-keepsake-preview]');
  await preview.waitFor({ timeout: 60000 });
  const box = await preview.boundingBox();
  const aspect = box.width / box.height;
  const expected = format.digital.width / format.digital.height;
  check(Math.abs(aspect - expected) / expected < 0.03, `preview at the true aspect (${aspect.toFixed(3)} vs ${expected.toFixed(3)})`);
  await page.screenshot({ path: join(OUT, `${tag}-keep-it.png`) });

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 120000 }),
    dialog.getByRole('button', { name: 'Download PNG' }).click(),
  ]);
  const file = join(OUT, `${tag}-${download.suggestedFilename()}`);
  await download.saveAs(file);
  const bytes = readFileSync(file);
  const size = pngSize(bytes);
  results.push({ tag, file, size, expected: format.digital });
  // Save the foot of the keepsake (where the signature sits) at 1:1 for review.
  if (size) {
    const viewer = await page.context().newPage();
    const footHeight = Math.round(Math.min(size.height * 0.16, 420));
    await viewer.setViewportSize({ width: Math.min(size.width, 1800), height: footHeight });
    await viewer.setContent(
      `<body style="margin:0;background:#888"><img src="data:image/png;base64,${bytes.toString('base64')}" style="display:block;margin-top:-${size.height - footHeight}px"></body>`,
    );
    await viewer.waitForTimeout(300);
    await viewer.screenshot({ path: join(OUT, `${tag}-download-foot.png`) });
    await viewer.close();
  }
  check(
    size && size.width === format.digital.width && size.height === format.digital.height,
    `downloaded PNG is ${size?.width} × ${size?.height}, format digital ${format.digital.width} × ${format.digital.height}`,
  );
  const toast = page.getByText(/is downloading/);
  check(await toast.first().waitFor({ timeout: 10000 }).then(() => true, () => false), 'success toast after the download');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
}

async function desktopFlow(page, garmentId, query, tag, expectTour) {
  console.log(`\n# ${tag}`);
  await openFrame(page, query);
  await skipTourIfShown(page, expectTour);
  const rail = page.getByRole('navigation', { name: 'Library sections' });
  const railLabels = await rail.locator('button[data-rail-tab]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  check(JSON.stringify(railLabels) === JSON.stringify(BLOCKS.map((b) => b[0])), `rail holds the five building blocks in order (${railLabels.join(', ')})`);
  for (const gone of ['Garments', 'Textures', 'Uploads']) check((await rail.getByRole('button', { name: gone }).count()) === 0, `no ${gone} tab`);

  const openBlock = async ([title, description]) => {
    const button = rail.getByRole('button', { name: title });
    if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click();
    const panel = page.locator('aside[data-coach="library"]');
    await panel.getByRole('heading', { name: title }).waitFor();
    check(await panel.getByText(description).isVisible(), `${title}: description under the title`);
    return panel;
  };

  let hash = await settledHash(page);
  await page.screenshot({ path: join(OUT, `${tag}-open.png`) });

  // Motifs
  let panel = await openBlock(BLOCKS[0]);
  const chips = panel.getByRole('group', { name: 'Motif families' });
  for (const chip of ['All', 'Ajrakh', 'Kalamkari', 'Floral', 'Paisley', 'Geometric']) check(await chips.getByRole('button', { name: chip }).isVisible(), `motif chip ${chip}`);
  await chips.getByRole('button', { name: 'Floral' }).click();
  await panel.locator('ul[aria-label="Motifs"] li').first().locator('[role="button"], button').first().click();
  hash = await expectChange(page, hash, 'Motifs: adding a floral motif');

  // Colour stories
  panel = await openBlock(BLOCKS[1]);
  await panel.getByRole('button', { name: /^Nilaya earth/ }).click();
  hash = await expectChange(page, hash, 'Colour stories: Nilaya earth');
  check((await panel.getByRole('button', { name: /^Nilaya earth/ }).getAttribute('aria-pressed')) === 'true', 'Nilaya earth marked as applied');

  // Borders
  panel = await openBlock(BLOCKS[2]);
  await panel.getByRole('button', { name: 'Remove border' }).click();
  hash = await expectChange(page, hash, 'Borders: remove');
  await panel.locator('ul li').nth(1).locator('[role="button"], button').first().click();
  hash = await expectChange(page, hash, 'Borders: add a preset');

  // Prints
  panel = await openBlock(BLOCKS[3]);
  check(await panel.getByRole('heading', { name: 'The Print Archive' }).isVisible(), 'Prints: the Print Archive first');
  await panel.locator('ul li').nth(2).locator('[role="button"], button').first().click();
  hash = await expectChange(page, hash, 'Prints: apply Print Archive 03');

  // Composition
  panel = await openBlock(BLOCKS[4]);
  const motifRows = panel.locator('[aria-label^="Placed motifs"] li');
  check((await motifRows.count()) >= 1, 'Composition lists the placed motif');
  await motifRows.first().click();
  await panel.getByRole('button', { name: 'Bring to front' }).waitFor({ timeout: 5000 }).catch(() => {});
  check(await panel.getByRole('button', { name: 'Bring to front' }).isVisible(), 'Composition: order tools for the selection');
  check(await panel.getByRole('button', { name: /Align left/ }).isVisible(), 'Composition: align tools');
  await panel.getByRole('button', { name: 'Lock', exact: true }).click();
  check(await panel.getByRole('button', { name: 'Unlock', exact: true }).isVisible(), 'Composition: lock');
  await panel.getByRole('button', { name: 'Unlock', exact: true }).click();
  await panel.getByRole('button', { name: 'Delete', exact: true }).click();
  hash = await expectChange(page, hash, 'Composition: delete the motif');

  // Undo
  await page.locator('header').getByRole('button', { name: 'Undo', exact: true }).click();
  hash = await expectChange(page, hash, 'Undo');
  check((await motifRows.count()) >= 1, 'Undo brings the motif back');

  // Inspector: no garment-only controls
  const inspector = page.getByRole('complementary', { name: 'Inspector' });
  await page.keyboard.press('Escape');
  for (const gone of ['Realism', 'Fabric', 'Stage', 'Change garment', 'Look details']) {
    check((await inspector.getByText(gone, { exact: true }).count()) === 0, `inspector hides ${gone}`);
  }
  check((await page.getByRole('group', { name: 'Garment view' }).isVisible().catch(() => false)) === false, 'view switch hidden');
  await page.screenshot({ path: join(OUT, `${tag}-edited.png`) });

  await keepIt(page, garmentId, tag);
}

async function phoneFlow(page, garmentId, query, tag) {
  console.log(`\n# ${tag}`);
  await openFrame(page, query);
  await skipTourIfShown(page, false);
  let hash = await settledHash(page);
  await page.screenshot({ path: join(OUT, `${tag}-open.png`) });
  await page.getByRole('navigation', { name: 'Studio panels' }).getByRole('button', { name: 'Create' }).click();
  const strip = page.getByRole('group', { name: 'Building blocks' });
  await strip.waitFor();
  const labels = await strip.getByRole('button').allTextContents();
  check(JSON.stringify(labels) === JSON.stringify(BLOCKS.map((b) => b[0])), `phone sheet strip holds the five blocks (${labels.join(', ')})`);
  await strip.getByRole('button', { name: 'Colour stories' }).click();
  check(await page.getByText(BLOCKS[1][1]).isVisible(), 'phone: Colour stories description');
  await page.screenshot({ path: join(OUT, `${tag}-sheet.png`) });
  await page.getByRole('button', { name: /^Ochre Reverie/ }).click();
  hash = await expectChange(page, hash, 'phone: Colour stories recolour');
  await keepIt(page, garmentId, tag);
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const runs = [
  { kind: 'desktop', garmentId: 'frame-bookmark', query: 'garment=frame-bookmark', scheme: 'light', tour: true },
  { kind: 'desktop', garmentId: 'frame-postcard', query: 'garment=frame-postcard', scheme: 'dark' },
  { kind: 'desktop', garmentId: 'frame-wallpaper', query: 'garment=frame-wallpaper&look=04', scheme: 'light' },
  { kind: 'desktop', garmentId: 'frame-bookmark', query: 'garment=frame-bookmark&look=04', scheme: 'dark' },
  { kind: 'phone', garmentId: 'frame-bookmark', query: 'garment=frame-bookmark&look=04', scheme: 'light' },
  { kind: 'phone', garmentId: 'frame-wallpaper', query: 'garment=frame-wallpaper', scheme: 'dark' },
];
let first = true;
for (const run of runs) {
  const phone = run.kind === 'phone';
  const context = await browser.newContext({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: phone,
    hasTouch: phone,
    acceptDownloads: true,
    colorScheme: run.scheme,
  });
  const tour = Boolean(run.tour && first);
  await context.addInitScript(
    ({ scheme, seen }) => {
      localStorage.setItem('hues:theme', scheme);
      if (seen) localStorage.setItem('hues:frame-onboarding-seen', JSON.stringify({ version: 1, outcome: 'skipped' }));
    },
    { scheme: run.scheme, seen: !tour },
  );
  first = false;
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const tag = `${run.kind}-${run.garmentId}${run.query.includes('look') ? '-look04' : ''}-${run.scheme}`;
  try {
    if (phone) await phoneFlow(page, run.garmentId, run.query, tag);
    else await desktopFlow(page, run.garmentId, run.query, tag, tour);
  } catch (error) {
    check(false, `${tag}: ${error.message.split('\n')[0]}`);
    await page.screenshot({ path: join(OUT, `${tag}-error.png`) }).catch(() => {});
  }
  check(errors.length === 0, `${tag}: no console errors${errors.length ? ` (${errors.slice(0, 3).join(' | ')})` : ''}`);
  await context.close();
}
await browser.close();

console.log('\nDownloads:');
for (const r of results) console.log(`  ${r.tag}: ${r.size?.width} × ${r.size?.height} (expected ${r.expected.width} × ${r.expected.height}) ${r.file}`);
console.log(failures.length ? `\n${failures.length} check(s) failed` : '\nall checks passed');
process.exit(failures.length ? 1 : 0);
