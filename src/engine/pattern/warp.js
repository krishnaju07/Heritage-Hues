/*
 * Perspective-aware print warps (§5 Warp). The flat print is rendered into a
 * temporary canvas, then remapped:
 *  - flare: a polar remap (coarse map grid + premultiplied bilinear sampling).
 *    Rows of the print bend into arcs around the apex and columns fan out along
 *    radial grain lines, like a circle-cut skirt; `spread` blends flat (0) → radial (1).
 *  - drape: the print is laid across knife pleats; each pleat face shows a little
 *    more cloth than its width and compresses smoothly into the fold. Remapped in
 *    vertical strips with integer destination edges (no seams), adaptively narrow
 *    only where the fold compresses.
 * Finished outputs are cached, so a warped region whose print did not change
 * costs one drawImage on the next render.
 */
import { createCanvas } from '../canvas.js';
import { createLruCache, invert, multiply, toMatrix } from '../geometry/index.js';
import { paintFlat, patternMatrix, transformRect } from './flat.js';
import { isTilingRepeat } from './layer.js';
import { buildRemapGrid, remapThroughGrid } from './remap.js';
import { imageId, renderTile } from './renderTile.js';
import { getScratch } from './scratch.js';
import { computeTile } from './tile.js';
import { readTilePixels, remapTileThroughGrid, transformGrid } from './tileSample.js';

/** Largest temporary canvas a warp allocates; very large exports render warped regions slightly softer. */
export const MAX_WARP_PIXELS = 12_000_000;
/** Visible pleat width in garment units (the region is divided into whole pleats near this width). */
export const PLEAT_WIDTH = 56;
const STRIP_MAX_PX = 48;
const STRIP_TOLERANCE_PX = 0.2;
const gridCache = createLruCache(8);
const outputCache = createLruCache(6);

const clamp01 = (t) => (Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0);

/**
 * Flare warp: where a destination point samples the flat print.
 * Below the apex the map is polar (continuous and orientation-preserving); above it, it continues
 * the horizontal ray so the two halves meet without a seam.
 * @returns {[number, number]} source point, garment units
 */
export function flareSourcePoint(x, y, apexX, apexY, spread) {
  const s = clamp01(spread);
  const dx = x - apexX;
  const dy = y - apexY;
  if (dy >= 0) {
    const r = Math.sqrt(dx * dx + dy * dy);
    const phi = Math.atan2(dx, dy);
    return [apexX + (1 - s) * dx + s * r * phi, apexY + (1 - s) * dy + s * r];
  }
  return [apexX + dx * (1 - s + (s * Math.PI) / 2), apexY + Math.abs(dx) * s + dy];
}

/** Bounds of the flat-print area a flare needs (grid-sampled map of the region, plus a margin). */
export function flareSourceRect(bounds, apexX, apexY, spread) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const steps = 16;
  for (let j = 0; j <= steps; j += 1) {
    for (let i = 0; i <= steps; i += 1) {
      const x = bounds.x + (bounds.width * i) / steps;
      const [sx, sy] = flareSourcePoint(x, bounds.y + (bounds.height * j) / steps, apexX, apexY, spread);
      minX = Math.min(minX, sx);
      minY = Math.min(minY, sy);
      maxX = Math.max(maxX, sx);
      maxY = Math.max(maxY, sy);
    }
  }
  const margin = 0.02 * Math.max(maxX - minX, maxY - minY) + 2;
  return { x: minX - margin, y: minY - margin, width: maxX - minX + 2 * margin, height: maxY - minY + 2 * margin };
}

/**
 * Drape warp: source offset across the pleats for a destination offset v (both from the pleat
 * frame's left edge). Each pleat of width `period` shows `period × compression` of cloth; the face
 * is nearly flat and the excess folds in towards the pleat edge (t⁴ easing). Continuous, monotonic.
 */
export function pleatSourceOffset(v, period, compression) {
  const k = Math.floor(v / period);
  const t = v / period - k;
  return k * period * compression + period * (t + (compression - 1) * t ** 4);
}

/**
 * Strip edges (in pleat-local units, 0…period) where linear interpolation of the pleat map stays
 * within `tolerance` units and no strip is wider than `maxWidth` units.
 */
export function pleatBreakpoints(period, compression, tolerance, maxWidth) {
  const out = [0];
  const visit = (a, b, depth) => {
    const mid = (a + b) / 2;
    const linear = (pleatSourceOffset(a, period, compression) + pleatSourceOffset(b, period, compression)) / 2;
    const error = Math.abs(pleatSourceOffset(mid, period, compression) - linear);
    if ((error <= tolerance && b - a <= maxWidth) || depth >= 12) {
      out.push(b);
      return;
    }
    visit(a, mid, depth + 1);
    visit(mid, b, depth + 1);
  };
  // Stop just short of the pleat edge so floor() keeps the end inside this pleat.
  visit(0, period * (1 - 1e-9), 0);
  out[out.length - 1] = period;
  return out;
}

function warpScale(scale, areaUnits) {
  return Math.max(0.05, Math.min(scale, Math.sqrt(MAX_WARP_PIXELS / Math.max(1, areaUnits))));
}

function outputKey(l, bounds, grain, warp, se, image) {
  const { visible: _v, opacity: _o, blend: _b, ...geometry } = l;
  return JSON.stringify([imageId(image), geometry, bounds, grain, warp, se]);
}

/** Source garment point for every map-grid node of the destination (cached per region and scale). */
function getFlareGrid(bounds, apexX, apexY, spread, se, ow, oh) {
  const key = [bounds.x, bounds.y, bounds.width, bounds.height, apexX, apexY, spread, se].join('|');
  let grid = gridCache.get(key);
  if (!grid) {
    grid = buildRemapGrid(ow, oh, (px, py) => flareSourcePoint(bounds.x + px / se, bounds.y + py / se, apexX, apexY, spread));
    gridCache.set(key, grid);
  }
  return grid;
}

/** Tiling repeats: sample the repeat tile directly (no flat raster, no large readback). */
function remapFlareFromTile(l, bounds, grain, se, image, aspect, grid, out) {
  const tile = computeTile(l, { aspect });
  const canvas = renderTile(l, image, se);
  const anchor = [tile.placements[0].x, tile.placements[0].y];
  const toUnits = toMatrix({ scaleX: tile.width / canvas.width, scaleY: tile.height / canvas.height });
  const toTile = invert(multiply(patternMatrix(l, bounds, grain, anchor), toUnits));
  remapTileThroughGrid(readTilePixels(canvas), out, transformGrid(grid, toTile));
}

/** Other repeats: rasterise the flat print over the source area, read it back once, remap. */
function remapFlareFromRaster(l, bounds, grain, se, image, aspect, grid, out, apex, spread) {
  // Snap the source origin to the destination pixel grid, so near-identity maps resample nothing.
  const rough = flareSourceRect(bounds, apex[0], apex[1], spread);
  const x = bounds.x + Math.floor((rough.x - bounds.x) * se) / se;
  const y = bounds.y + Math.floor((rough.y - bounds.y) * se) / se;
  const src = { x, y, width: rough.width + (rough.x - x), height: rough.height + (rough.y - y) };
  // A fresh GPU canvas per read: one big readback is fastest there, and never repeats per canvas.
  const source = createCanvas(src.width * se, src.height * se);
  const sctx = source.getContext('2d');
  if (!sctx) throw new Error('2D canvas context is not available');
  sctx.setTransform(se, 0, 0, se, -src.x * se, -src.y * se);
  paintFlat(sctx, l, bounds, src, grain, se, image, aspect);
  const pixels = sctx.getImageData(0, 0, source.width, source.height);
  remapThroughGrid(pixels, out, transformGrid(grid, [se, 0, 0, se, -src.x * se, -src.y * se]));
}

function renderFlare(l, bounds, grain, apexX, apexY, spread, scale, image, aspect) {
  const tiling = isTilingRepeat(l.repeat);
  const src = tiling ? bounds : flareSourceRect(bounds, apexX, apexY, spread);
  const se = warpScale(scale, Math.max(src.width * src.height, bounds.width * bounds.height));
  const ow = Math.max(1, Math.ceil(bounds.width * se));
  const oh = Math.max(1, Math.ceil(bounds.height * se));
  const grid = getFlareGrid(bounds, apexX, apexY, spread, se, ow, oh);
  const output = createCanvas(ow, oh);
  const octx = output.getContext('2d');
  if (!octx) throw new Error('2D canvas context is not available');
  const remapped = octx.createImageData(ow, oh);
  if (tiling) remapFlareFromTile(l, bounds, grain, se, image, aspect, grid, remapped);
  else remapFlareFromRaster(l, bounds, grain, se, image, aspect, grid, remapped, [apexX, apexY], spread);
  octx.putImageData(remapped, 0, 0);
  return { canvas: output, matrix: null, x: bounds.x, y: bounds.y, width: ow / se, height: oh / se };
}

function drawOutput(ctx, out) {
  if (out.matrix) {
    ctx.save();
    ctx.transform(...out.matrix);
    ctx.drawImage(out.canvas, out.x, out.y, out.width, out.height);
    ctx.restore();
  } else {
    ctx.drawImage(out.canvas, out.x, out.y, out.width, out.height);
  }
}

function cached(key, render) {
  let out = outputCache.get(key);
  if (!out) {
    out = render();
    outputCache.set(key, out);
  }
  return out;
}

/** Paint a layer through a flare warp. `ctx` is in garment units (and clipped) as for paintPrintLayer. */
export function paintFlare(ctx, l, bounds, grain, warp, scale, image, aspect) {
  const spread = clamp01(warp.spread);
  const apex = Array.isArray(warp.apex) ? warp.apex : [];
  const apexX = Number.isFinite(apex[0]) ? apex[0] : bounds.x + bounds.width / 2;
  const apexY = Number.isFinite(apex[1]) ? apex[1] : bounds.y;
  if (spread === 0) {
    paintFlat(ctx, l, bounds, bounds, grain, scale, image, aspect);
    return;
  }
  const key = outputKey(l, bounds, grain, { type: 'flare', apexX, apexY, spread }, scale, image);
  drawOutput(ctx, cached(key, () => renderFlare(l, bounds, grain, apexX, apexY, spread, scale, image, aspect)));
}

function renderDrape(l, bounds, grain, angle, amount, scale, image, aspect) {
  const cx = bounds.x + bounds.width / 2;
  const cy = bounds.y + bounds.height / 2;
  const toFrame = multiply(toMatrix({ rotation: -angle }), toMatrix({ x: -cx, y: -cy }));
  const fromFrame = invert(toFrame);
  const frame = transformRect(toFrame, bounds);
  const pleats = Math.max(1, Math.round(frame.width / PLEAT_WIDTH));
  const period = frame.width / pleats;
  const compression = 1 + 1.6 * amount;
  const clothWidth = frame.width * compression;
  const clothLeft = frame.x - (clothWidth - frame.width) / 2;

  const se = warpScale(scale, clothWidth * frame.height);
  const source = getScratch('drape-source', clothWidth * se, frame.height * se);
  source.ctx.setTransform(...multiply(toMatrix({ x: -clothLeft * se, y: -frame.y * se, scaleX: se, scaleY: se }), toFrame));
  const clothRect = { x: clothLeft, y: frame.y, width: clothWidth, height: frame.height };
  paintFlat(source.ctx, l, bounds, transformRect(fromFrame, clothRect), grain, se, image, aspect);

  const ow = Math.max(1, Math.ceil(frame.width * se));
  const oh = Math.max(1, Math.ceil(frame.height * se));
  const output = createCanvas(ow, oh);
  const octx = output.getContext('2d');
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  const local = pleatBreakpoints(period, compression, STRIP_TOLERANCE_PX / se, STRIP_MAX_PX / se);
  const edges = new Set([0, ow]);
  for (let k = 0; k < pleats; k += 1) for (const t of local) edges.add(Math.min(ow, Math.round((k * period + t) * se)));
  const xs = [...edges].sort((a, b) => a - b);
  const sw = source.canvas.width;
  const sh = source.canvas.height;
  for (let i = 1; i < xs.length; i += 1) {
    const x0 = xs[i - 1];
    const x1 = xs[i];
    const s0 = Math.min(sw, pleatSourceOffset(x0 / se, period, compression) * se);
    const s1 = Math.min(sw, pleatSourceOffset(x1 / se, period, compression) * se);
    if (x1 > x0 && s1 - s0 > 1e-3) octx.drawImage(source.canvas, s0, 0, s1 - s0, sh, x0, 0, x1 - x0, oh);
  }
  return { canvas: output, matrix: fromFrame, x: frame.x, y: frame.y, width: ow / se, height: oh / se };
}

/**
 * Paint a layer through a drape warp. `warp.angle` is the direction the pleats run, in degrees from
 * vertical (0 = pleats hang straight down), clockwise positive; `amount` 0…1 sets how much cloth
 * each pleat folds away (up to 2.6× its visible width).
 */
export function paintDrape(ctx, l, bounds, grain, warp, scale, image, aspect) {
  const amount = clamp01(warp.amount);
  if (amount === 0) {
    paintFlat(ctx, l, bounds, bounds, grain, scale, image, aspect);
    return;
  }
  const angle = Number.isFinite(warp.angle) ? warp.angle : 0;
  const key = outputKey(l, bounds, grain, { type: 'drape', angle, amount }, scale, image);
  drawOutput(ctx, cached(key, () => renderDrape(l, bounds, grain, angle, amount, scale, image, aspect)));
}

/** Drop cached warp grids and outputs (tests, memory pressure). */
export function clearWarpCache() {
  gridCache.clear();
  outputCache.clear();
}
