import { describe, expect, it } from 'vitest';
import {
  computeDisplacement,
  computeFoldLighting,
  createGrid,
  FOLD_DEPTH,
  foldKernel,
  foldTaper,
  gradient,
  MAX_DISPLACEMENT,
  rasterizeFolds,
  sampleGrid,
} from './foldMath.js';

const vertical = (x, kind = 'valley', strength = 1, width = 30) => ({
  points: [
    [x, 0],
    [x, 400],
  ],
  kind,
  strength,
  width,
});

const at = (field, grid, x, y) => field[Math.floor(y / grid.cell) * grid.cols + Math.floor(x / grid.cell)];

describe('foldKernel', () => {
  it('is 1 on the curve, 0 at and beyond the falloff width, and decreasing between', () => {
    expect(foldKernel(0)).toBe(1);
    expect(foldKernel(1)).toBe(0);
    expect(foldKernel(1.5)).toBe(0);
    expect(foldKernel(0.5)).toBeCloseTo(0.75 ** 3, 10);
    let previous = 1;
    for (let t = 0.05; t < 1; t += 0.05) {
      const value = foldKernel(t);
      expect(value).toBeLessThan(previous);
      previous = value;
    }
  });
});

describe('foldTaper', () => {
  it('fades to 0 at both ends and reaches 1 in the middle of a long fold', () => {
    expect(foldTaper(0, 400, 30)).toBe(0);
    expect(foldTaper(400, 400, 30)).toBe(0);
    expect(foldTaper(200, 400, 30)).toBe(1);
    expect(foldTaper(10, 400, 30)).toBeGreaterThan(0);
    expect(foldTaper(10, 400, 30)).toBeLessThan(1);
  });
});

describe('rasterizeFolds', () => {
  const grid = createGrid(200, 400, 2);

  it('makes valleys negative and ridges positive, scaled by strength and width', () => {
    const valley = rasterizeFolds([vertical(101)], grid);
    const ridge = rasterizeFolds([vertical(101, 'ridge', 0.5)], grid);
    expect(at(valley.height, grid, 101, 200)).toBeCloseTo(-1 * 30 * FOLD_DEPTH, 0);
    expect(at(ridge.height, grid, 101, 200)).toBeCloseTo(0.5 * 30 * FOLD_DEPTH, 0);
    expect(at(valley.relief, grid, 101, 200)).toBeCloseTo(-1, 1);
    expect(at(ridge.relief, grid, 101, 200)).toBeCloseTo(0.5, 1);
  });

  it('is zero beyond the falloff width and symmetric across the curve', () => {
    const { height } = rasterizeFolds([vertical(101)], grid);
    expect(at(height, grid, 101 + 40, 200)).toBe(0);
    expect(at(height, grid, 101 - 40, 200)).toBe(0);
    expect(at(height, grid, 101 - 10, 200)).toBeCloseTo(at(height, grid, 101 + 10, 200), 4);
  });

  it('fades out at the curve ends', () => {
    const { height } = rasterizeFolds([vertical(101)], grid);
    expect(Math.abs(at(height, grid, 101, 1))).toBeLessThan(Math.abs(at(height, grid, 101, 200)) * 0.05);
  });

  it('narrows short folds into creases instead of round dimples', () => {
    const short = { points: [[100, 200], [100, 230]], kind: 'valley', strength: 1, width: 40 };
    const { height } = rasterizeFolds([short], grid);
    expect(at(height, grid, 100 + 16, 215)).toBe(0);
    expect(at(height, grid, 100, 215)).toBeLessThan(0);
  });

  it('ignores malformed folds instead of throwing', () => {
    const bad = [null, { points: [[1, 1]], width: 10, strength: 1 }, { points: [[0, 0], [10, 10]], width: NaN, strength: 1 }];
    const { height } = rasterizeFolds(bad, grid);
    expect(height.every((v) => v === 0)).toBe(true);
  });
});

describe('computeDisplacement', () => {
  const grid = createGrid(200, 400, 2);

  it('is antisymmetric across a fold, zero on the curve and far away', () => {
    const { potential } = rasterizeFolds([vertical(101)], grid);
    const { dx } = computeDisplacement(potential, grid);
    const left = at(dx, grid, 101 - 12, 200);
    const right = at(dx, grid, 101 + 12, 200);
    expect(left).toBeCloseTo(-right, 4);
    expect(Math.abs(left)).toBeGreaterThan(0.5);
    expect(Math.abs(at(dx, grid, 101, 200))).toBeLessThan(0.2);
    expect(at(dx, grid, 10, 200)).toBe(0);
  });

  it('never exceeds the displacement bound, even for stacked folds', () => {
    const folds = Array.from({ length: 12 }, () => vertical(101, 'ridge', 1.5, 200));
    const { potential } = rasterizeFolds(folds, createGrid(400, 400, 4));
    const { dx, dy, max } = computeDisplacement(potential, createGrid(400, 400, 4), { sag: new Float32Array(100 * 100).fill(9) });
    let largest = 0;
    for (let i = 0; i < dx.length; i += 1) largest = Math.max(largest, Math.hypot(dx[i], dy[i]));
    expect(largest).toBeLessThanOrEqual(MAX_DISPLACEMENT + 1e-4);
    expect(max).toBeCloseTo(MAX_DISPLACEMENT, 4);
  });

  it('keeps the remap monotonic (prints never fold over) for a full-strength fold', () => {
    const { potential } = rasterizeFolds([vertical(101, 'ridge', 1, 40)], grid);
    const { dx } = computeDisplacement(potential, grid);
    const row = Math.floor(200 / grid.cell) * grid.cols;
    let previous = -Infinity;
    for (let c = 0; c < grid.cols; c += 1) {
      const mapped = (c + 0.5) * grid.cell + dx[row + c];
      expect(mapped).toBeGreaterThan(previous);
      previous = mapped;
    }
  });
});

describe('fold sag', () => {
  const grid = createGrid(200, 400, 2);

  it('dips patterns into hanging valleys and lifts them over ridges', () => {
    const valley = rasterizeFolds([vertical(101, 'valley', 1, 30)], grid);
    const ridge = rasterizeFolds([vertical(101, 'ridge', 1, 30)], grid);
    expect(at(valley.sag, grid, 101, 200)).toBeLessThan(-5);
    expect(at(ridge.sag, grid, 101, 200)).toBeGreaterThan(5);
    expect(at(valley.sag, grid, 20, 200)).toBe(0);
  });

  it('does not sag along horizontal creases', () => {
    const crease = { points: [[0, 200], [200, 200]], kind: 'valley', strength: 1, width: 30 };
    expect(Math.abs(at(rasterizeFolds([crease], grid).sag, grid, 100, 201))).toBeLessThan(1e-6);
  });

  it('is added to the vertical displacement', () => {
    const { potential, sag } = rasterizeFolds([vertical(101, 'valley', 1, 30)], grid);
    const without = computeDisplacement(potential, grid);
    const withSag = computeDisplacement(potential, grid, { sag });
    expect(at(withSag.dy, grid, 101, 200)).toBeCloseTo(at(without.dy, grid, 101, 200) + at(sag, grid, 101, 200), 4);
  });
});

describe('computeFoldLighting', () => {
  const grid = createGrid(200, 400, 2);

  it('lights the flank facing the top-left key light and shades the far flank', () => {
    const { height, relief } = rasterizeFolds([vertical(101, 'ridge', 1, 40)], grid);
    const { shade, light } = computeFoldLighting(height, relief, grid);
    expect(at(light, grid, 101 - 15, 200)).toBeGreaterThan(0.05);
    expect(at(shade, grid, 101 + 15, 200)).toBeGreaterThan(0.05);
    expect(at(shade, grid, 101 - 15, 200)).toBe(0);
  });

  it('darkens the bottom of a valley and leaves flat cloth untouched', () => {
    const { height, relief } = rasterizeFolds([vertical(101, 'valley', 1, 40)], grid);
    const { shade, light } = computeFoldLighting(height, relief, grid);
    expect(at(shade, grid, 101, 200)).toBeGreaterThan(0.15);
    expect(at(shade, grid, 20, 200)).toBe(0);
    expect(at(light, grid, 20, 200)).toBe(0);
    expect(Math.max(...shade)).toBeLessThan(0.55 + 1e-6); // Float32 storage of the 0.55 cap
  });
});

describe('gradient & sampleGrid', () => {
  it('differentiates a linear ramp exactly and samples cell centres exactly', () => {
    const grid = createGrid(20, 20, 2);
    const ramp = new Float32Array(grid.cols * grid.rows).map((_, i) => (i % grid.cols) * grid.cell * 3);
    const { gx, gy } = gradient(ramp, grid);
    expect(gx[55]).toBeCloseTo(3, 5);
    expect(gy[55]).toBeCloseTo(0, 5);
    expect(sampleGrid(ramp, grid, 5, 5)).toBeCloseTo(ramp[2 * grid.cols + 2], 5);
    expect(sampleGrid(ramp, grid, 6, 5)).toBeCloseTo((ramp[2 * grid.cols + 2] + ramp[2 * grid.cols + 3]) / 2, 5);
  });
});
