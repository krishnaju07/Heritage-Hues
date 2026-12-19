import { describe, expect, it } from 'vitest';
import { LIMITS } from '@/constants';
import { computeTile } from './tile.js';
import { placeInBounds, scatterCell } from './place.js';
import { normalizePrintLayer } from './layer.js';
import { squareRepeatCounts } from './exportTile.js';

const layer = (over = {}) => ({ repeat: 'grid', size: 80, spacingX: 20, spacingY: 40, rotation: 15, ...over });
const xy = (placements) => placements.map((p) => [p.x, p.y]);

describe('computeTile', () => {
  it('grid: one motif centred in a (s + gx) × (s + gy) cell', () => {
    const tile = computeTile(layer());
    expect(tile).toMatchObject({ width: 100, height: 120, motifWidth: 80, motifHeight: 80 });
    expect(tile.placements).toEqual([{ x: 50, y: 60, rotation: 15, flipX: false, flipY: false, scale: 1 }]);
  });

  it('half-drop: 2w × h, second column dropped by h/2', () => {
    const tile = computeTile(layer({ repeat: 'half-drop' }));
    expect([tile.width, tile.height]).toEqual([200, 120]);
    expect(xy(tile.placements)).toEqual([
      [50, 60],
      [150, 0],
    ]);
  });

  it('brick: w × 2h, second row shifted by w/2', () => {
    const tile = computeTile(layer({ repeat: 'brick' }));
    expect([tile.width, tile.height]).toEqual([100, 240]);
    expect(xy(tile.placements)).toEqual([
      [50, 60],
      [0, 180],
    ]);
  });

  it('diamond: motifs at the corners and the centre of a w × h cell', () => {
    const tile = computeTile(layer({ repeat: 'diamond' }));
    expect([tile.width, tile.height]).toEqual([100, 120]);
    expect(xy(tile.placements)).toEqual([
      [0, 0],
      [50, 60],
    ]);
  });

  it('mirror: 2w × 2h, flipped X in odd columns and Y in odd rows with mirrored rotation', () => {
    const tile = computeTile(layer({ repeat: 'mirror' }));
    expect([tile.width, tile.height]).toEqual([200, 240]);
    expect(tile.placements.map((p) => [p.x, p.y, p.rotation, p.flipX, p.flipY])).toEqual([
      [50, 60, 15, false, false],
      [150, 60, -15, true, false],
      [50, 180, -15, false, true],
      [150, 180, 15, true, true],
    ]);
  });

  it('sizes the cell from the motif aspect (long side = size)', () => {
    expect(computeTile(layer({ spacingX: 0, spacingY: 0 }), { aspect: 2 })).toMatchObject({ width: 80, height: 40 });
    expect(computeTile(layer({ spacingX: 0, spacingY: 0 }), { aspect: 0.5 })).toMatchObject({ width: 40, height: 80 });
  });

  it('clamps sizes to the limits and rejects non-tiling repeats', () => {
    // Both clamps come from the shared LIMITS (the spacing range has grown since this was written).
    expect(computeTile(layer({ size: -5, spacingX: 99999 })).width).toBe(LIMITS.printSize.min + LIMITS.printSpacing.max);
    expect(() => computeTile(layer({ repeat: 'scatter' }))).toThrow(RangeError);
  });
});

const BOUNDS = { x: 100, y: 200, width: 600, height: 800 };

describe('placeInBounds: single and radial', () => {
  it('single: one motif at (x, y) of the bounds', () => {
    expect(placeInBounds(layer({ repeat: 'single', single: { x: 0.25, y: 0.75 } }), BOUNDS)).toEqual([
      { x: 250, y: 800, rotation: 15, flipX: false, flipY: false, scale: 1 },
    ]);
  });

  it('radial: count motifs on each ring, facing outward, first at 12 o’clock', () => {
    const l = layer({ repeat: 'radial', rotation: 0, radial: { count: 8, rings: 2, cx: 0.5, cy: 0.5 } });
    const out = placeInBounds(l, BOUNDS);
    expect(out).toHaveLength(16);
    const [cx, cy] = [400, 600];
    const top = out[0];
    expect(top.x).toBeCloseTo(cx);
    expect(top.y).toBeLessThan(cy);
    expect(top.rotation).toBeCloseTo(0);
    // Every motif's "up" vector (sin r, −cos r) points away from the centre.
    for (const p of out) {
      const r = (p.rotation * Math.PI) / 180;
      const radial = [p.x - cx, p.y - cy];
      const len = Math.hypot(...radial);
      expect((Math.sin(r) * radial[0] - Math.cos(r) * radial[1]) / len).toBeCloseTo(1, 6);
    }
    const r1 = Math.hypot(out[0].x - cx, out[0].y - cy);
    const r2 = Math.hypot(out[8].x - cx, out[8].y - cy);
    expect(r2 - r1).toBeCloseTo(80 + 40, 6);
    // Ring 1 is wide enough for 8 motifs 20 apart along the arc.
    expect(r1).toBeCloseTo((8 * 100) / (2 * Math.PI), 6);
    // Alternate rings are offset by half a step.
    expect(Math.atan2(out[8].y - cy, out[8].x - cx)).toBeCloseTo(-Math.PI / 2 + Math.PI / 8, 6);
  });

  it('throws for tiling repeats', () => {
    expect(() => placeInBounds(layer(), BOUNDS)).toThrow(RangeError);
  });
});

describe('placeInBounds: scatter', () => {
  const scatter = (over = {}) =>
    layer({ repeat: 'scatter', rotation: 0, scatter: { seed: 7, density: 0.5, jitter: 0.6, randomRotation: false, ...over } });

  it('is deterministic for a seed and changes with the seed', () => {
    expect(placeInBounds(scatter(), BOUNDS)).toEqual(placeInBounds(scatter(), BOUNDS));
    expect(xy(placeInBounds(scatter({ seed: 8 }), BOUNDS))).not.toEqual(xy(placeInBounds(scatter(), BOUNDS)));
  });

  it('does not reshuffle when the area changes (lattice anchored at the origin)', () => {
    const small = placeInBounds(scatter(), { x: 100, y: 200, width: 300, height: 300 });
    const large = placeInBounds(scatter(), BOUNDS);
    const key = (p) => `${p.x.toFixed(6)},${p.y.toFixed(6)}`;
    const largeKeys = new Set(large.map(key));
    expect(small.every((p) => largeKeys.has(key(p)))).toBe(true);
  });

  it('keeps Poisson-disc-like spacing: neighbours stay at least (1 − 0.8 · jitter) cells apart', () => {
    const l = scatter({ jitter: 1 });
    const cell = scatterCell(normalizePrintLayer(l), 80, 80);
    const pts = placeInBounds(l, BOUNDS);
    let nearest = Infinity;
    for (let i = 0; i < pts.length; i += 1) {
      for (let j = i + 1; j < pts.length; j += 1) nearest = Math.min(nearest, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y));
    }
    expect(nearest).toBeGreaterThanOrEqual(cell * 0.2 - 1e-9);
  });

  it('places a regular hex lattice with no jitter and more motifs at higher density', () => {
    const regular = placeInBounds(scatter({ jitter: 0 }), BOUNDS);
    const cell = scatterCell(normalizePrintLayer(scatter()), 80, 80);
    const rowHeight = cell * (Math.sqrt(3) / 2);
    for (const p of regular) {
      const row = p.y / rowHeight;
      expect(Math.abs(row - Math.round(row))).toBeLessThan(1e-9);
      const column = (p.x - (Math.abs(Math.round(row)) % 2) * (cell / 2)) / cell;
      expect(Math.abs(column - Math.round(column))).toBeLessThan(1e-9);
    }
    expect(placeInBounds(scatter({ density: 1 }), BOUNDS).length).toBeGreaterThan(regular.length);
  });

  it('covers the area including a margin for motifs that overlap the edge', () => {
    const pts = placeInBounds(scatter(), BOUNDS);
    expect(Math.min(...pts.map((p) => p.x))).toBeLessThan(BOUNDS.x);
    expect(Math.max(...pts.map((p) => p.y))).toBeGreaterThan(BOUNDS.y + BOUNDS.height);
  });

  it('adds seeded random rotation when asked', () => {
    const spun = placeInBounds(scatter({ randomRotation: true }), BOUNDS);
    expect(new Set(spun.map((p) => Math.round(p.rotation))).size).toBeGreaterThan(spun.length / 2);
    expect(spun.every((p) => p.rotation >= -180 && p.rotation <= 180)).toBe(true);
  });

  it('returns exactly one period of points for periodic layouts', () => {
    const l = scatter();
    const cell = scatterCell(normalizePrintLayer(l), 80, 80);
    const period = { width: cell * 7, height: cell * (Math.sqrt(3) / 2) * 8 };
    expect(placeInBounds(l, { x: 0, y: 0, ...period }, { period })).toHaveLength(56);
  });
});

describe('squareRepeatCounts', () => {
  it('repeats long tiles to be nearly square', () => {
    expect(squareRepeatCounts(200, 100)).toEqual([1, 2]);
    expect(squareRepeatCounts(100, 240)).toEqual([2, 1]);
    expect(squareRepeatCounts(100, 100)).toEqual([1, 1]);
    expect(squareRepeatCounts(300, 100)).toEqual([1, 3]);
  });
});
