/*
 * Pattern-tile export (§8.8 target 'pattern-tile'): an axis-aligned, seamless,
 * roughly square tile a designer can hand to a printer or drop into other tools.
 * The garment grain and pattern angle are not applied (a rotated lattice is not
 * periodic in an axis-aligned tile in general).
 */
import { LIMITS } from '@/constants';
import { createCanvas } from '../canvas.js';
import { toHex } from '../color/index.js';
import { drawPlacements } from './draw.js';
import { imageAspect, isTilingRepeat, motifBox, normalizePrintLayer } from './layer.js';
import { placeInBounds, scatterCell } from './place.js';
import { drawTileContents, renderTile } from './renderTile.js';
import { computeTile } from './tile.js';

const SQRT3_2 = Math.sqrt(3) / 2;

/**
 * Repeat counts (≤ 4 each) that make nx·W by ny·H closest to square.
 * @returns {[number, number]}
 */
export function squareRepeatCounts(width, height) {
  let best = [1, 1];
  let bestScore = Infinity;
  for (let ny = 1; ny <= 4; ny += 1) {
    for (let nx = 1; nx <= 4; nx += 1) {
      const score = Math.abs(Math.log((nx * width) / (ny * height))) + (nx * ny - 1) * 1e-3;
      if (score < bestScore - 1e-9) {
        bestScore = score;
        best = [nx, ny];
      }
    }
  }
  return best;
}

function newCanvas(width, height, background) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context is not available');
  const fill = toHex(background);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

function exportTiling(l, image, pixelSize, background) {
  const tile = computeTile(l, { aspect: imageAspect(image) });
  const [nx, ny] = squareRepeatCounts(tile.width, tile.height);
  const ps = pixelSize / Math.max(nx * tile.width, ny * tile.height);
  const tileCanvas = renderTile(l, image, ps);
  const { canvas, ctx } = newCanvas(tileCanvas.width * nx, tileCanvas.height * ny, background);
  for (let j = 0; j < ny; j += 1) {
    for (let i = 0; i < nx; i += 1) ctx.drawImage(tileCanvas, i * tileCanvas.width, j * tileCanvas.height);
  }
  return canvas;
}

function exportScatter(l, image, pixelSize, background) {
  const aspect = imageAspect(image);
  const [mw, mh] = motifBox(l.size, aspect);
  const cell = scatterCell(l, mw, mh);
  // 7 columns × 8 rows of a hexagonal lattice is within 1 % of square.
  const period = { width: cell * 7, height: cell * SQRT3_2 * 8 };
  const ps = pixelSize / Math.max(period.width, period.height);
  const width = Math.max(1, Math.round(period.width * ps));
  const height = Math.max(1, Math.round(period.height * ps));
  const placements = placeInBounds(l, { x: 0, y: 0, ...period }, { aspect, period });
  const { canvas, ctx } = newCanvas(width, height, background);
  ctx.setTransform(width / period.width, 0, 0, height / period.height, 0, 0);
  drawTileContents(ctx, image, { ...period, placements, motifWidth: mw, motifHeight: mh });
  return canvas;
}

function exportComposition(l, image, pixelSize, background) {
  const aspect = imageAspect(image);
  const [mw, mh] = motifBox(l.size, aspect);
  const gap = Math.max(l.spacingX, l.spacingY);
  let side = Math.max(mw, mh) + gap;
  let placements = [{ x: side / 2, y: side / 2, rotation: l.rotation, flipX: false, flipY: false, scale: 1 }];
  if (l.repeat === 'radial') {
    const probe = placeInBounds({ ...l, radial: { ...l.radial, cx: 0, cy: 0 } }, { x: 0, y: 0, width: 1, height: 1 }, { aspect });
    const reach = Math.max(...probe.map((p) => Math.hypot(p.x, p.y))) + Math.hypot(mw, mh) / 2;
    side = 2 * reach + gap;
    placements = probe.map((p) => ({ ...p, x: p.x + side / 2, y: p.y + side / 2 }));
  }
  const px = Math.max(1, Math.round(pixelSize));
  const { canvas, ctx } = newCanvas(px, px, background);
  ctx.setTransform(px / side, 0, 0, px / side, 0, 0);
  drawPlacements(ctx, image, placements, mw, mh);
  return canvas;
}

/**
 * Render a print layer as a stand-alone tile for export.
 * Tiling repeats: the repeat tile, repeated up to 4 × 4 to be near square. Scatter: a periodic
 * scatter (seamless). Radial and single: the composition centred on a square with its spacing as
 * margin (tiles as a grid of medallions).
 *
 * @param {object} layer PrintLayer
 * @param {{ pixelSize?: number, image: CanvasImageSource, background?: string | null }} options
 *   pixelSize = long side in px (LIMITS.tilePixels); background = hex or null for transparent
 * @returns {HTMLCanvasElement | OffscreenCanvas}
 */
export function exportTile(layer, { pixelSize = LIMITS.tilePixels.default, image, background = null } = {}) {
  if (!image) throw new TypeError('exportTile needs an image');
  const l = normalizePrintLayer(layer);
  const size = Math.min(LIMITS.tilePixels.max, Math.max(LIMITS.tilePixels.min, Number(pixelSize) || 0));
  if (isTilingRepeat(l.repeat)) return exportTiling(l, image, size, background);
  if (l.repeat === 'scatter') return exportScatter(l, image, size, background);
  return exportComposition(l, image, size, background);
}
