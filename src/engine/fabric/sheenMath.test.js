import { describe, expect, it } from 'vitest';
import { createGrid, rasterizeFolds } from './foldMath.js';
import { createLru } from './lru.js';
import { computeSheen } from './sheenMath.js';

const grid = createGrid(200, 300, 2);
const ridge = {
  points: [
    [100, 0],
    [100, 300],
  ],
  kind: 'ridge',
  strength: 1,
  width: 40,
};
const { height } = rasterizeFolds([ridge], grid);
const at = (field, x, y) => field[Math.floor(y / grid.cell) * grid.cols + Math.floor(x / grid.cell)];
const artboard = { width: 200, height: 300 };

describe('computeSheen', () => {
  it('is empty without sheen strength', () => {
    expect(computeSheen(height, grid, { strength: 0, angle: 0, width: 0.5 }).every((v) => v === 0)).toBe(true);
  });

  it('flashes on the flank facing the key light', () => {
    const sheen = computeSheen(height, grid, { strength: 1, angle: 0, width: 0.4 }, { artboard });
    expect(at(sheen, 85, 150)).toBeGreaterThan(at(sheen, 115, 150) + 0.05);
  });

  it('is anisotropic: threads along the fold slope shine more than threads across it', () => {
    const along = computeSheen(height, grid, { strength: 1, angle: 0, width: 0.4 }, { artboard });
    const across = computeSheen(height, grid, { strength: 1, angle: 90, width: 0.4 }, { artboard });
    expect(at(along, 85, 150)).toBeGreaterThan(at(across, 85, 150));
  });

  it('gives velvet pile a rim light on both flanks', () => {
    const velvet = computeSheen(height, grid, { strength: 1, angle: 0, width: 0.5 }, { weave: 'pile', artboard });
    expect(at(velvet, 115, 150)).toBeGreaterThan(0.1);
    expect(at(velvet, 85, 150)).toBeGreaterThan(0.1);
  });
});

describe('createLru', () => {
  it('evicts the least recently used entry by count and by cost', () => {
    const byCount = createLru({ max: 2 });
    byCount.set('a', 1);
    byCount.set('b', 2);
    byCount.get('a');
    byCount.set('c', 3);
    expect(byCount.has('a')).toBe(true);
    expect(byCount.has('b')).toBe(false);

    const byCost = createLru({ max: 10, maxCost: 100, costOf: (v) => v });
    byCost.set('x', 60);
    byCost.set('y', 60);
    expect(byCost.has('x')).toBe(false);
    expect(byCost.cost).toBe(60);
  });
});
