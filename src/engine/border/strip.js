/*
 * Strip mode (§8.5): artwork stretched to the band height and tiled along the
 * curve. Straight segments draw whole tiles (overlapping by a fraction of a pixel at
 * joins). Curved segments slice each tile
 * adaptively (each slice spans ≤ 12 px and turns little enough that the band edge stays within
 * 0.6 px of its neighbour), each rotated to the local tangent;
 * neighbouring slices overlap by the wedge the curvature opens on the convex
 * side (plus a fraction of a pixel), extending source and destination together
 * so the overlap repeats the same artwork and no seam shows.
 */
import { borderMotifBox, frameAt } from './layout.js';

const MAX_SLICES = 8000;
/** Longest slice in device px. */
const MAX_SLICE_PX = 12;
/** Largest mismatch, in device px, between neighbouring slices at the band's far edge. */
const EDGE_TOLERANCE_PX = 0.6;

/** Most a slice may turn (radians): taller bands bend in finer steps so their edges stay smooth. */
export function maxSliceBend(reach, scale) {
  return Math.min(0.06, Math.max(0.004, EDGE_TOLERANCE_PX / Math.max(1e-6, reach * scale)));
}

function isStraight(segment) {
  if (segment.closed || segment.centerline.length < 2) return false;
  const a = segment.centerline[0];
  const b = segment.centerline[segment.centerline.length - 1];
  return Math.abs(Math.hypot(b[0] - a[0], b[1] - a[1]) - segment.length) < 1e-6 * Math.max(1, segment.length);
}

/**
 * Tile period along the path and the first tile's start distance.
 * Periodic runs fit a whole number of tiles (artwork and gap stretch together); open runs centre
 * a tile on the middle of the path and cut partial tiles at both ends, like ribbon cut to length.
 * @returns {{ period: number, tileLength: number, firstStart: number }}
 */
export function stripRun(length, tileLength, spacing, periodic) {
  const natural = Math.max(0.01, tileLength + spacing);
  if (periodic) {
    const count = Math.max(1, Math.round(length / natural));
    const stretch = length / count / natural;
    return { period: length / count, tileLength: tileLength * stretch, firstStart: 0 };
  }
  const phase = (((length / 2 - tileLength / 2) % natural) + natural) % natural;
  return { period: natural, tileLength, firstStart: phase > 0 ? phase - natural : 0 };
}

function normalizeAngle(radians) {
  return Math.atan2(Math.sin(radians), Math.cos(radians));
}

function drawSlice(ctx, base, image, slice) {
  const { frame, u0, u1, tileStart, tileLength, height, shift, flipX, flipY, overlap, turn } = slice;
  const iw = image.width;
  const ih = image.height;
  const perUnit = iw / tileLength;
  let sx0 = (u0 - tileStart) * perUnit;
  let sx1 = (u1 - tileStart) * perUnit;
  // Source x must run along the slice's local x axis. That axis points backwards along the path
  // when the band is turned (right-hand bands) and is mirrored for alternate tiles.
  if (flipX !== (turn !== 0)) [sx0, sx1] = [iw - sx1, iw - sx0];
  // Extend source and destination together where the artwork continues; at a tile's own edge the
  // source runs out, so the destination still extends (a sub-pixel stretch) and tile joins overlap.
  const extend = overlap * perUnit;
  const sa = Math.max(0, sx0 - extend);
  const sb = Math.min(iw, sx1 + extend);
  if (sb - sa <= 1e-6) return;
  const length = u1 - u0;
  const left = overlap;
  const right = overlap;
  const angle = frame.angle + turn;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const fx = flipX ? -1 : 1;
  const fy = flipY ? -1 : 1;
  const [a, b, c, d] = [cos * fx, sin * fx, -sin * fy, cos * fy];
  const e = frame.x + frame.nx * shift;
  const f = frame.y + frame.ny * shift;
  // base × local, set directly: far cheaper than save/transform/restore per slice.
  ctx.setTransform(
    base.a * a + base.c * b,
    base.b * a + base.d * b,
    base.a * c + base.c * d,
    base.b * c + base.d * d,
    base.a * e + base.c * f + base.e,
    base.b * e + base.d * f + base.f,
  );
  ctx.drawImage(image, sa, 0, sb - sa, ih, -length / 2 - left, -height / 2, length + left + right, height);
}

/**
 * Split [u0, u1] into slices short enough to follow the curve: each turns by at most maxBend
 * and spans at most maxLength, so straight stretches use a few long slices and tight bends many.
 * @returns {Array<{ u0: number, u1: number, bend: number }>}
 */
export function sliceRange(segment, side, u0, u1, maxLength, maxBend = 0.016) {
  const out = [];
  const visit = (a, fa, b, fb, depth) => {
    const bend = Math.abs(normalizeAngle(fb.angle - fa.angle));
    if ((b - a <= maxLength && bend <= maxBend) || depth >= 14) {
      out.push({ u0: a, u1: b, bend });
      return;
    }
    const m = (a + b) / 2;
    const fm = frameAt(segment, m, side);
    visit(a, fa, m, fm, depth + 1);
    visit(m, fm, b, fb, depth + 1);
  };
  const f0 = frameAt(segment, u0, side);
  const f1 = frameAt(segment, u1, side);
  if (f0 && f1) visit(u0, f0, u1, f1, 0);
  return out;
}

/**
 * Draw one strip layer along one band segment.
 *
 * @param {CanvasRenderingContext2D} ctx garment-unit transform
 * @param {{ centerPath: string, centerline: Array<[number, number]>, length: number, closed: boolean }} segment
 * @param {object} layer normalised BorderLayer (mode 'strip')
 * @param {CanvasImageSource} image
 * @param {{ width: number, side: string, scale: number, periodic?: boolean }} band
 */
export function drawStripSegment(ctx, segment, layer, image, { width, side, scale, periodic = false }) {
  const length = segment.length;
  if (!(length > 0)) return;
  const [naturalTile, height] = borderMotifBox(layer, width, image.width / image.height);
  const run = stripRun(length, naturalTile, layer.spacing, periodic || segment.closed);
  const straight = isStraight(segment);
  const maxLength = Math.max(MAX_SLICE_PX / scale, length / MAX_SLICES);
  const shiftBase = layer.offset * width;
  const turn = side === 'right' ? Math.PI : 0;
  const rows = layer.arrangement === 'mirror' ? [1, -1] : [1];
  const m = ctx.getTransform();
  const base = { a: m.a, b: m.b, c: m.c, d: m.d, e: m.e, f: m.f };

  for (const row of rows) {
    const shift = shiftBase * row;
    for (let t0 = run.firstStart, index = 0; t0 < length; t0 += run.period, index += 1) {
      const a0 = Math.max(0, t0);
      const a1 = Math.min(length, t0 + run.tileLength);
      if (a1 - a0 <= 1e-6) continue;
      const slices = straight
        ? [{ u0: a0, u1: a1, bend: 0 }]
        : sliceRange(segment, side, a0, a1, maxLength, maxSliceBend(height / 2 + Math.abs(shift), scale));
      for (const { u0, u1, bend } of slices) {
        const frame = frameAt(segment, (u0 + u1) / 2, side);
        if (!frame) continue;
        // Cover the wedge a bend opens on the convex side, plus a fraction of a pixel so abutting
        // slices and tile joins never leave an anti-aliased hairline.
        const overlap = ((height / 2 + Math.abs(shift)) * bend) / 2 + 0.35 / scale;
        drawSlice(ctx, base, image, {
          frame,
          u0,
          u1,
          tileStart: t0,
          tileLength: run.tileLength,
          height,
          shift,
          flipX: layer.arrangement === 'alternate' && index % 2 === 1,
          flipY: row < 0,
          overlap,
          turn,
        });
      }
    }
  }
  ctx.setTransform(base.a, base.b, base.c, base.d, base.e, base.f);
}
