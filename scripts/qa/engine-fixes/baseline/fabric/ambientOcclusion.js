/* BASELINE (QA only): src/engine/fabric/ambientOcclusion.js as it was before engine-fixes. */
import { ARTBOARD } from '@/constants';
import { getPath2D, getPathBounds } from '@/engine/geometry';
import { clamp } from '@/utils/math.js';
import { context2d, newCanvas } from '@/engine/fabric/canvasKit.js';
import { canvasCost, createLru } from '@/engine/fabric/lru.js';

const TINT = '38, 24, 22';
const tint = (alpha) => `rgba(${TINT}, ${clamp(alpha, 0, 1).toFixed(3)})`;
export const AO_RESOLUTION = 0.5;
const CAST = Object.freeze({ blur: 10, offsetX: 2.5, offsetY: 4.5, alpha: 0.4 });
const INNER = Object.freeze({ blur: 16, alpha: 0.55 });

const aoCache = new WeakMap();
const boundsCache = new WeakMap();

function boundsOf(region) {
  let bounds = boundsCache.get(region);
  if (!bounds) {
    bounds = getPathBounds(region.path);
    boundsCache.set(region, bounds);
  }
  return bounds;
}

function createWorkbench() {
  const slots = new Map();
  return (name, width, height) => {
    let canvas = slots.get(name);
    if (!canvas || canvas.width < width || canvas.height < height) {
      canvas = newCanvas(Math.max(width, canvas?.width ?? 0), Math.max(height, canvas?.height ?? 0));
      slots.set(name, canvas);
    }
    const ctx = context2d(canvas);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, width, height);
    return { canvas, ctx };
  };
}

/**
 * Blurred alpha mask of a path: white, soft over about `blur` garment units.
 * @returns {{ canvas: object, x: number, y: number, width: number, height: number }} x/y in AO pixels
 */
export function blurredMask(bench, path, bounds, { scale, blur }) {
  const margin = blur * 2.5 + 2;
  const x = Math.floor((bounds.x - margin) * scale);
  const y = Math.floor((bounds.y - margin) * scale);
  const width = Math.max(1, Math.ceil((bounds.width + margin * 2) * scale));
  const height = Math.max(1, Math.ceil((bounds.height + margin * 2) * scale));
  const sharp = bench('sharp', width, height);
  sharp.ctx.setTransform(scale, 0, 0, scale, -x, -y);
  sharp.ctx.fillStyle = '#ffffff';
  sharp.ctx.fill(path);
  // Shrinking by ~the blur radius (area filtered) and stretching back (bilinear) ≈ a Gaussian blur.
  const factor = Math.max(1, blur * scale * 0.7);
  const sw = Math.max(1, Math.round(width / factor));
  const sh = Math.max(1, Math.round(height / factor));
  const small = bench('small', sw, sh);
  small.ctx.imageSmoothingEnabled = true;
  small.ctx.imageSmoothingQuality = 'high';
  small.ctx.drawImage(sharp.canvas, 0, 0, width, height, 0, 0, sw, sh);
  const soft = bench('soft', width, height);
  soft.ctx.imageSmoothingEnabled = true;
  soft.ctx.imageSmoothingQuality = 'medium';
  soft.ctx.drawImage(small.canvas, 0, 0, sw, sh, 0, 0, width, height);
  return { canvas: soft.canvas, x, y, width, height };
}

/** Tint a soft mask in place on a work canvas. */
function tinted(bench, mask, alpha) {
  const layer = bench('tinted', mask.width, mask.height);
  layer.ctx.drawImage(mask.canvas, 0, 0, mask.width, mask.height, 0, 0, mask.width, mask.height);
  layer.ctx.globalCompositeOperation = 'source-in';
  layer.ctx.fillStyle = tint(alpha);
  layer.ctx.fillRect(0, 0, mask.width, mask.height);
  return layer.canvas;
}

function paintRegionOcclusion(ctx, bench, region, scale) {
  const path = getPath2D(region.path);
  const bounds = boundsOf(region);
  // Overlap: this piece shades the pieces drawn before it (key light from the top left).
  const castMask = blurredMask(bench, path, bounds, { scale, blur: CAST.blur });
  const cast = tinted(bench, castMask, CAST.alpha);
  ctx.drawImage(cast, 0, 0, castMask.width, castMask.height, castMask.x + CAST.offsetX * scale, castMask.y + CAST.offsetY * scale, castMask.width, castMask.height);
  // The piece covers whatever lies beneath it.
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fill(path);
  ctx.restore();
  if (region.shade > 0) {
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = tint(clamp(region.shade, 0, 1) * 0.6);
    ctx.fill(path);
    ctx.restore();
  }
  // Edges: tint × (1 − blurred mask) inside the piece — darkest at the edge, gone a blur radius in.
  const innerMask = blurredMask(bench, path, bounds, { scale, blur: INNER.blur });
  const inner = bench('inner', innerMask.width, innerMask.height);
  inner.ctx.setTransform(scale, 0, 0, scale, -innerMask.x, -innerMask.y);
  inner.ctx.fillStyle = tint(INNER.alpha);
  inner.ctx.fill(path);
  inner.ctx.setTransform(1, 0, 0, 1, 0, 0);
  inner.ctx.globalCompositeOperation = 'destination-out';
  inner.ctx.drawImage(innerMask.canvas, 0, 0, innerMask.width, innerMask.height, 0, 0, innerMask.width, innerMask.height);
  ctx.drawImage(inner.canvas, 0, 0, innerMask.width, innerMask.height, innerMask.x, innerMask.y, innerMask.width, innerMask.height);
}

function paintSeamGrooves(ctx, view, scale) {
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [width, alpha] of [[5, 0.06], [2.6, 0.1], [1.2, 0.16]]) {
    ctx.strokeStyle = tint(alpha);
    ctx.lineWidth = width;
    for (const seam of view.seams ?? []) {
      if (typeof seam === 'string' && seam) ctx.stroke(getPath2D(seam));
    }
  }
  ctx.restore();
}


export function getAmbientOcclusion(view, { width, height, scale, hiddenRegions = [], cache: keep = true } = {}) {
  if (!view || typeof view !== 'object') throw new TypeError('getAmbientOcclusion: a garment view is required');
  const s = Number(scale) > 0 ? Number(scale) : (Number(width) || ARTBOARD.width) / ARTBOARD.width;
  const w = Math.round(Number(width) || ARTBOARD.width * s);
  const h = Math.round(Number(height) || ARTBOARD.height * s);
  const hidden = new Set(hiddenRegions);
  const key = `${w}x${h}@${s}|${[...hidden].sort().join(',')}`;
  let cache = aoCache.get(view);
  if (!cache) {
    cache = createLru({ max: 4, maxCost: 12_000_000, costOf: canvasCost });
    aoCache.set(view, cache);
  }
  const cached = cache.get(key);
  if (cached) return cached;
  const aoScale = s * AO_RESOLUTION;
  const canvas = newCanvas(Math.max(1, Math.round(w * AO_RESOLUTION)), Math.max(1, Math.round(h * AO_RESOLUTION)));
  const ctx = context2d(canvas);
  const bench = createWorkbench();
  for (const region of view.regions ?? []) {
    if (!hidden.has(region.id)) paintRegionOcclusion(ctx, bench, region, aoScale);
  }
  paintSeamGrooves(ctx, view, aoScale);
  return keep ? cache.set(key, canvas) : canvas;
}
