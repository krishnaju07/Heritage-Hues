/*
 * Placed motif instances (§4.5) drawn with their transform, opacity, blend and
 * clip. The Konva editor draws the very same instances as live nodes; this is
 * the static equivalent used by exports, thumbnails and the parity check.
 */
import { BLEND_IDS } from '@/constants';
import { runSteps } from '@/engine/cooperative.js';
import { getPath2D } from '@/engine/geometry';
import { clamp, toRadians } from '@/utils/math.js';
import { getAssetImage } from './assets.js';

/**
 * Clip path of an instance: the garment silhouette, one region, or none.
 * Unknown region ids clip to nothing visible (the region is not in this view).
 * @returns {Path2D|null|undefined} null = no clip, undefined = nothing to draw
 */
export function motifClipPath(view, clip) {
  if (!clip || clip === 'none') return null;
  if (clip === 'garment') return getPath2D(view.silhouette);
  const region = view.regions.find((entry) => entry.id === clip);
  return region ? getPath2D(region.path) : undefined;
}

/**
 * Draw one instance at a scale (ctx transform is reset per instance).
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} instance  MotifInstance
 * @param {CanvasImageSource} image
 * @param {{ scale: number, clipPath: Path2D|null, offsetX?: number, offsetY?: number }} options
 */
export function drawMotifInstance(ctx, instance, image, { scale, clipPath, offsetX = 0, offsetY = 0 }) {
  const width = Number(instance.width) || 0;
  const height = Number(instance.height) || 0;
  if (width <= 0 || height <= 0) return;
  ctx.save();
  if (clipPath) {
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    ctx.clip(clipPath);
  }
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  ctx.translate(Number(instance.x) || 0, Number(instance.y) || 0);
  if (instance.rotation) ctx.rotate(toRadians(instance.rotation));
  if (instance.flipX || instance.flipY) ctx.scale(instance.flipX ? -1 : 1, instance.flipY ? -1 : 1);
  ctx.globalAlpha = clamp(Number.isFinite(instance.opacity) ? instance.opacity : 1, 0, 1);
  ctx.globalCompositeOperation = BLEND_IDS.includes(instance.blend) ? instance.blend : 'source-over';
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, -width / 2, -height / 2, width, height);
  ctx.restore();
}

/**
 * Draw every visible instance of a view in z order.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ project: object, view: object, viewId: string, scale: number, assets: object }} frame
 * @returns {number} instances drawn (missing images are skipped)
 */
export function drawMotifInstances(ctx, frame) {
  return runSteps(motifInstanceSteps(ctx, frame));
}

/**
 * Step generator of drawMotifInstances (engine/cooperative.js): a tick after each instance drawn.
 * Instances whose image is missing (an upload that no longer exists) are skipped quietly.
 * @returns {Generator<null, number>} instances drawn
 */
export function* motifInstanceSteps(ctx, { project, view, viewId, scale, assets }) {
  let drawn = 0;
  for (const instance of project?.motifs?.[viewId] ?? []) {
    if (!instance || instance.visible === false || !instance.source) continue;
    const clipPath = motifClipPath(view, instance.clip);
    if (clipPath === undefined) continue;
    const size = Math.max(Number(instance.width) || 0, Number(instance.height) || 0) * scale;
    const image = getAssetImage(assets, instance.source, instance.colors, size);
    if (!image) continue;
    drawMotifInstance(ctx, instance, image, { scale, clipPath });
    drawn += 1;
    yield null;
  }
  return drawn;
}
