import { describe, expect, it } from 'vitest';
import { buildRemapGrid, GRID_STEP, remapThroughGrid } from './remap.js';

function image(width, height, fill) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) data.set(fill(x, y), (y * width + x) * 4);
  }
  return { width, height, data };
}
const blank = (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) });
const pixel = (img, x, y) => [...img.data.slice((y * img.width + x) * 4, (y * img.width + x) * 4 + 4)];

describe('remapThroughGrid', () => {
  const src = image(40, 30, (x, y) => [x * 6, y * 8, 100, 255]);

  it('reproduces the source through an identity map', () => {
    const grid = buildRemapGrid(40, 30, (x, y) => [x - 0.5, y - 0.5]);
    const out = blank(40, 30);
    remapThroughGrid(src, out, grid);
    for (const [x, y] of [[0, 0], [17, 9], [38, 28]]) expect(pixel(out, x, y)).toEqual(pixel(src, x, y));
  });

  it('interpolates smooth maps between grid nodes', () => {
    // A shift of 3.5 px: every interior pixel blends two source columns equally.
    const grid = buildRemapGrid(30, 20, (x, y) => [x - 0.5 + 3.5, y - 0.5]);
    const out = blank(30, 20);
    remapThroughGrid(src, out, grid);
    expect(pixel(out, 10, 5)[0]).toBe(Math.round((13 * 6 + 14 * 6) / 2));
    expect(grid.step).toBe(GRID_STEP);
  });

  it('leaves pixels that map outside the source transparent', () => {
    const grid = buildRemapGrid(10, 10, (x, y) => [x + 100, y]);
    const out = blank(10, 10);
    remapThroughGrid(src, out, grid);
    expect(out.data.every((v) => v === 0)).toBe(true);
  });

  it('samples with premultiplied alpha so transparent neighbours do not darken colour', () => {
    const half = image(2, 2, (x) => (x === 0 ? [200, 40, 40, 255] : [0, 0, 0, 0]));
    const grid = buildRemapGrid(1, 1, () => [0.5, 0]);
    const out = blank(1, 1);
    remapThroughGrid(half, out, grid);
    expect(pixel(out, 0, 0)).toEqual([200, 40, 40, 128]);
  });
});
