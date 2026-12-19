/*
 * Scanline spans of a closed path: for each pixel row of a rectangle, the
 * leftmost and rightmost pixel the shape can cover. Displacement only needs
 * to remap pixels that survive the region clip, so this skips the (often
 * large) empty corners of a piece's bounding box.
 */
import { flattenPath } from '@/engine/geometry';

const polygonCache = new Map();
const POLYGON_CACHE_LIMIT = 256;

function polygonsOf(d) {
  let polygons = polygonCache.get(d);
  if (!polygons) {
    polygons = flattenPath(d, { tolerance: 0.75 }).filter((sub) => sub.points.length >= 3);
    if (polygonCache.size >= POLYGON_CACHE_LIMIT) polygonCache.delete(polygonCache.keys().next().value);
    polygonCache.set(d, polygons);
  }
  return polygons;
}

/**
 * @param {string} d       closed path (garment units)
 * @param {{ x: number, y: number, width: number, height: number }} rect  pixel rect of the scratch canvas
 * @param {number} scale   px per garment unit
 * @param {number} [pad]   px added on both sides (anti-aliased edge pixels)
 * @returns {{ start: Int32Array, end: Int32Array }} per row, inclusive; start > end = empty row
 */
export function rowSpans(d, rect, scale, pad = 2) {
  const start = new Int32Array(rect.height).fill(rect.width);
  const end = new Int32Array(rect.height).fill(-1);
  for (const { points } of polygonsOf(d)) {
    const n = points.length;
    for (let i = 0; i < n; i += 1) {
      const [ax, ay] = points[i];
      const [bx, by] = points[(i + 1) % n];
      // Pixel rows this edge spans (rows are sampled at pixel centres, padded by one row).
      const y0 = Math.max(0, Math.floor(Math.min(ay, by) * scale - rect.y) - 1);
      const y1 = Math.min(rect.height - 1, Math.ceil(Math.max(ay, by) * scale - rect.y) + 1);
      for (let row = y0; row <= y1; row += 1) {
        const gy = (rect.y + row + 0.5) / scale;
        const t = by === ay ? 0.5 : Math.min(1, Math.max(0, (gy - ay) / (by - ay)));
        const px = (ax + (bx - ax) * t) * scale - rect.x;
        const lo = Math.floor(px - pad);
        const hi = Math.ceil(px + pad);
        if (lo < start[row]) start[row] = lo;
        if (hi > end[row]) end[row] = hi;
      }
    }
  }
  for (let row = 0; row < rect.height; row += 1) {
    if (start[row] < 0) start[row] = 0;
    if (end[row] > rect.width - 1) end[row] = rect.width - 1;
  }
  return { start, end };
}
