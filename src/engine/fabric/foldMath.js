/*
 * Fold field maths (pure, no canvas).
 *
 * Each garment fold is an open centre curve with a kind (valley | ridge), a
 * strength and a falloff `width`. Around the curve the cloth is modelled as a
 * smooth bump: h(d) = sign · strength · K(d / width) · T(s), where
 *   K(t) = (1 − t²)³  (compact, C²-smooth falloff, 0 beyond the width)
 *   T(s) = taper at both ends of the curve (folds fade out, never stop dead).
 *
 * Four fields are accumulated on a coarse grid (garment units):
 *   height    — garment units, drives the surface normal (light / shade);
 *   relief    — unitless −1…1, valleys negative (occlusion) and ridges positive;
 *   potential — its gradient is the foreshortening displacement (print compressed
 *               on the flanks), proportional to the fold width;
 *   sag       — displacement along the fold's downhill direction: patterns dip
 *               into hanging valleys and lift over ridges, as drapery does.
 */
import { clamp } from '@/utils/math.js';

export const FOLD_DEPTH = 0.35; // fold depth as a fraction of its falloff width
export const DISPLACE_GAIN = 0.12; // keeps |∂²P| ≤ 0.72 · strength: the remap never folds over
export const SAG_GAIN = 0.3; // pattern dip at a fold's centre, as a fraction of its width
export const MAX_DISPLACEMENT = 14; // garment units
export const KEY_LIGHT = Object.freeze(normalize3([-0.45, -0.62, 0.64])); // from the top left, toward the viewer

function normalize3([x, y, z]) {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

/** Fold cross-section: 1 on the curve, 0 at (and beyond) one width away. */
export function foldKernel(t) {
  if (t >= 1) return 0;
  const u = 1 - t * t;
  return u * u * u;
}

const smoothstep = (edge0, edge1, x) => {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Fade along the curve: 0 at both ends, 1 once `ease` units in. */
export function foldTaper(s, length, width) {
  const ease = Math.min(length * 0.4, width * 1.2);
  return smoothstep(0, ease, s) * smoothstep(0, ease, length - s);
}

/**
 * Grid covering an area of `width × height` garment units with square cells.
 * Sample (c, r) sits at the cell centre ((c + 0.5) · cell, (r + 0.5) · cell).
 */
export function createGrid(width, height, cell) {
  const size = clamp(Number(cell) || 3, 0.5, 64);
  return { cols: Math.max(2, Math.ceil(width / size)), rows: Math.max(2, Math.ceil(height / size)), cell: size };
}

function polylineLength(points) {
  let length = 0;
  for (let i = 1; i < points.length; i += 1) length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return length;
}

function validFold(fold) {
  return (
    fold &&
    Array.isArray(fold.points) &&
    fold.points.length >= 2 &&
    Number.isFinite(fold.width) &&
    fold.width > 0 &&
    Number.isFinite(fold.strength) &&
    fold.strength > 0
  );
}

/**
 * Closest-point search of one polyline over the cells of its bounding box.
 * Writes squared distance and arc-length position per cell into the scratch arrays.
 */
function closestOnPolyline(points, grid, box, width, bestD2, bestS, bestT) {
  const { cell } = grid;
  const boxCols = box.c1 - box.c0 + 1;
  bestD2.fill(Infinity, 0, boxCols * (box.r1 - box.r0 + 1));
  let start = 0;
  for (let k = 0; k < points.length - 1; k += 1) {
    const [ax, ay] = points[k];
    const [bx, by] = points[k + 1];
    const ex = bx - ax;
    const ey = by - ay;
    const length2 = ex * ex + ey * ey;
    const length = Math.sqrt(length2);
    // Downhill share of the segment direction (gravity is +y): 1 for hanging folds, 0 for horizontal creases.
    const downhill = length > 0 ? Math.abs(ey) / length : 0;
    const c0 = Math.max(box.c0, Math.floor((Math.min(ax, bx) - width) / cell));
    const c1 = Math.min(box.c1, Math.ceil((Math.max(ax, bx) + width) / cell));
    const r0 = Math.max(box.r0, Math.floor((Math.min(ay, by) - width) / cell));
    const r1 = Math.min(box.r1, Math.ceil((Math.max(ay, by) + width) / cell));
    for (let r = r0; r <= r1; r += 1) {
      const py = (r + 0.5) * cell;
      const rowBase = (r - box.r0) * boxCols - box.c0;
      for (let c = c0; c <= c1; c += 1) {
        const px = (c + 0.5) * cell;
        let t = length2 > 0 ? ((px - ax) * ex + (py - ay) * ey) / length2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const qx = ax + ex * t - px;
        const qy = ay + ey * t - py;
        const d2 = qx * qx + qy * qy;
        const index = rowBase + c;
        if (d2 < bestD2[index]) {
          bestD2[index] = d2;
          bestS[index] = start + t * length;
          bestT[index] = downhill;
        }
      }
    }
    start += length;
  }
  return start;
}

/**
 * Rasterise fold polylines onto the grid.
 * @param {Array<{ points: Array<[number, number]>, kind: 'valley'|'ridge', strength: number, width: number }>} folds
 * @param {{ cols: number, rows: number, cell: number }} grid
 * @returns {{ height: Float32Array, relief: Float32Array, potential: Float32Array, sag: Float32Array }}
 *   sag = vertical displacement (garment units; negative samples from above, so the pattern dips)
 */
export function rasterizeFolds(folds, grid) {
  const { cols, rows, cell } = grid;
  const height = new Float32Array(cols * rows);
  const relief = new Float32Array(cols * rows);
  const potential = new Float32Array(cols * rows);
  const sag = new Float32Array(cols * rows);
  let scratchD2 = new Float32Array(0);
  let scratchS = new Float32Array(0);
  let scratchT = new Float32Array(0);

  for (const fold of folds ?? []) {
    if (!validFold(fold)) continue;
    // A short fold is a crease, not a dimple: its falloff never exceeds ~half its length.
    const width = clamp(Math.min(fold.width, polylineLength(fold.points) * 0.45), 1, 600);
    const strength = clamp(fold.strength, 0, 1.5);
    const sign = fold.kind === 'ridge' ? 1 : -1;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [x, y] of fold.points) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
    if (!Number.isFinite(minX)) continue;
    const box = {
      c0: clamp(Math.floor((minX - width) / cell), 0, cols - 1),
      c1: clamp(Math.ceil((maxX + width) / cell), 0, cols - 1),
      r0: clamp(Math.floor((minY - width) / cell), 0, rows - 1),
      r1: clamp(Math.ceil((maxY + width) / cell), 0, rows - 1),
    };
    const boxCols = box.c1 - box.c0 + 1;
    const boxSize = boxCols * (box.r1 - box.r0 + 1);
    if (scratchD2.length < boxSize) {
      scratchD2 = new Float32Array(boxSize);
      scratchS = new Float32Array(boxSize);
      scratchT = new Float32Array(boxSize);
    }
    const length = closestOnPolyline(fold.points, grid, box, width, scratchD2, scratchS, scratchT);
    const heightScale = sign * strength * width * FOLD_DEPTH;
    const potentialScale = sign * strength * width * width * DISPLACE_GAIN;
    const sagScale = sign * strength * width * SAG_GAIN;
    for (let r = box.r0; r <= box.r1; r += 1) {
      for (let c = box.c0; c <= box.c1; c += 1) {
        const local = (r - box.r0) * boxCols + (c - box.c0);
        const d2 = scratchD2[local];
        if (!(d2 < width * width)) continue;
        const weight = foldKernel(Math.sqrt(d2) / width) * foldTaper(scratchS[local], length, width);
        if (weight <= 0) continue;
        const index = r * cols + c;
        height[index] += heightScale * weight;
        relief[index] += sign * strength * weight;
        potential[index] += potentialScale * weight;
        sag[index] += sagScale * weight * scratchT[local];
      }
    }
  }
  return { height, relief, potential, sag };
}

/** Central-difference gradient of a grid field, in field units per garment unit. */
export function gradient(field, grid) {
  const { cols, rows, cell } = grid;
  const gx = new Float32Array(cols * rows);
  const gy = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r += 1) {
    const up = Math.max(0, r - 1);
    const down = Math.min(rows - 1, r + 1);
    const spanY = (down - up) * cell || 1;
    for (let c = 0; c < cols; c += 1) {
      const left = Math.max(0, c - 1);
      const right = Math.min(cols - 1, c + 1);
      const index = r * cols + c;
      gx[index] = (field[r * cols + right] - field[r * cols + left]) / ((right - left) * cell || 1);
      gy[index] = (field[down * cols + c] - field[up * cols + c]) / spanY;
    }
  }
  return { gx, gy };
}

/**
 * Print displacement (garment units): the potential gradient (foreshortening) plus the
 * vertical sag, clamped in magnitude.
 * @param {Float32Array} potential
 * @param {{ cols: number, rows: number, cell: number }} grid
 * @param {{ sag?: Float32Array, maxDisplacement?: number }} [options]
 * @returns {{ dx: Float32Array, dy: Float32Array, max: number }}
 */
export function computeDisplacement(potential, grid, { sag = null, maxDisplacement = MAX_DISPLACEMENT } = {}) {
  const { gx: dx, gy: dy } = gradient(potential, grid);
  if (sag) for (let i = 0; i < dy.length; i += 1) dy[i] += sag[i];
  let max = 0;
  for (let i = 0; i < dx.length; i += 1) {
    const magnitude = Math.hypot(dx[i], dy[i]);
    if (magnitude > maxDisplacement) {
      const k = maxDisplacement / magnitude;
      dx[i] *= k;
      dy[i] *= k;
      max = maxDisplacement;
    } else if (magnitude > max) {
      max = magnitude;
    }
  }
  return { dx, dy, max };
}

/**
 * Lighting of the folded surface under the key light.
 * `delta` is the Lambert change versus a flat panel (+ faces the light, − turns away).
 * @returns {{ shade: Float32Array, light: Float32Array, delta: Float32Array }} shade/light are 0…1 alphas
 */
export function computeFoldLighting(height, relief, grid, light = KEY_LIGHT) {
  const { gx, gy } = gradient(height, grid);
  const [lx, ly, lz] = light;
  const count = height.length;
  const shade = new Float32Array(count);
  const lit = new Float32Array(count);
  const delta = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const nx = -gx[i];
    const ny = -gy[i];
    const lambert = (nx * lx + ny * ly + lz) / Math.sqrt(nx * nx + ny * ny + 1);
    const d = lambert - lz;
    delta[i] = d;
    const valley = relief[i] < 0 ? Math.min(1, -relief[i]) : 0;
    const ridge = relief[i] > 0 ? Math.min(1, relief[i]) : 0;
    shade[i] = Math.min(0.55, 0.44 * Math.max(0, -d / 0.3) + 0.24 * valley * valley + 0.08 * valley);
    lit[i] = Math.min(0.4, 0.3 * Math.max(0, d / 0.3) + 0.1 * ridge * ridge);
  }
  return { shade, light: lit, delta };
}

/** Bilinear read of a grid field at garment coordinates (clamped to the grid). */
export function sampleGrid(field, grid, x, y) {
  const { cols, rows, cell } = grid;
  const fx = clamp(x / cell - 0.5, 0, cols - 1);
  const fy = clamp(y / cell - 0.5, 0, rows - 1);
  const c0 = Math.floor(fx);
  const r0 = Math.floor(fy);
  const c1 = Math.min(cols - 1, c0 + 1);
  const r1 = Math.min(rows - 1, r0 + 1);
  const tx = fx - c0;
  const ty = fy - r0;
  const top = field[r0 * cols + c0] * (1 - tx) + field[r0 * cols + c1] * tx;
  const bottom = field[r1 * cols + c0] * (1 - tx) + field[r1 * cols + c1] * tx;
  return top * (1 - ty) + bottom * ty;
}
