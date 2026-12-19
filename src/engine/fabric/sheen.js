/*
 * Sheen canvas (screen) for lustrous fabrics, built on the fold field grid.
 */
import { ARTBOARD } from '@/constants';
import { alphaFieldCanvas } from './canvasKit.js';
import { LIGHT_TINT } from './foldField.js';
import { computeSheen } from './sheenMath.js';

/** Keyed by the field's (cached, stable) displacement array: entries die with the field. */
const sheenCache = new WeakMap();

/**
 * Highlight bands for a texture's sheen params, following the folds.
 * Returns null when the texture has no sheen. Draw stretched like the fold canvases
 * (`drawGridCanvas`).
 * @param {ReturnType<import('./foldField.js').getFoldField>} field
 * @param {{ strength: number, angle: number, width: number }} sheen
 * @param {string} weave
 * @returns {HTMLCanvasElement|OffscreenCanvas|null}
 */
export function getSheenCanvas(field, sheen, weave) {
  if (!field?.dx || !(sheen?.strength > 0)) return null;
  let byParams = sheenCache.get(field.dx);
  if (!byParams) {
    byParams = new Map();
    sheenCache.set(field.dx, byParams);
  }
  const key = `${sheen.strength}|${sheen.angle}|${sheen.width}|${weave}`;
  let canvas = byParams.get(key);
  if (!canvas) {
    const grid = { cols: field.cols, rows: field.rows, cell: field.cell };
    const alpha = computeSheen(field.surface, grid, sheen, { weave, artboard: ARTBOARD });
    canvas = alphaFieldCanvas(alpha, field.cols, field.rows, LIGHT_TINT);
    byParams.set(key, canvas);
  }
  return canvas;
}
