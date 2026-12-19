/*
 * Overlay canvases (ARCHITECTURE §8.7 overlay contract): three full-size
 * canvases drawn over base + motifs with fixed composite operations.
 *   shade   (multiply)   fold valleys and turned-away flanks, ambient occlusion,
 *                        the cylindrical form of each piece, key-light falloff
 *   light   (screen)     fold ridges catching light, sheen, key-light glow
 *   texture (soft-light) the procedural weave, following each piece's grain
 * All three are cut to the garment coverage, so the stage is never touched.
 * Every effect scales with its realism slider; at 0 the canvas is null.
 */
import { getAmbientOcclusion } from '@/engine/fabric/ambientOcclusion.js';
import { context2d, drawGridCanvas, newCanvas } from '@/engine/fabric/canvasKit.js';
import { canvasCost, createLru } from '@/engine/fabric/lru.js';
import { getSheenCanvas } from '@/engine/fabric/sheen.js';
import { getFabricTexture } from '@/engine/fabric/texture.js';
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

/** Cross-axis gradient of a piece: dark at both turning edges (heavier away from the light), a soft lit band. */
function paintForm(shade, light, region, extent, strength, lustre) {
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

  const dark = shade.createLinearGradient(x0, y0, x1, y1);
  for (const [stop, alpha] of [[0, 0.24], [0.1, 0.1], [0.26, 0.015], [0.42, 0], [0.68, 0.025], [0.86, 0.11], [1, 0.3]]) {
    dark.addColorStop(stop, `rgba(${SHADE_RGB}, ${(alpha * weight).toFixed(4)})`);
  }
  shade.save();
  shade.clip(path);
  shade.fillStyle = dark;
  shade.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  shade.restore();

  const lit = light.createLinearGradient(x0, y0, x1, y1);
  for (const [stop, alpha] of [[0, 0], [0.16, 0], [0.31, 0.085], [0.47, 0], [1, 0]]) {
    lit.addColorStop(stop, `rgba(${LIGHT_RGB}, ${(alpha * weight * lustre).toFixed(4)})`);
  }
  light.save();
  light.clip(path);
  light.fillStyle = lit;
  light.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  light.restore();
}

function paintFormShading(shade, light, frame) {
  const lustre = lustreOf(frame.texture);
  const regions = visibleRegions(frame.project, frame.view);
  const bodyExtent = unionBounds(
    regions.filter(({ region }) => regionGroup(frame.garment, region.id) === 'body').map(({ region }) => regionBounds(region)),
  );
  for (const { region } of regions) {
    const group = regionGroup(frame.garment, region.id);
    const extent = group === 'body' && bodyExtent ? bodyExtent : regionBounds(region);
    paintForm(shade, light, region, extent, frame.realism.shadows, lustre);
  }
}

/** Gentle falloff from the top-left key light across the whole garment. */
function paintKeyLight(shade, light, frame) {
  const b = viewBounds(frame.view);
  const s = frame.realism.shadows;
  const fall = shade.createLinearGradient(b.x, b.y, b.x + b.width, b.y + b.height);
  fall.addColorStop(0, `rgba(${SHADE_RGB}, 0)`);
  fall.addColorStop(0.45, `rgba(${SHADE_RGB}, ${(0.035 * s).toFixed(4)})`);
  fall.addColorStop(1, `rgba(${SHADE_RGB}, ${(0.2 * s).toFixed(4)})`);
  shade.fillStyle = fall;
  shade.fillRect(b.x, b.y, b.width, b.height);

  const gx = b.x + b.width * 0.3;
  const gy = b.y + b.height * 0.2;
  const glow = light.createRadialGradient(gx, gy, 0, gx, gy, Math.hypot(b.width, b.height) * 0.55);
  glow.addColorStop(0, `rgba(${LIGHT_RGB}, ${(0.11 * s * lustreOf(frame.texture)).toFixed(4)})`);
  glow.addColorStop(1, `rgba(${LIGHT_RGB}, 0)`);
  light.fillStyle = glow;
  light.fillRect(b.x, b.y, b.width, b.height);
}

function paintTexture(ctx, frame) {
  const { scale, fabric, texture } = frame;
  const tile = getFabricTexture(fabric.textureId, { scale, seed: TEXTURE_SEED, params: texture.params });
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

function buildShadeAndLight(frame) {
  const { width, height, scale, realism, field, view, texture } = frame;
  const folds = field && !field.empty ? realism.folds : 0;
  const hasShade = folds > 0 || realism.shadows > 0;
  const sheenParams = texture.params.sheen;
  const sheen = {
    strength: Math.max(sheenParams.strength, MIN_SHEEN.strength),
    angle: sheenParams.angle,
    width: sheenParams.strength > 0 ? sheenParams.width : MIN_SHEEN.width,
  };
  const hasLight = folds > 0 || realism.shadows > 0 || (realism.sheen > 0 && field && !field.empty);
  let shade = null;
  let light = null;
  if (hasShade || hasLight) {
    shade = newCanvas(width, height);
    light = newCanvas(width, height);
    const sc = context2d(shade);
    const lc = context2d(light);
    if (folds > 0) {
      drawGridCanvas(sc, field.shade, { cell: field.cell, scale, alpha: folds });
      drawGridCanvas(lc, field.light, { cell: field.cell, scale, alpha: folds * lustreOf(texture) });
    }
    if (realism.sheen > 0 && field && !field.empty) {
      drawGridCanvas(lc, getSheenCanvas(field, sheen, texture.params.weave), { cell: field.cell, scale, alpha: realism.sheen });
    }
    if (realism.shadows > 0) {
      sc.save();
      sc.globalAlpha = realism.shadows;
      const occlusion = getAmbientOcclusion(view, { width, height, scale, hiddenRegions: hiddenRegionIds(frame.project, view), cache: frame.cacheable });
      sc.imageSmoothingEnabled = true;
      sc.imageSmoothingQuality = 'high';
      sc.drawImage(occlusion, 0, 0, width, height);
      sc.restore();
      sc.setTransform(scale, 0, 0, scale, 0, 0);
      lc.setTransform(scale, 0, 0, scale, 0, 0);
      paintFormShading(sc, lc, frame);
      paintKeyLight(sc, lc, frame);
    }
    cutToCoverage(sc, frame.coverage);
    cutToCoverage(lc, frame.coverage);
  }
  return { shade: hasShade ? shade : null, light: hasLight ? light : null };
}

/**
 * Overlay canvases for a render frame (cached by view, size, realism, fabric and coverage).
 * Callers must not mutate them.
 * @returns {{ shade: object|null, light: object|null, texture: object|null }}
 */
export function getOverlayLayers(frame) {
  const { view, width, height, scale, realism, fabric, project, texture } = frame;
  const key = [
    `${width}x${height}@${scale}`,
    realism.folds,
    realism.shadows,
    realism.sheen,
    fabric.textureId,
    fabric.intensity,
    JSON.stringify(texture.params),
    coverageSignature(project, view, texture.params.sheer),
  ].join('|');
  let cache = overlayCache.get(view);
  if (!cache) {
    cache = createLru({ max: 3, maxCost: 36_000_000, costOf: (v) => canvasCost(v.shade) + canvasCost(v.light) + canvasCost(v.texture) });
    overlayCache.set(view, cache);
  }
  const cached = cache.get(key);
  if (cached) return cached;
  const { shade, light } = buildShadeAndLight(frame);
  let textureCanvas = null;
  if (fabric.intensity > 0) {
    textureCanvas = newCanvas(width, height);
    const tc = context2d(textureCanvas);
    paintTexture(tc, frame);
    cutToCoverage(tc, frame.coverage);
  }
  const layers = Object.freeze({ shade, light, texture: textureCanvas });
  return frame.cacheable ? cache.set(key, layers) : layers;
}
