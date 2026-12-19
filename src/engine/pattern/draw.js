/*
 * Drawing placements. Each motif is drawn with one setTransform (base × local)
 * instead of save/restore pairs, which keeps dense scatters and tiles fast.
 */
import { multiply, toMatrix } from '../geometry/index.js';

const RAD = Math.PI / 180;

function currentMatrix(ctx) {
  if (typeof ctx.getTransform !== 'function') return null;
  const m = ctx.getTransform();
  return [m.a, m.b, m.c, m.d, m.e, m.f];
}

/** Radius of the circle that encloses a rotated motif box. */
export function placementRadius(motifWidth, motifHeight, scale = 1) {
  return (Math.hypot(motifWidth, motifHeight) / 2) * scale;
}

/**
 * Draw placements of one image, centred, rotated, flipped and scaled.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {CanvasImageSource} image
 * @param {Array<{ x: number, y: number, rotation: number, flipX: boolean, flipY: boolean, scale: number }>} placements
 * @param {number} motifWidth  in the context's current units
 * @param {number} motifHeight
 * @param {{ dx?: number, dy?: number }} [shift] translation added to every placement (wrapped copies)
 */
export function drawPlacements(ctx, image, placements, motifWidth, motifHeight, { dx = 0, dy = 0 } = {}) {
  const base = currentMatrix(ctx);
  for (const p of placements) {
    const w = motifWidth * p.scale;
    const h = motifHeight * p.scale;
    if (base) {
      const local = toMatrix({
        x: p.x + dx,
        y: p.y + dy,
        rotation: p.rotation,
        scaleX: p.flipX ? -1 : 1,
        scaleY: p.flipY ? -1 : 1,
      });
      const [a, b, c, d, e, f] = multiply(base, local);
      ctx.setTransform(a, b, c, d, e, f);
      ctx.drawImage(image, -w / 2, -h / 2, w, h);
    } else {
      ctx.save();
      ctx.translate(p.x + dx, p.y + dy);
      if (p.rotation) ctx.rotate(p.rotation * RAD);
      if (p.flipX || p.flipY) ctx.scale(p.flipX ? -1 : 1, p.flipY ? -1 : 1);
      ctx.drawImage(image, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  }
  if (base) ctx.setTransform(base[0], base[1], base[2], base[3], base[4], base[5]);
}

/**
 * Keep placements whose enclosing circle touches the rectangle.
 * @param {Array<{ x: number, y: number, scale: number }>} placements
 * @param {{ x: number, y: number, width: number, height: number }} rect
 * @param {number} radius unscaled enclosing radius
 */
export function cullPlacements(placements, rect, radius) {
  return placements.filter((p) => {
    const r = radius * p.scale;
    return p.x + r >= rect.x && p.x - r <= rect.x + rect.width && p.y + r >= rect.y && p.y - r <= rect.y + rect.height;
  });
}
