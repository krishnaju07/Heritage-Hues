/*
 * Non-tiling repeats (§8.4): radial, single and scatter placements in absolute
 * garment units.
 */
import { motifBox, normalizePrintLayer } from './layer.js';
import { createRandom, hash3 } from './random.js';

const DEG = 180 / Math.PI;
const SQRT3_2 = Math.sqrt(3) / 2;
/** Largest jitter displacement as a fraction of the cell: neighbours stay ≥ (1 − 0.8·jitter) cells apart. */
const JITTER_REACH = 0.4;
const MAX_PLACEMENTS = 20_000;

const place = (x, y, rotation, flipX = false, flipY = false) => ({ x, y, rotation, flipX, flipY, scale: 1 });
const mod = (n, m) => ((n % m) + m) % m;

/**
 * Radial layout: `count` motifs on each ring, first motif at 12 o'clock, alternate rings offset by
 * half a step. Ring 1 is just wide enough for its motifs to sit `spacingX` apart along the arc
 * (and clear of the centre); further rings step out by motif height + spacingY.
 * Motifs face outward (their top points away from the centre) plus `rotation`.
 */
export function radialPlacements(l, centerX, centerY, motifWidth, motifHeight) {
  const { count, rings } = l.radial;
  const step = (Math.PI * 2) / count;
  const firstRadius = Math.max((count * (motifWidth + l.spacingX)) / (Math.PI * 2), motifHeight / 2 + l.spacingY / 2);
  const out = [];
  for (let ring = 0; ring < rings; ring += 1) {
    const radius = firstRadius + ring * (motifHeight + l.spacingY);
    const phase = ring % 2 === 1 ? step / 2 : 0;
    for (let i = 0; i < count; i += 1) {
      const theta = -Math.PI / 2 + phase + i * step;
      const x = centerX + Math.cos(theta) * radius;
      const y = centerY + Math.sin(theta) * radius;
      out.push(place(x, y, theta * DEG + 90 + l.rotation));
    }
  }
  return out;
}

/** Lattice cell size of a scatter layer before any period fitting. */
export function scatterCell(l, motifWidth, motifHeight) {
  const gap = (l.spacingX + l.spacingY) / 2;
  return (Math.max(motifWidth, motifHeight) + gap) / Math.sqrt(l.scatter.density);
}

/**
 * Seeded Poisson-disc-like scatter: a hexagonal lattice (even coverage, no clumps) whose points are
 * displaced inside a disc of radius jitter × 0.4 cells, with an independent random stream per cell.
 * The lattice is anchored at the garment origin, so resizing the area never reshuffles the layout.
 *
 * @param {object} l normalised layer
 * @param {{ x: number, y: number, width: number, height: number }} rect area to cover
 * @param {number} motifWidth
 * @param {number} motifHeight
 * @param {{ width: number, height: number }} [period] periodic layout (seamless tile export): returns one
 *   period of points; the cell is stretched slightly so whole columns and an even number of rows fit
 */
export function scatterPlacements(l, rect, motifWidth, motifHeight, period) {
  const cell = scatterCell(l, motifWidth, motifHeight);
  let cellX = cell;
  let cellY = cell * SQRT3_2;
  let columns = 0;
  let rowsInPeriod = 0;
  if (period) {
    columns = Math.max(1, Math.round(period.width / cellX));
    rowsInPeriod = Math.max(2, 2 * Math.round(period.height / cellY / 2));
    cellX = period.width / columns;
    cellY = period.height / rowsInPeriod;
  }
  const reach = l.scatter.jitter * JITTER_REACH * Math.min(cellX, cellY / SQRT3_2);
  const margin = Math.hypot(motifWidth, motifHeight) / 2 + reach;
  // A periodic layout returns exactly one period of lattice points (callers wrap copies);
  // otherwise every point that can touch the rectangle.
  const j0 = period ? 0 : Math.floor((rect.y - margin) / cellY);
  const j1 = period ? rowsInPeriod - 1 : Math.ceil((rect.y + rect.height + margin) / cellY);
  const i0 = period ? 0 : Math.floor((rect.x - margin) / cellX) - 1;
  const i1 = period ? columns - 1 : Math.ceil((rect.x + rect.width + margin) / cellX);
  if ((j1 - j0 + 1) * (i1 - i0 + 1) > MAX_PLACEMENTS * 4) return [];

  const out = [];
  for (let j = j0; j <= j1; j += 1) {
    const shift = mod(j, 2) === 1 ? cellX / 2 : 0;
    for (let i = i0; i <= i1; i += 1) {
      const ci = period ? mod(i, columns) : i;
      const cj = period ? mod(j, rowsInPeriod) : j;
      const random = createRandom(hash3(l.scatter.seed, ci, cj));
      const angle = random() * Math.PI * 2;
      const distance = reach * Math.sqrt(random());
      const spin = random() * 360 - 180;
      const x = i * cellX + shift + Math.cos(angle) * distance;
      const y = j * cellY + Math.sin(angle) * distance;
      if (!period && (x < rect.x - margin || x > rect.x + rect.width + margin)) continue;
      if (!period && (y < rect.y - margin || y > rect.y + rect.height + margin)) continue;
      out.push(place(x, y, l.scatter.randomRotation ? l.rotation + spin : l.rotation));
      if (out.length >= MAX_PLACEMENTS) return out;
    }
  }
  return out;
}

/**
 * Placements for the non-tiling repeats, in absolute garment units (before the pattern angle and
 * offset, which paintPrintLayer applies).
 *
 * @param {object} layer PrintLayer; repeat radial | single | scatter
 * @param {{ x: number, y: number, width: number, height: number }} bounds region bounds
 * @param {{ aspect?: number, area?: { x: number, y: number, width: number, height: number }, period?: { width: number, height: number } }} [options]
 *   aspect = motif width / height; area = what scatter must cover (defaults to bounds)
 * @returns {import('./tile.js').Placement[]}
 */
export function placeInBounds(layer, bounds, { aspect = 1, area, period } = {}) {
  const l = normalizePrintLayer(layer);
  const [motifWidth, motifHeight] = motifBox(l.size, aspect);
  switch (l.repeat) {
    case 'single':
      return [place(bounds.x + l.single.x * bounds.width, bounds.y + l.single.y * bounds.height, l.rotation)];
    case 'radial':
      return radialPlacements(
        l,
        bounds.x + l.radial.cx * bounds.width,
        bounds.y + l.radial.cy * bounds.height,
        motifWidth,
        motifHeight,
      );
    case 'scatter':
      return scatterPlacements(l, area ?? bounds, motifWidth, motifHeight, period);
    default:
      throw new RangeError(`placeInBounds: "${l.repeat}" is a tiling repeat; use computeTile`);
  }
}
