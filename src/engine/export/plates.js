/*
 * Garment plates for editorial sheets: a transparent render (with its cast
 * shadow) placed on a studio backdrop, fitted so the garment never runs
 * under the sheet's text block.
 */
import { ARTBOARD } from '@/constants';
import { darken, isDark, lighten } from '@/engine/color';
import { context2d, newCanvas } from '@/engine/fabric/canvasKit.js';
import { countRenderSteps, getSilhouetteBounds, prepareGarmentAssets, renderGarment, renderGarmentAsync } from '@/engine/garment';
import { getPath2D } from '@/engine/geometry';

const PROFILE_SCALE = 0.1; // garment units → profile px (one row per 10 units)
/** Plates are transparent renders without the stage (the cast shadow is kept). */
const PLATE_LAYERS = Object.freeze({ stage: false });

/** Progress units renderPlateView reports through a scheduler. */
export function countPlateSteps(project, garment, viewId) {
  return countRenderSteps(project, garment, viewId, { layers: PLATE_LAYERS });
}

/**
 * Render one view without stage (shadow kept) at a scale. With a scheduler (engine/cooperative.js)
 * the render is cooperative: same pixels, yields to the browser, honours the scheduler's signal.
 * @param {import('@/engine/cooperative.js').Scheduler} [scheduler]
 * @returns {Promise<HTMLCanvasElement|OffscreenCanvas>}
 */
export async function renderPlateView(project, garment, viewId, scale, resolvers, scheduler) {
  const assets = await prepareGarmentAssets(project, garment, viewId, { scale, resolvers });
  scheduler?.check();
  const canvas = newCanvas(ARTBOARD.width * scale, ARTBOARD.height * scale);
  const options = { project, garment, viewId, scale, assets, transparent: true, layers: PLATE_LAYERS };
  if (scheduler) await renderGarmentAsync(context2d(canvas), options, { scheduler });
  else renderGarment(context2d(canvas), options);
  return canvas;
}

/** Studio backdrop for a plate rectangle (sheet units, ctx already scaled). */
export function paintPlate(ctx, rect, color) {
  const dark = isDark(color);
  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.42;
  const gradient = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.hypot(rect.w, rect.h) * 0.62);
  gradient.addColorStop(0, lighten(color, dark ? 0.06 : 0.05) ?? color);
  gradient.addColorStop(0.6, color);
  gradient.addColorStop(1, darken(color, dark ? 0.16 : 0.08) ?? color);
  ctx.fillStyle = gradient;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
}

/**
 * Left-most silhouette x for each 10-unit row (garment units; Infinity where the row is empty).
 * @returns {{ left: Float32Array, step: number }}
 */
export function silhouetteProfile(garment, viewId) {
  const view = garment.views[viewId];
  const cols = Math.ceil(ARTBOARD.width * PROFILE_SCALE);
  const rows = Math.ceil(ARTBOARD.height * PROFILE_SCALE);
  const canvas = newCanvas(cols, rows);
  const ctx = context2d(canvas, { readback: true });
  ctx.setTransform(PROFILE_SCALE, 0, 0, PROFILE_SCALE, 0, 0);
  ctx.fill(getPath2D(view.silhouette));
  const { data } = ctx.getImageData(0, 0, cols, rows);
  const left = new Float32Array(rows).fill(Infinity);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (data[(r * cols + c) * 4 + 3] > 8) {
        left[r] = c / PROFILE_SCALE;
        break;
      }
    }
  }
  return { left, step: 1 / PROFILE_SCALE };
}

/**
 * Place a garment in a plate: as large as `fill` allows, standing near the bottom (or centred in the
 * space above `bottom`), moved right (then shrunk) until its silhouette clears `avoid` (sheet units).
 * @param {{ avoid?: object|null, fill?: number, bottom?: number, gap?: number, align?: 'bottom'|'center', profile?: object }} [options]
 * @returns {{ g: number, x: number, y: number, clear: boolean }} g = sheet units per garment unit;
 *   x, y = sheet position of the artboard origin
 */
export function fitGarment(garment, viewId, plate, { avoid = null, fill = 0.86, bottom = 0.05, gap = 24, align = 'bottom', profile } = {}) {
  const sb = getSilhouetteBounds(garment, viewId);
  const prof = avoid ? (profile ?? silhouetteProfile(garment, viewId)) : null;
  let placement = null;
  for (let attempt = 0; attempt < 7; attempt += 1) {
    const g = Math.min((fill * plate.h) / sb.height, (0.84 * plate.w) / sb.width) * (1 - 0.07 * attempt);
    let x = plate.x + plate.w / 2 - (sb.x + sb.width / 2) * g;
    const top = plate.y + plate.h * 0.04;
    const floor = plate.y + plate.h * (1 - bottom);
    let y = align === 'center' ? (top + floor) / 2 - (sb.y + sb.height / 2) * g : floor - (sb.y + sb.height) * g;
    if (y + sb.y * g < top) y = top - sb.y * g;
    placement = { g, x, y, clear: true };
    if (!prof) return placement;
    let minLeft = Infinity;
    prof.left.forEach((left, row) => {
      const rowTop = y + row * prof.step * g;
      const rowBottom = rowTop + prof.step * g;
      if (rowBottom >= avoid.y && rowTop <= avoid.y + avoid.h) minLeft = Math.min(minLeft, x + left * g);
    });
    const needed = avoid.x + avoid.w + gap - minLeft;
    if (needed <= 0) return placement;
    const room = plate.x + plate.w * 0.97 - (x + (sb.x + sb.width) * g);
    if (needed <= room) return { g, x: x + needed, y, clear: true };
  }
  return { ...placement, clear: false };
}

/** Draw a transparent render at a fitted placement (sheet units). */
export function drawPlacedRender(ctx, render, placement) {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(render, placement.x, placement.y, ARTBOARD.width * placement.g, ARTBOARD.height * placement.g);
  ctx.restore();
}
