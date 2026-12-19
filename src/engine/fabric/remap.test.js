import { describe, expect, it } from 'vitest';
import { remapPixels } from './remap.js';

function ramp(width, height, alpha = 255) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const o = (y * width + x) * 4;
      data[o] = x * 10;
      data[o + 1] = y * 10;
      data[o + 2] = 50;
      data[o + 3] = alpha;
    }
  }
  return data;
}

function uniformGrid(dx, dy, cols = 4, rows = 4, cell = 4) {
  return {
    cols,
    rows,
    cell,
    dx: new Float32Array(cols * rows).fill(dx),
    dy: new Float32Array(cols * rows).fill(dy),
  };
}

describe('remapPixels', () => {
  it('leaves pixels untouched when there is no displacement', () => {
    const src = ramp(16, 16);
    const dst = src.slice();
    expect(remapPixels(src, dst, 16, 16, uniformGrid(0, 0), { scale: 1, amount: 1 })).toBe(0);
    expect(dst).toEqual(src);
  });

  it('samples src(p + d) for a uniform shift', () => {
    const src = ramp(16, 16);
    const dst = src.slice();
    remapPixels(src, dst, 16, 16, uniformGrid(1, 2), { scale: 1, amount: 1 });
    const o = (5 * 16 + 4) * 4;
    expect(dst[o]).toBe((4 + 1) * 10);
    expect(dst[o + 1]).toBe((5 + 2) * 10);
  });

  it('scales the shift by pixel scale and amount, with bilinear sampling', () => {
    const src = ramp(16, 16);
    const dst = src.slice();
    // 1 garment unit · scale 2 · amount 0.25 = 0.5 px → halfway between two columns.
    remapPixels(src, dst, 16, 16, uniformGrid(1, 0, 4, 4, 8), { scale: 2, amount: 0.25 });
    expect(dst[(3 * 16 + 6) * 4]).toBe(65);
  });

  it('clamps samples at the canvas edge (no out-of-range reads)', () => {
    const src = ramp(8, 8);
    const dst = src.slice();
    remapPixels(src, dst, 8, 8, uniformGrid(50, 50, 2, 2, 8), { scale: 1, amount: 1 });
    expect(dst[0]).toBe(70);
    expect(dst[1]).toBe(70);
  });

  it('does nothing when amount is 0', () => {
    const src = ramp(8, 8);
    const dst = src.slice();
    expect(remapPixels(src, dst, 8, 8, uniformGrid(3, 3), { scale: 1, amount: 0 })).toBe(0);
    expect(dst).toEqual(src);
  });

  it('weights colour by alpha so transparent neighbours do not darken edges', () => {
    const src = new Uint8ClampedArray(2 * 1 * 4);
    src.set([200, 100, 50, 255, 0, 0, 0, 0]);
    const dst = src.slice();
    remapPixels(src, dst, 2, 1, uniformGrid(0.5, 0, 2, 2, 4), { scale: 1, amount: 1 });
    expect(dst[0]).toBe(200);
    expect(dst[3]).toBeCloseTo(128, -1);
  });

  it('honours the origin of region-sized canvases', () => {
    const grid = { cols: 4, rows: 4, cell: 10, dx: new Float32Array(16), dy: new Float32Array(16) };
    grid.dx.fill(1, 8, 12); // only grid row 2 (garment y 20…30) moves
    const src = ramp(10, 10);
    const near = src.slice();
    const far = src.slice();
    expect(remapPixels(src, near, 10, 10, grid, { scale: 1, amount: 1, originX: 0, originY: 20 })).toBeGreaterThan(0);
    expect(remapPixels(src, far, 10, 10, grid, { scale: 1, amount: 1, originX: 0, originY: -40 })).toBe(0);
  });
});
