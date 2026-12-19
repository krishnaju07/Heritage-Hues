/*
 * Unwarped print painting. Tiling repeats fill with a CanvasPattern whose
 * transform carries the pattern angle (grain + layer angle) and phase; the
 * other repeats draw their placements one by one.
 */
import { applyMatrix, invert, multiply, toMatrix, toMatrixInit } from '../geometry/index.js';
import { cullPlacements, drawPlacements, placementRadius } from './draw.js';
import { isTilingRepeat, motifBox } from './layer.js';
import { placeInBounds } from './place.js';
import { renderTile } from './renderTile.js';
import { computeTile } from './tile.js';

/** Pattern rotation pivot: the region centre (tiling, scatter), the motif (single), the medallion centre (radial). */
export function patternPivot(l, bounds) {
  if (l.repeat === 'single') return [bounds.x + l.single.x * bounds.width, bounds.y + l.single.y * bounds.height];
  if (l.repeat === 'radial') return [bounds.x + l.radial.cx * bounds.width, bounds.y + l.radial.cy * bounds.height];
  return [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2];
}

/**
 * Pattern space → garment units: translate(pivot) · rotate(grain + angle) · translate(offset).
 * Tiling repeats also move their first motif onto the pivot, so prints sit centred in the region.
 */
export function patternMatrix(l, bounds, grain, anchor = [0, 0]) {
  const [px, py] = patternPivot(l, bounds);
  const rotate = toMatrix({ x: px, y: py, rotation: grain + l.angle });
  return multiply(rotate, toMatrix({ x: l.offsetX - anchor[0], y: l.offsetY - anchor[1] }));
}

/** Axis-aligned bounds of a rectangle mapped through a matrix. */
export function transformRect(m, rect) {
  const corners = [
    [rect.x, rect.y],
    [rect.x + rect.width, rect.y],
    [rect.x, rect.y + rect.height],
    [rect.x + rect.width, rect.y + rect.height],
  ].map((p) => applyMatrix(m, p));
  const xs = corners.map((p) => p[0]);
  const ys = corners.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/**
 * Placements for a non-tiling layer in garment units, with the pattern angle and offset applied:
 * p' = pivot + R(grain + angle) · (p − pivot + offset); motif rotations turn by the same angle.
 * @param {object} l normalised layer
 * @param {{ x: number, y: number, width: number, height: number }} bounds region bounds (layout)
 * @param {{ x: number, y: number, width: number, height: number }} area what must be covered
 * @param {number} grain
 * @param {number} aspect
 */
export function placementsForArea(l, bounds, area, grain, aspect) {
  const m = patternMatrix(l, bounds, grain, patternPivot(l, bounds));
  const back = invert(m);
  // Scatter covers the target area mapped back into (unrotated) pattern space.
  const patternArea = back ? transformRect(back, area) : area;
  const turn = grain + l.angle;
  return placeInBounds(l, bounds, { aspect, area: patternArea }).map((p) => {
    const [x, y] = applyMatrix(m, [p.x, p.y]);
    return { ...p, x, y, rotation: p.rotation + turn };
  });
}

/**
 * Paint a layer without warp into ctx (garment-unit transform already set).
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} l normalised layer
 * @param {{ x: number, y: number, width: number, height: number }} bounds layout bounds (region)
 * @param {{ x: number, y: number, width: number, height: number }} area rectangle to fill, garment units
 * @param {number} grain degrees
 * @param {number} pixelScale device px per garment unit (tile resolution)
 * @param {CanvasImageSource} image
 * @param {number} aspect
 */
export function paintFlat(ctx, l, bounds, area, grain, pixelScale, image, aspect) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (isTilingRepeat(l.repeat)) {
    const tile = computeTile(l, { aspect });
    const canvas = renderTile(l, image, pixelScale);
    const pattern = ctx.createPattern(canvas, 'repeat');
    if (!pattern) return;
    const anchor = [tile.placements[0].x, tile.placements[0].y];
    const toUnits = toMatrix({ scaleX: tile.width / canvas.width, scaleY: tile.height / canvas.height });
    pattern.setTransform(toMatrixInit(multiply(patternMatrix(l, bounds, grain, anchor), toUnits)));
    ctx.fillStyle = pattern;
    ctx.fillRect(area.x, area.y, area.width, area.height);
    return;
  }
  const [mw, mh] = motifBox(l.size, aspect);
  const placements = cullPlacements(placementsForArea(l, bounds, area, grain, aspect), area, placementRadius(mw, mh));
  drawPlacements(ctx, image, placements, mw, mh);
}
