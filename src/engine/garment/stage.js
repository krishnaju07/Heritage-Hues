/*
 * The stage the garment hangs on: a softly lit studio backdrop, the cast
 * shadow under the garment, and the coverage mask (alpha of the garment's
 * visible pieces) that the shadow and every overlay are cut to.
 */
import { ARTBOARD, STAGE_BACKGROUNDS } from '@/constants';
import { darken, isDark, lighten, parseColor } from '@/engine/color';
import { createLru, canvasCost } from '@/engine/fabric/lru.js';
import { context2d, newCanvas } from '@/engine/fabric/canvasKit.js';
import { getPath2D } from '@/engine/geometry';
import { coverageSignature, SHEER_OPACITY, visibleRegions } from './projectView.js';

/**
 * Stage colour of a project, or null for a transparent render.
 * @param {object} project
 * @param {boolean} [transparent]
 */
export function resolveStageColor(project, transparent = false) {
  if (transparent) return null;
  const stage = project?.stage ?? {};
  if (stage.background === 'custom') return parseColor(stage.color) ? stage.color : STAGE_BACKGROUNDS[0].color;
  const preset = STAGE_BACKGROUNDS.find((entry) => entry.id === stage.background) ?? STAGE_BACKGROUNDS[0];
  return preset.color;
}

/** Studio backdrop: the stage colour, a touch brighter behind the garment, falling off to the corners. */
export function paintStage(ctx, color, { scale }) {
  const dark = isDark(color);
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const cx = ARTBOARD.width * 0.5;
  const cy = ARTBOARD.height * 0.44;
  const gradient = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.hypot(ARTBOARD.width, ARTBOARD.height) * 0.62);
  gradient.addColorStop(0, lighten(color, dark ? 0.07 : 0.045) ?? color);
  gradient.addColorStop(0.55, color);
  gradient.addColorStop(1, darken(color, dark ? 0.18 : 0.07) ?? color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, ARTBOARD.width, ARTBOARD.height);
  ctx.restore();
}

/**
 * Soft cast shadow of the garment on the stage: a wide ambient shadow plus a
 * tighter contact shadow, offset away from the top-left key light.
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLCanvasElement|OffscreenCanvas} coverage  coverage mask at the render size
 * @param {{ scale: number, stageColor: string|null }} options
 */
export function paintGarmentShadow(ctx, coverage, { scale, stageColor }) {
  const dark = stageColor ? isDark(stageColor) : false;
  const tone = dark ? '0, 0, 0' : '58, 42, 32';
  const far = coverage.width + Math.ceil(160 * scale);
  const passes = [
    { blur: 46, x: 16, y: 30, alpha: dark ? 0.5 : 0.2 },
    { blur: 12, x: 5, y: 9, alpha: dark ? 0.42 : 0.16 },
  ];
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const pass of passes) {
    ctx.shadowColor = `rgba(${tone}, ${pass.alpha})`;
    ctx.shadowBlur = pass.blur * scale;
    ctx.shadowOffsetX = far + pass.x * scale;
    ctx.shadowOffsetY = pass.y * scale;
    ctx.drawImage(coverage, -far, 0);
  }
  ctx.restore();
}

const coverageCache = new WeakMap();

/**
 * Alpha mask of the visible garment pieces (opacity and sheerness included), cached.
 * White with alpha; used with destination-in to cut overlays to the cloth.
 */
export function getCoverageMask(project, view, { scale, width, height, sheer = false }) {
  const key = `${width}x${height}@${scale}|${coverageSignature(project, view, sheer)}`;
  let cache = coverageCache.get(view);
  if (!cache) {
    cache = createLru({ max: 4, maxCost: 24_000_000, costOf: canvasCost });
    coverageCache.set(view, cache);
  }
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = newCanvas(width, height);
  const ctx = context2d(canvas);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = '#ffffff';
  for (const { region, style } of visibleRegions(project, view)) {
    ctx.globalAlpha = style.opacity * (sheer ? SHEER_OPACITY : 1);
    ctx.fill(getPath2D(region.path));
  }
  return cache.set(key, canvas);
}
