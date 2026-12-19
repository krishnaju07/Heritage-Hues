#!/usr/bin/env node
/**
 * Runs one of the canvas QA scripts that have no theme flag (scripts/qa/canvas/touch.mjs,
 * keyboard.mjs, …) against a theme: a copy of the script with `&theme=<theme>` added to its
 * playground URL runs from this folder, then the copy is removed.
 *
 *   node scripts/qa/fix-canvas/run-themed.mjs <script.mjs> <light|dark> [script args…]
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [script, theme, ...args] = process.argv.slice(2);
if (!script || !['light', 'dark'].includes(theme)) {
  console.error('usage: node scripts/qa/fix-canvas/run-themed.mjs <script.mjs> <light|dark> [script args…]');
  process.exit(2);
}
const source = readFileSync(script, 'utf8');
const patched = source.replaceAll('view=canvas-playground&', `view=canvas-playground&theme=${theme}&`);
if (patched === source) {
  console.error(`${script} does not open the canvas playground; nothing to theme`);
  process.exit(2);
}
const copy = join(dirname(fileURLToPath(import.meta.url)), `.themed-${theme}-${basename(script)}`);
writeFileSync(copy, patched);
try {
  const run = spawnSync(process.execPath, [copy, ...args], { stdio: 'inherit' });
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(copy, { force: true });
}
