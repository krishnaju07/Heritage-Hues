#!/usr/bin/env node
/**
 * Inspector QA: drives /lab.html?view=inspector-playground in headless Chrome and
 * checks that controls change the document and that each interaction (a slider
 * drag, a burst of arrow keys, a preset, a colour story) is exactly one undo step.
 *
 *   node scripts/qa/inspector/verify.mjs [baseUrl] [--shots=<dir>]
 *
 * Exit code 1 when any check fails. Console errors are reported as failures.
 */
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const base = args.find((a) => !a.startsWith('--')) ?? 'http://localhost:5173';
const shotsDir = args.find((a) => a.startsWith('--shots='))?.slice(8);
const results = [];
const errors = [];

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));

const lab = (query) => `${base}/lab.html?view=inspector-playground&${query}`;
const state = () =>
  page.evaluate(() => {
    const { useProjectStore, useEditorStore } = window.__inspectorLab;
    const s = useProjectStore.getState();
    return { project: s.project, past: s.past.length, selection: useEditorStore.getState().selection };
  });
const check = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail });
const open = async (query) => {
  // Generous timeouts: the shared dev server can be slow to transform modules.
  await page.goto(lab(query), { waitUntil: 'load', timeout: 300000 });
  await page.waitForFunction(() => window.__inspectorLab?.useProjectStore.getState().project, null, { timeout: 300000 });
  await page.getByRole('tab', { name: 'Properties' }).waitFor({ timeout: 300000 });
  await page.waitForTimeout(600);
};

/** Drag a kit Slider (by accessible name) from 20 % to 70 % of its track. */
async function dragSlider(name) {
  const thumb = page.getByRole('slider', { name, exact: true }).first();
  await thumb.scrollIntoViewIfNeeded();
  const track = thumb.locator('xpath=ancestor::div[contains(@class,"group/track")]');
  const box = await track.boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.2, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i += 1) await page.mouse.move(box.x + box.width * (0.2 + i * 0.0625), y);
  await page.mouse.up();
}

try {
  // Region: add a print, drag size, key-burst spacing, undo, preset, copy / paste.
  await open('select=region:front-body');
  let s0 = await state();
  await page.getByRole('button', { name: 'Add print' }).first().click();
  let s1 = await state();
  const prints = s1.project.regions['front-body'].prints;
  check('Add print adds one layer in one step', prints.length === s0.project.regions['front-body'].prints.length + 1 && s1.past === s0.past + 1, `past ${s0.past}→${s1.past}`);

  const before = await state();
  await dragSlider('Motif size');
  const afterDrag = await state();
  const sizeBefore = before.project.regions['front-body'].prints.at(-1).size;
  const sizeAfter = afterDrag.project.regions['front-body'].prints.at(-1).size;
  check('Motif size drag changes the print', sizeAfter !== sizeBefore, `${sizeBefore}→${sizeAfter}`);
  check('Motif size drag is one undo step', afterDrag.past === before.past + 1, `past ${before.past}→${afterDrag.past}`);

  const spacing = page.getByRole('slider', { name: 'Spacing across', exact: true }).first();
  await spacing.focus();
  // Holding the key auto-repeats keydown without keyup: one gesture, one undo step.
  for (let i = 0; i < 6; i += 1) await page.keyboard.down('ArrowRight');
  await page.keyboard.up('ArrowRight');
  const afterKeys = await state();
  const layerKeys = afterKeys.project.regions['front-body'].prints.at(-1);
  check('Arrow keys on spacing move both linked gaps', layerKeys.spacingX === layerKeys.spacingY && layerKeys.spacingX !== afterDrag.project.regions['front-body'].prints.at(-1).spacingX, `x=${layerKeys.spacingX} y=${layerKeys.spacingY}`);
  check('Holding an arrow key is one undo step', afterKeys.past === afterDrag.past + 1, `past ${afterDrag.past}→${afterKeys.past}`);

  await page.evaluate(() => window.__inspectorLab.useProjectStore.getState().undo());
  const undone = await state();
  check('Undo restores the spacing', undone.project.regions['front-body'].prints.at(-1).spacingX === afterDrag.project.regions['front-body'].prints.at(-1).spacingX);

  // Radios are visually hidden inside their labelled tiles; check through the tile.
  await page.getByRole('radio', { name: 'Scatter' }).check({ force: true });
  const scatter = await state();
  check('Repeat style switches to scatter', scatter.project.regions['front-body'].prints.at(-1).repeat === 'scatter');
  await page.getByRole('button', { name: 'Shuffle' }).click();
  const shuffled = await state();
  check('Shuffle rerolls the scatter seed', shuffled.project.regions['front-body'].prints.at(-1).scatter.seed !== scatter.project.regions['front-body'].prints.at(-1).scatter.seed);

  const prePreset = await state();
  await page.getByRole('button', { name: /^Apply Print Archive 04/ }).first().click();
  const preset = await state();
  check('Print Archive preset replaces the prints in one step', preset.past === prePreset.past + 1 && preset.project.regions['front-body'].color !== prePreset.project.regions['front-body'].color, `past ${prePreset.past}→${preset.past}`);
  if (shotsDir) await page.screenshot({ path: `${shotsDir}/qa-region.png` });

  // Print layer rename: double-click, type, Enter = one undo step; Escape from the menu cancels.
  await open('select=region:front-body');
  await page.getByRole('button', { name: 'Add print' }).first().click();
  const topPrintRow = () => page.locator('ul[aria-label^="Print layers"] > li:first-child button').first();
  const r0 = await state();
  const renamedId = r0.project.regions['front-body'].prints.at(-1).id;
  await topPrintRow().dblclick();
  const nameField = page.getByRole('textbox', { name: 'Print layer name' });
  await nameField.waitFor();
  check('Rename field takes focus', await nameField.evaluate((el) => document.activeElement === el));
  check('Row is not draggable while renaming', await nameField.evaluate((el) => el.closest('li').draggable === false));
  // Pointer drag inside the field selects text instead of picking the row up.
  const fieldBox = await nameField.boundingBox();
  await page.mouse.move(fieldBox.x + 6, fieldBox.y + fieldBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(fieldBox.x + fieldBox.width * 0.6, fieldBox.y + fieldBox.height / 2, { steps: 6 });
  await page.mouse.up();
  const selected = await nameField.evaluate((el) => el.selectionEnd - el.selectionStart);
  check('Pointer drag selects text in the rename field', selected > 0 && (await nameField.isVisible()), `selected ${selected} chars`);
  await nameField.fill('Hem vines');
  await nameField.press('Enter');
  const r1 = await state();
  const renamed = r1.project.regions['front-body'].prints.find((l) => l.id === renamedId);
  check('Rename stores the name in one undo step', renamed?.name === 'Hem vines' && r1.past === r0.past + 1, `name=${renamed?.name} past ${r0.past}→${r1.past}`);
  check('Enter returns focus to the row', await topPrintRow().evaluate((el) => document.activeElement === el));
  await page.getByRole('button', { name: 'Hem vines options' }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  await nameField.waitFor();
  check('Menu Rename opens a focused field', await nameField.evaluate((el) => document.activeElement === el));
  await nameField.fill('Not kept');
  await nameField.press('Escape');
  const r2 = await state();
  check('Escape cancels the rename', r2.past === r1.past && r2.project.regions['front-body'].prints.find((l) => l.id === renamedId).name === 'Hem vines');

  // Wearer's side hint: sided pieces in the front view only.
  const header = page.locator('aside[aria-label="Inspector"] header').first();
  await page.evaluate(() => window.__inspectorLab.useEditorStore.getState().select({ type: 'region', id: 'left-sleeve' }));
  await page.waitForTimeout(300);
  check('Front view hints the wearer’s left', (await header.innerText()).includes('wearer’s left'));
  await page.evaluate(() => window.__inspectorLab.useEditorStore.getState().setView('back'));
  await page.waitForTimeout(300);
  check('Back view shows no side hint', !(await header.innerText()).includes('wearer’s'));

  // Border: show, width drag, preset.
  await open('select=border:bottom-border');
  const b0 = await state();
  await page.getByRole('switch', { name: 'Show this border' }).click();
  const b1 = await state();
  check('Border switch toggles visibility', b1.project.borders['bottom-border'].visible !== b0.project.borders['bottom-border'].visible);
  await dragSlider('Width');
  const b2 = await state();
  check('Border width drag is one undo step', b2.past === b1.past + 1 && b2.project.borders['bottom-border'].width !== b1.project.borders['bottom-border'].width);
  await page.getByRole('button', { name: /kangura/i }).first().click();
  const b3 = await state();
  check('Border preset applies in one step', b3.past === b2.past + 1 && b3.project.borders['bottom-border'].presetId !== b2.project.borders['bottom-border'].presetId, `preset ${b3.project.borders['bottom-border'].presetId}`);

  // Motifs: three selected, align left, distribute, group.
  await open('select=motifs:3');
  const m0 = await state();
  await page.getByRole('button', { name: 'Align left to selection' }).click();
  const m1 = await state();
  const xs = m1.project.motifs.front.map((m) => m.x - m.width / 2);
  check('Align left lines up three motifs', new Set(xs.map((x) => Math.round(x))).size === 1 && m1.past === m0.past + 1, xs.join(','));
  await page.getByRole('button', { name: 'Distribute down' }).click();
  const m2 = await state();
  check('Distribute down changes positions in one step', m2.past === m1.past + 1);
  await page.getByRole('button', { name: 'Group', exact: true }).click();
  const m3 = await state();
  check('Group gives the selection one group id', new Set(m3.project.motifs.front.map((m) => m.groupId)).size === 1 && m3.project.motifs.front[0].groupId);

  // Garment: colour story recolours in one step; realism drag.
  await open('select=garment');
  const g0 = await state();
  await page.getByRole('button', { name: /The Pink Cape/ }).first().click();
  const g1 = await state();
  check('Colour story recolours the garment in one step', g1.past === g0.past + 1 && g1.project.regions['front-body'].color !== g0.project.regions['front-body'].color, `past ${g0.past}→${g1.past}`);
  await page.getByRole('button', { name: 'Fabric' }).first().scrollIntoViewIfNeeded();
  await page.getByRole('radio', { name: 'Silk' }).check({ force: true });
  const g2 = await state();
  check('Fabric texture switches to silk', g2.project.fabric.textureId === 'silk');

  // Layers: keyboard reorder of motifs.
  await open('select=motifs:3&tab=layers');
  const l0 = await state();
  const topRow = page.getByRole('list', { name: /Placed motifs/ }).getByRole('button', { pressed: true }).first();
  await topRow.focus();
  await page.keyboard.press('Alt+ArrowDown');
  const l1 = await state();
  check('Alt+ArrowDown reorders a motif in one step', l1.past === l0.past + 1 && l1.project.motifs.front.map((m) => m.id).join() !== l0.project.motifs.front.map((m) => m.id).join());
} catch (error) {
  check('script', false, error.message.split('\n')[0]);
} finally {
  await browser.close();
}

check('No console errors', errors.length === 0, errors.slice(0, 5).join(' | '));
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? `  (${r.detail})` : ''}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exitCode = failed ? 1 : 0;
