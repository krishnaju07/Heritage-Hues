/*
 * Ambient occlusion for a garment view (ARCHITECTURE §8.6): soft, blurred
 * inner shadows where pieces overlap (sleeve over body, collar over yoke),
 * along every piece's own edges (cloth turning away from the viewer), the
 * ambient darkening of inner pieces (`region.shade`) and seam grooves.
 * Encoded as warm black with alpha, for multiply compositing.
 */
import { ARTBOARD } from '@/constants';
import { getPath2D } from '@/engine/geometry';
import { clamp } from '@/utils/math.js';
import { context2d, newCanvas } from './canvasKit.js';
import { canvasCost, createLru } from './lru.js';

const TINT = '38, 24, 22';
const tint = (alpha) => `rgba(${TINT}, ${clamp(alpha, 0, 1).toFixed(3)})`;

/** view → LRU of AO canvases by scale and hidden-region set. */
const aoCache = new WeakMap();

/**
 * Paint only the blurred shadow of a path (the shape itself is drawn off-canvas).
 * Offsets and blur are in garment units.
 */
export function paintCastShadow(ctx, path, { scale, blur, offsetX = 0, offsetY = 0, color }) {
  const far = Math.ceil((ARTBOARD.width + blur * 4 + 200) * scale);
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, -far, 0);
  ctx.shadowColor = color;
  ctx.shadowBlur = blur * scale;
  ctx.shadowOffsetX = far + offsetX * scale;
  ctx.shadowOffsetY = offsetY * scale;
  ctx.fillStyle = '#000';
  ctx.fill(path);
  ctx.restore();
}

/** Soft shadow inside a closed path along its edges (inverse fill, clipped to the path). */
export function paintInnerShadow(ctx, path, { scale, blur, color, offsetX = 0, offsetY = 0 }) {
  const inverse = new Path2D();
  inverse.rect(-ARTBOARD.width, -ARTBOARD.height, ARTBOARD.width * 3, ARTBOARD.height * 3);
  inverse.addPath(path);
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clip(path);
  ctx.shadowColor = color;
  ctx.shadowBlur = blur * scale;
  ctx.shadowOffsetX = offsetX * scale;
  ctx.shadowOffsetY = offsetY * scale;
  ctx.fillStyle = '#000';
  ctx.fill(inverse, 'evenodd');
  ctx.restore();
}

function paintOcclusion(ctx, view, scale, hidden) {
  for (const region of view.regions ?? []) {
    if (hidden.has(region.id)) continue;
    const path = getPath2D(region.path);
    // Overlap: this piece shades the pieces drawn before it (key light from the top left).
    paintCastShadow(ctx, path, { scale, blur: 10, offsetX: 2.5, offsetY: 4.5, color: tint(0.42) });
    // The piece covers whatever lies beneath it.
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fill(path);
    ctx.restore();
    if (region.shade > 0) {
      ctx.save();
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clip(path);
      ctx.fillStyle = tint(clamp(region.shade, 0, 1) * 0.6);
      ctx.fillRect(0, 0, ARTBOARD.width, ARTBOARD.height);
      ctx.restore();
    }
    paintInnerShadow(ctx, path, { scale, blur: 16, color: tint(0.3) });
  }
}

function paintSeamGrooves(ctx, view, scale) {
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = tint(0.2);
  ctx.lineWidth = 1.6;
  ctx.shadowColor = tint(0.32);
  ctx.shadowBlur = 3.5 * scale;
  for (const seam of view.seams ?? []) {
    if (typeof seam === 'string' && seam) ctx.stroke(getPath2D(seam));
  }
  ctx.restore();
}

/**
 * Ambient occlusion canvas of a view at a render size (cached by view, scale and hidden regions).
 * @param {object} view   GarmentView (§5)
 * @param {{ width: number, height: number, scale: number, hiddenRegions?: string[] }} options
 *        hiddenRegions: region ids not drawn (their pieces neither cast nor receive occlusion)
 * @returns {HTMLCanvasElement|OffscreenCanvas} warm black + alpha, draw with multiply
 */
export function getAmbientOcclusion(view, { width, height, scale, hiddenRegions = [] } = {}) {
  if (!view || typeof view !== 'object') throw new TypeError('getAmbientOcclusion: a garment view is required');
  const s = Number(scale) > 0 ? Number(scale) : (Number(width) || ARTBOARD.width) / ARTBOARD.width;
  const w = Math.round(Number(width) || ARTBOARD.width * s);
  const h = Math.round(Number(height) || ARTBOARD.height * s);
  const hidden = new Set(hiddenRegions);
  const key = `${w}x${h}@${s}|${[...hidden].sort().join(',')}`;
  let cache = aoCache.get(view);
  if (!cache) {
    cache = createLru({ max: 4, maxCost: 24_000_000, costOf: canvasCost });
    aoCache.set(view, cache);
  }
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = newCanvas(w, h);
  const ctx = context2d(canvas);
  paintOcclusion(ctx, view, s, hidden);
  paintSeamGrooves(ctx, view, s);
  return cache.set(key, canvas);
}
