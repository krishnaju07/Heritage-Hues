/*
 * Borders follow the cloth too, but only along their length: the fold
 * displacement is projected onto the band's local tangent, so motifs bunch and
 * stretch over folds while the band's edges stay exactly on the hem or seam
 * (a perpendicular shift would open slivers between band and garment edge).
 */
import { buildBorderGeometry } from '@/engine/border';

const warpCache = new WeakMap();

/** Band geometry of a view border at a width (engine/border caches it). */
export function viewBorderGeometry(entry, width) {
  return buildBorderGeometry(entry, width);
}

/** Every polyline of a band: each segment's edges and centre line. */
function bandPolylines(geometry) {
  const segments = geometry.segments?.length ? geometry.segments : [geometry];
  return segments.flatMap((segment) => [segment.outerEdge, segment.innerEdge, segment.centerline]);
}

/** Axis-aligned bounds of the band (all segments, both edges and the centre line). */
export function bandBounds(geometry) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const points of bandPolylines(geometry)) {
    for (const [x, y] of points ?? []) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (!Number.isFinite(minX)) return null;
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/** Unit tangent of the nearest centre-line segment (over every band segment) for each cell centre. */
function nearestTangents(lines, cells, cell, c0, r0, cols, rows) {
  const tx = new Float32Array(cells);
  const ty = new Float32Array(cells);
  const best = new Float32Array(cells).fill(Infinity);
  for (const points of lines) nearestOnLine(points, cell, c0, r0, cols, rows, tx, ty, best);
  return { tx, ty, best };
}

function nearestOnLine(points, cell, c0, r0, cols, rows, tx, ty, best) {
  for (let k = 0; k < points.length - 1; k += 1) {
    const [ax, ay] = points[k];
    const [bx, by] = points[k + 1];
    const ex = bx - ax;
    const ey = by - ay;
    const length2 = ex * ex + ey * ey;
    if (length2 === 0) continue;
    const length = Math.sqrt(length2);
    const ux = ex / length;
    const uy = ey / length;
    for (let r = 0; r < rows; r += 1) {
      const py = (r0 + r + 0.5) * cell;
      for (let c = 0; c < cols; c += 1) {
        const px = (c0 + c + 0.5) * cell;
        let t = ((px - ax) * ex + (py - ay) * ey) / length2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const qx = ax + ex * t - px;
        const qy = ay + ey * t - py;
        const d2 = qx * qx + qy * qy;
        const i = r * cols + c;
        if (d2 < best[i]) {
          best[i] = d2;
          tx[i] = ux;
          ty[i] = uy;
        }
      }
    }
  }
}

/**
 * Tangent-projected displacement sub-grid for one border band (cached per band, width and field).
 * @returns {{ grid: { dx: Float32Array, dy: Float32Array, cols: number, rows: number, cell: number }, gridX: number, gridY: number } | null}
 */
export function borderDisplacement(entry, width, field) {
  if (!field || field.empty || !(field.maxDisplacement > 0)) return null;
  let byKey = warpCache.get(entry);
  if (!byKey) {
    byKey = new Map();
    warpCache.set(entry, byKey);
  }
  const key = `${width}|${field.key}`;
  if (byKey.has(key)) return byKey.get(key);
  const geometry = viewBorderGeometry(entry, width);
  const bounds = bandBounds(geometry);
  let result = null;
  const centerlines = (geometry.segments ?? []).map((segment) => segment.centerline).filter((line) => line?.length >= 2);
  if (bounds && centerlines.length > 0) {
    const { cell } = field;
    const c0 = Math.max(0, Math.floor(bounds.x / cell) - 2);
    const r0 = Math.max(0, Math.floor(bounds.y / cell) - 2);
    const c1 = Math.min(field.cols - 1, Math.ceil((bounds.x + bounds.width) / cell) + 2);
    const r1 = Math.min(field.rows - 1, Math.ceil((bounds.y + bounds.height) / cell) + 2);
    const cols = c1 - c0 + 1;
    const rows = r1 - r0 + 1;
    if (cols > 1 && rows > 1) {
      const { tx, ty, best } = nearestTangents(centerlines, cols * rows, cell, c0, r0, cols, rows);
      const dx = new Float32Array(cols * rows);
      const dy = new Float32Array(cols * rows);
      // Beyond the band nothing survives the band mask: leave the grid at zero so the remap skips it.
      const reach = (width + cell * 2) ** 2;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const i = r * cols + c;
          if (best[i] > reach) continue;
          const f = (r0 + r) * field.cols + (c0 + c);
          const along = field.dx[f] * tx[i] + field.dy[f] * ty[i];
          dx[i] = along * tx[i];
          dy[i] = along * ty[i];
        }
      }
      result = { grid: { dx, dy, cols, rows, cell }, gridX: c0 * cell, gridY: r0 * cell };
    }
  }
  byKey.set(key, result);
  return result;
}
