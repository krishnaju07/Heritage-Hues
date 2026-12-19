/*
 * Ambient occlusion for a garment view (ARCHITECTURE §8.6): soft, blurred
 * inner shadows where pieces overlap (sleeve over body, collar over yoke),
 * along every piece's own edges (cloth turning away from the viewer), the
 * ambient darkening of inner pieces (`region.shade`) and seam grooves.
 * Encoded as warm black with alpha, for multiply compositing.
 *
 * Blurs are built from a mask pyramid (draw the piece, shrink it with area
 * filtering, stretch it back) and composited, never with shadowBlur, whose
 * cost explodes on CPU-rasterised canvases. The canvas is half the render
 * resolution (it is all soft) and is drawn stretched.
 */
import { ARTBOARD } from '@/constants';
import { getPath2D, getPathBounds } from '@/engine/geometry';
import { clamp } from '@/utils/math.js';
import { runSteps } from '../cooperative.js';
import { context2d, newCanvas, releaseCanvas } from './canvasKit.js';
import { canvasCost, createLru } from './lru.js';

const TINT = '38, 24, 22';
const tint = (alpha) => `rgba(${TINT}, ${clamp(alpha, 0, 1).toFixed(3)})`;
/** Occlusion resolution relative to the render (it is blurred, so half is indistinguishable). */
export const AO_RESOLUTION = 0.5;
/** Blur radii and strengths, garment units. */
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

/** Reusable work canvases for one AO build (`bench.release()` frees them when the build is done). */
function createWorkbench() {
  const slots = new Map();
  const bench = (name, width, height) => {
    let canvas = slots.get(name);
    if (!canvas || canvas.width < width || canvas.height < height) {
      const previous = canvas;
      canvas = newCanvas(Math.max(width, canvas?.width ?? 0), Math.max(height, canvas?.height ?? 0));
      if (previous) releaseCanvas(previous);
      slots.set(name, canvas);
    }
    const ctx = context2d(canvas);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, width, height);
    return { canvas, ctx };
  };
  bench.release = () => {
    for (const canvas of slots.values()) releaseCanvas(canvas);
    slots.clear();
  };
  return bench;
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

/**
 * Ambient occlusion canvas of a view (cached by view, size and hidden regions). The canvas is
 * built at AO_RESOLUTION of the render size: draw it stretched to width × height.
 * @param {object} view   GarmentView (§5)
 * @param {{ width: number, height: number, scale: number, hiddenRegions?: string[], cache?: boolean }} options
 *        width/height/scale of the render; hiddenRegions = region ids not drawn (they neither cast nor
 *        receive); cache = false for one-off renders (large exports) that should not stay in memory
 * @returns {HTMLCanvasElement|OffscreenCanvas} warm black + alpha, draw with multiply
 */
export function getAmbientOcclusion(view, options) {
  return runSteps(ambientOcclusionSteps(view, options));
}

/**
 * Step generator of getAmbientOcclusion (engine/cooperative.js): a tick after each piece.
 * @returns {Generator<null, HTMLCanvasElement|OffscreenCanvas>}
 */
export function* ambientOcclusionSteps(view, { width, height, scale, hiddenRegions = [], cache: keep = true } = {}) {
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
  // Uncached builds (large exports) always return a fresh canvas, which the caller may release.
  const cached = keep ? cache.get(key) : undefined;
  if (cached) return cached;
  const aoScale = s * AO_RESOLUTION;
  const canvas = newCanvas(Math.max(1, Math.round(w * AO_RESOLUTION)), Math.max(1, Math.round(h * AO_RESOLUTION)));
  const ctx = context2d(canvas);
  const bench = createWorkbench();
  for (const region of view.regions ?? []) {
    if (hidden.has(region.id)) continue;
    paintRegionOcclusion(ctx, bench, region, aoScale);
    yield null;
  }
  paintSeamGrooves(ctx, view, aoScale);
  bench.release();
  return keep ? cache.set(key, canvas) : canvas;
}
