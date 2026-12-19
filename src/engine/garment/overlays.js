/*
 * Overlay canvases (ARCHITECTURE §8.7 overlay contract): three full-size
 * canvases drawn over base + motifs with fixed composite operations.
 *   shade   (multiply)   fold valleys and turned-away flanks, ambient occlusion,
 *                        the cylindrical form of each piece, key-light falloff
 *   light   (screen)     fold ridges catching light, sheen, key-light glow
 *   texture (soft-light) the procedural weave, following each piece's grain
 * All three are cut to the garment coverage, so the stage is never touched.
 * Every effect scales with its realism slider; at 0 the canvas is null.
 *
 * Each canvas is built on its own (its drawing never reads another one), as a
 * step generator (engine/cooperative.js), so a large export can build, draw and
 * free them one at a time instead of holding all three at full size.
 */
import { ambientOcclusionSteps } from '@/engine/fabric/ambientOcclusion.js';
import { context2d, drawGridCanvas, newCanvas, releaseCanvas } from '@/engine/fabric/canvasKit.js';
import { canvasCost, createLru } from '@/engine/fabric/lru.js';
import { getSheenCanvas } from '@/engine/fabric/sheen.js';
import { getFabricTexture } from '@/engine/fabric/texture.js';
import { runSteps } from '@/engine/cooperative.js';
import { getPath2D, getPathBounds } from '@/engine/geometry';
import { clamp, toRadians } from '@/utils/math.js';
import { regionBounds } from './baseLayer.js';
import { coverageSignature, hiddenRegionIds, regionGroup, visibleRegions } from './projectView.js';

const SHADE_RGB = '38, 24, 22';
const LIGHT_RGB = '255, 249, 238';
/** Matte cloth still shows a faint, broad lustre on its folds. */
const MIN_SHEEN = Object.freeze({ strength: 0.16, width: 0.85 });
const TEXTURE_SEED = 7;
/** The weave sits just above the threshold of notice at preview sizes; the intensity slider scales it. */
const TEXTURE_GAIN = 1.6;

/**
 * Highlights are added with screen, which reads as specular light: right for silk, too glossy on
 * matte cotton (especially dark dyes). Matte cloth keeps a share of them, lustrous cloth all.
 */
export function lustreOf(texture) {
  return 0.4 + 0.6 * texture.params.sheen.strength;
}

const overlayCache = new WeakMap();
const silhouetteBounds = new WeakMap();

function viewBounds(view) {
  let bounds = silhouetteBounds.get(view);
  if (!bounds) {
    bounds = getPathBounds(view.silhouette);
    silhouetteBounds.set(view, bounds);
  }
  return bounds;
}

function unionBounds(list) {
  if (list.length === 0) return null;
  const x = Math.min(...list.map((b) => b.x));
  const y = Math.min(...list.map((b) => b.y));
  const right = Math.max(...list.map((b) => b.x + b.width));
  const bottom = Math.max(...list.map((b) => b.y + b.height));
  return { x, y, width: right - x, height: bottom - y };
}

/**
 * Cross-axis gradient of a piece: dark at both turning edges (heavier away from the light) on the
 * shade canvas, a soft lit band on the light canvas.
 * @param {'shade'|'light'} kind
 */
function paintForm(ctx, kind, region, extent, strength, lustre) {
  const g = toRadians(region.grain || 0);
  const ux = Math.cos(g);
  const uy = Math.sin(g);
  const cx = extent.x + extent.width / 2;
  const cy = extent.y + extent.height / 2;
  const half = Math.abs((extent.width / 2) * ux) + Math.abs((extent.height / 2) * uy);
  if (half < 1) return;
  const weight = strength * clamp((half * 2) / 280, 0.3, 1);
  const x0 = cx - ux * half;
  const y0 = cy - uy * half;
  const x1 = cx + ux * half;
  const y1 = cy + uy * half;
  const path = getPath2D(region.path);
  const bounds = regionBounds(region);

  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  if (kind === 'shade') {
    for (const [stop, alpha] of [[0, 0.24], [0.1, 0.1], [0.26, 0.015], [0.42, 0], [0.68, 0.025], [0.86, 0.11], [1, 0.3]]) {
      gradient.addColorStop(stop, `rgba(${SHADE_RGB}, ${(alpha * weight).toFixed(4)})`);
    }
  } else {
    for (const [stop, alpha] of [[0, 0], [0.16, 0], [0.31, 0.085], [0.47, 0], [1, 0]]) {
      gradient.addColorStop(stop, `rgba(${LIGHT_RGB}, ${(alpha * weight * lustre).toFixed(4)})`);
    }
  }
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = gradient;
  ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  ctx.restore();
}

function paintFormShading(ctx, kind, frame) {
  const lustre = lustreOf(frame.texture);
  const regions = visibleRegions(frame.project, frame.view);
  const bodyExtent = unionBounds(
    regions.filter(({ region }) => regionGroup(frame.garment, region.id) === 'body').map(({ region }) => regionBounds(region)),
  );
  for (const { region } of regions) {
    const group = regionGroup(frame.garment, region.id);
    const extent = group === 'body' && bodyExtent ? bodyExtent : regionBounds(region);
    paintForm(ctx, kind, region, extent, frame.realism.shadows, lustre);
  }
}

/** Gentle falloff from the top-left key light across the whole garment (shade), and its glow (light). */
function paintKeyLight(ctx, kind, frame) {
  const b = viewBounds(frame.view);
  const s = frame.realism.shadows;
  if (kind === 'shade') {
    const fall = ctx.createLinearGradient(b.x, b.y, b.x + b.width, b.y + b.height);
    fall.addColorStop(0, `rgba(${SHADE_RGB}, 0)`);
    fall.addColorStop(0.45, `rgba(${SHADE_RGB}, ${(0.035 * s).toFixed(4)})`);
    fall.addColorStop(1, `rgba(${SHADE_RGB}, ${(0.2 * s).toFixed(4)})`);
    ctx.fillStyle = fall;
    ctx.fillRect(b.x, b.y, b.width, b.height);
    return;
  }
  const gx = b.x + b.width * 0.3;
  const gy = b.y + b.height * 0.2;
  const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.hypot(b.width, b.height) * 0.55);
  glow.addColorStop(0, `rgba(${LIGHT_RGB}, ${(0.11 * s * lustreOf(frame.texture)).toFixed(4)})`);
  glow.addColorStop(1, `rgba(${LIGHT_RGB}, 0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(b.x, b.y, b.width, b.height);
}

function* paintTextureSteps(ctx, frame) {
  const { scale, fabric, texture } = frame;
  const tile = getFabricTexture(fabric.textureId, { scale, seed: TEXTURE_SEED, params: texture.params });
  yield null;
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return;
  ctx.globalAlpha = Math.min(1, fabric.intensity * TEXTURE_GAIN);
  for (const { region } of visibleRegions(frame.project, frame.view)) {
    const bounds = regionBounds(region);
    const cx = bounds.x + bounds.width / 2;
    const cy = bounds.y + bounds.height / 2;
    const radius = Math.hypot(bounds.width, bounds.height) * 0.5 * scale + 2;
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clip(getPath2D(region.path));
    // Weave follows the grain of the piece (sleeves run along the arm).
    ctx.translate(cx, cy);
    ctx.rotate(toRadians(region.grain || 0));
    ctx.scale(1 / scale, 1 / scale);
    ctx.fillStyle = pattern;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
    yield null;
  }
  ctx.globalAlpha = 1;
}

function cutToCoverage(ctx, coverage) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(coverage, 0, 0);
  ctx.restore();
}

/** Which overlays a frame has (each one is null when its effects are all at 0). */
export function planOverlays(frame) {
  const { realism, field, texture, fabric } = frame;
  const folds = field && !field.empty ? realism.folds : 0;
  const sheenParams = texture.params.sheen;
  return {
    folds,
    sheen: {
      strength: Math.max(sheenParams.strength, MIN_SHEEN.strength),
      angle: sheenParams.angle,
      width: sheenParams.strength > 0 ? sheenParams.width : MIN_SHEEN.width,
    },
    shade: folds > 0 || realism.shadows > 0,
    light: folds > 0 || realism.shadows > 0 || (realism.sheen > 0 && Boolean(field) && !field.empty),
    texture: fabric.intensity > 0,
  };
}

function* shadeSteps(frame, plan) {
  const { width, height, scale, realism, field, view } = frame;
  const canvas = newCanvas(width, height);
  const sc = context2d(canvas);
  if (plan.folds > 0) drawGridCanvas(sc, field.shade, { cell: field.cell, scale, alpha: plan.folds });
  if (realism.shadows > 0) {
    sc.save();
    sc.globalAlpha = realism.shadows;
    const occlusion = yield* ambientOcclusionSteps(view, { width, height, scale, hiddenRegions: hiddenRegionIds(frame.project, view), cache: frame.cacheable });
    sc.imageSmoothingEnabled = true;
    sc.imageSmoothingQuality = 'high';
    sc.drawImage(occlusion, 0, 0, width, height);
    sc.restore();
    // An uncached occlusion canvas (large exports) is this render's own: free it now.
    if (!frame.cacheable) releaseCanvas(occlusion);
    yield null;
    sc.setTransform(scale, 0, 0, scale, 0, 0);
    paintFormShading(sc, 'shade', frame);
    paintKeyLight(sc, 'shade', frame);
  }
  yield null;
  cutToCoverage(sc, frame.coverage);
  return canvas;
}

function* lightSteps(frame, plan) {
  const { width, height, scale, realism, field, texture } = frame;
  const canvas = newCanvas(width, height);
  const lc = context2d(canvas);
  if (plan.folds > 0) drawGridCanvas(lc, field.light, { cell: field.cell, scale, alpha: plan.folds * lustreOf(texture) });
  if (realism.sheen > 0 && field && !field.empty) {
    drawGridCanvas(lc, getSheenCanvas(field, plan.sheen, texture.params.weave), { cell: field.cell, scale, alpha: realism.sheen });
  }
  if (realism.shadows > 0) {
    lc.setTransform(scale, 0, 0, scale, 0, 0);
    paintFormShading(lc, 'light', frame);
    paintKeyLight(lc, 'light', frame);
  }
  yield null;
  cutToCoverage(lc, frame.coverage);
  return canvas;
}

function* textureSteps(frame) {
  const canvas = newCanvas(frame.width, frame.height);
  const tc = context2d(canvas);
  yield* paintTextureSteps(tc, frame);
  cutToCoverage(tc, frame.coverage);
  return canvas;
}

/**
 * Build one overlay canvas, uncached (the caller owns it). Null when the frame has no such effect.
 * @param {object} frame
 * @param {'shade'|'light'|'texture'} name
 * @returns {Generator<null, HTMLCanvasElement|OffscreenCanvas|null>}
 */
export function* overlayCanvasSteps(frame, name, plan = planOverlays(frame)) {
  if (!plan[name]) return null;
  if (name === 'shade') return yield* shadeSteps(frame, plan);
  if (name === 'light') return yield* lightSteps(frame, plan);
  return yield* textureSteps(frame);
}

function overlayKey(frame) {
  const { view, width, height, scale, realism, fabric, project, texture } = frame;
  return [
    `${width}x${height}@${scale}`,
    realism.folds,
    realism.shadows,
    realism.sheen,
    fabric.textureId,
    fabric.intensity,
    JSON.stringify(texture.params),
    coverageSignature(project, view, texture.params.sheer),
  ].join('|');
}

function overlayCacheOf(view) {
  let cache = overlayCache.get(view);
  if (!cache) {
    cache = createLru({ max: 3, maxCost: 36_000_000, costOf: (v) => canvasCost(v.shade) + canvasCost(v.light) + canvasCost(v.texture) });
    overlayCache.set(view, cache);
  }
  return cache;
}

/** Cached overlays of a frame, or undefined when they have not been built yet. */
export function peekOverlayLayers(frame) {
  return overlayCacheOf(frame.view).get(overlayKey(frame));
}

/**
 * Step generator of getOverlayLayers (engine/cooperative.js).
 * @returns {Generator<null, { shade: object|null, light: object|null, texture: object|null }>}
 */
export function* overlayLayerSteps(frame) {
  const cache = overlayCacheOf(frame.view);
  const key = overlayKey(frame);
  const cached = cache.get(key);
  if (cached) return cached;
  const plan = planOverlays(frame);
  const { shade, light } = yield* shadeAndLightSteps(frame, plan);
  const texture = yield* overlayCanvasSteps(frame, 'texture', plan);
  const layers = Object.freeze({ shade, light, texture });
  return frame.cacheable ? cache.set(key, layers) : layers;
}

/**
 * Shade and light together, in the original interleaved order (both canvases exist from the start):
 * the cached path keeps exactly the drawing sequence the live editor has always had.
 */
function* shadeAndLightSteps(frame, plan) {
  const { width, height, scale, realism, field, view, texture } = frame;
  if (!plan.shade && !plan.light) return { shade: null, light: null };
  const shade = newCanvas(width, height);
  const light = newCanvas(width, height);
  const sc = context2d(shade);
  const lc = context2d(light);
  if (plan.folds > 0) {
    drawGridCanvas(sc, field.shade, { cell: field.cell, scale, alpha: plan.folds });
    drawGridCanvas(lc, field.light, { cell: field.cell, scale, alpha: plan.folds * lustreOf(texture) });
  }
  if (realism.sheen > 0 && field && !field.empty) {
    drawGridCanvas(lc, getSheenCanvas(field, plan.sheen, texture.params.weave), { cell: field.cell, scale, alpha: realism.sheen });
  }
  if (realism.shadows > 0) {
    sc.save();
    sc.globalAlpha = realism.shadows;
    const occlusion = yield* ambientOcclusionSteps(view, { width, height, scale, hiddenRegions: hiddenRegionIds(frame.project, view), cache: frame.cacheable });
    sc.imageSmoothingEnabled = true;
    sc.imageSmoothingQuality = 'high';
    sc.drawImage(occlusion, 0, 0, width, height);
    sc.restore();
    if (!frame.cacheable) releaseCanvas(occlusion);
    yield null;
    sc.setTransform(scale, 0, 0, scale, 0, 0);
    lc.setTransform(scale, 0, 0, scale, 0, 0);
    paintFormShading2(sc, lc, frame);
    paintKeyLight(sc, 'shade', frame);
    paintKeyLight(lc, 'light', frame);
  }
  yield null;
  cutToCoverage(sc, frame.coverage);
  cutToCoverage(lc, frame.coverage);
  return { shade: plan.shade ? shade : null, light: plan.light ? light : null };
}

/** Form shading on both canvases, piece by piece (shade then light for each piece, as always). */
function paintFormShading2(sc, lc, frame) {
  const lustre = lustreOf(frame.texture);
  const regions = visibleRegions(frame.project, frame.view);
  const bodyExtent = unionBounds(
    regions.filter(({ region }) => regionGroup(frame.garment, region.id) === 'body').map(({ region }) => regionBounds(region)),
  );
  for (const { region } of regions) {
    const group = regionGroup(frame.garment, region.id);
    const extent = group === 'body' && bodyExtent ? bodyExtent : regionBounds(region);
    paintForm(sc, 'shade', region, extent, frame.realism.shadows, lustre);
    paintForm(lc, 'light', region, extent, frame.realism.shadows, lustre);
  }
}

/**
 * Overlay canvases for a render frame (cached by view, size, realism, fabric and coverage).
 * Callers must not mutate them.
 * @returns {{ shade: object|null, light: object|null, texture: object|null }}
 */
export function getOverlayLayers(frame) {
  return runSteps(overlayLayerSteps(frame));
}
