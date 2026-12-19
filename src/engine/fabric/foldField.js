/*
 * Fold fields: the garment view's fold curves turned into a lit relief and a
 * displacement grid (ARCHITECTURE §8.6). The heavy maths runs once per view
 * and grid resolution; every pixel size that maps to the same grid reuses it.
 */
import { ARTBOARD } from '@/constants';
import { flattenPath } from '@/engine/geometry';
import { clamp } from '@/utils/math.js';
import { alphaFieldCanvas } from './canvasKit.js';
import { computeDisplacement, computeFoldLighting, createGrid, rasterizeFolds } from './foldMath.js';

/** Tints of the fold relief: a warm umber shadow and a warm white highlight. */
export const SHADE_TINT = Object.freeze([38, 24, 22]);
export const LIGHT_TINT = Object.freeze([255, 249, 238]);

/** view object → Map(cell → core field). Views are frozen data, so identity is a safe key. */
const coreCache = new WeakMap();

/**
 * Grid cell size (garment units) for a render scale: about 2.4 px per cell,
 * never coarser than 4 units nor finer than 1.5 units.
 */
export function foldCellSize(scale) {
  const s = Number(scale) > 0 ? Number(scale) : 1;
  return Math.round(clamp(2.4 / s, 1.5, 4) * 4) / 4;
}

/** Fold curves of a view flattened to polylines (multi-subpath folds split up). */
export function foldPolylines(view) {
  const out = [];
  for (const fold of view?.folds ?? []) {
    if (!fold || typeof fold.path !== 'string') continue;
    for (const sub of flattenPath(fold.path, { tolerance: 0.75 })) {
      if (sub.points.length < 2) continue;
      out.push({ points: sub.points, kind: fold.kind, strength: fold.strength, width: fold.width });
    }
  }
  return out;
}

function buildCore(view, cell) {
  const grid = createGrid(ARTBOARD.width, ARTBOARD.height, cell);
  const polylines = foldPolylines(view);
  const { height, relief, potential, sag } = rasterizeFolds(polylines, grid);
  const { dx, dy, max } = computeDisplacement(potential, grid, { sag });
  const lighting = computeFoldLighting(height, relief, grid);
  const empty = polylines.length === 0;
  return Object.freeze({
    ...grid,
    surface: height,
    relief,
    dx,
    dy,
    maxDisplacement: max,
    empty,
    shade: empty ? null : alphaFieldCanvas(lighting.shade, grid.cols, grid.rows, SHADE_TINT),
    light: empty ? null : alphaFieldCanvas(lighting.light, grid.cols, grid.rows, LIGHT_TINT),
  });
}

/**
 * Fold field of one garment view at a render size (cached by view and grid).
 * `shade` (draw with multiply) and `light` (draw with screen) are grid-resolution
 * canvases: draw them stretched to `cols × cell × scale` by `rows × cell × scale`
 * (see `drawGridCanvas`). `dx`/`dy` are displacement in garment units per cell.
 *
 * @param {string} garmentId
 * @param {'front'|'back'} viewId
 * @param {object} view     GarmentView (§5)
 * @param {{ width: number, height: number, scale: number }} size  pixel size of the render
 * @returns {{ width: number, height: number, scale: number, cols: number, rows: number, cell: number,
 *   shade: object|null, light: object|null, dx: Float32Array, dy: Float32Array, surface: Float32Array,
 *   relief: Float32Array, maxDisplacement: number, empty: boolean, key: string }}
 *   `surface` = fold height grid (garment units), `relief` = −1…1 valley/ridge grid.
 */
export function getFoldField(garmentId, viewId, view, { width, height, scale } = {}) {
  if (!view || typeof view !== 'object') throw new TypeError('getFoldField: a garment view is required');
  const s = Number(scale) > 0 ? Number(scale) : (Number(width) || ARTBOARD.width) / ARTBOARD.width;
  const cell = foldCellSize(s);
  let byCell = coreCache.get(view);
  if (!byCell) {
    byCell = new Map();
    coreCache.set(view, byCell);
  }
  let core = byCell.get(cell);
  if (!core) {
    core = buildCore(view, cell);
    byCell.set(cell, core);
  }
  return {
    ...core,
    width: Math.round(Number(width) || ARTBOARD.width * s),
    height: Math.round(Number(height) || ARTBOARD.height * s),
    scale: s,
    key: `${garmentId}|${viewId}|${cell}`,
  };
}
