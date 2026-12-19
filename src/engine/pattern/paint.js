/*
 * paintPrintLayer: the single entry point the garment compositor uses to draw a
 * region print (§8.4, §8.7).
 */
import { imageAspect, isValidBounds, normalizePrintLayer } from './layer.js';
import { paintFlat } from './flat.js';
import { paintDrape, paintFlare } from './warp.js';

/**
 * Paint one print layer over a region.
 * The caller has already clipped ctx to the region and set its transform to garment units × scale.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {{
 *   layer: object,
 *   bounds: { x: number, y: number, width: number, height: number },
 *   grain?: number,
 *   warp?: { type: 'none' } | { type: 'flare', apex: [number, number], spread: number } | { type: 'drape', angle: number, amount: number },
 *   scale?: number,
 *   image: CanvasImageSource | null,
 * }} options bounds = region bounds (garment units); grain = region grain angle (degrees);
 *   scale = device px per garment unit (tile resolution); image = the layer's motif image
 */
export function paintPrintLayer(ctx, { layer, bounds, grain = 0, warp, scale = 1, image }) {
  if (!ctx || !image || !isValidBounds(bounds)) return;
  const l = normalizePrintLayer(layer);
  if (!l.visible || l.opacity <= 0) return;
  const g = Number.isFinite(grain) ? grain : 0;
  const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const aspect = imageAspect(image);

  ctx.save();
  ctx.globalAlpha *= l.opacity;
  ctx.globalCompositeOperation = l.blend;
  if (warp?.type === 'flare') paintFlare(ctx, l, bounds, g, warp, s, image, aspect);
  else if (warp?.type === 'drape') paintDrape(ctx, l, bounds, g, warp, s, image, aspect);
  else paintFlat(ctx, l, bounds, bounds, g, s, image, aspect);
  ctx.restore();
}
