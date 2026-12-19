import { describe, expect, it } from 'vitest';
import { buildRemapGrid } from './remap.js';
import { remapTileThroughGrid, transformGrid } from './tileSample.js';

function image(width, height, fill) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) data.set(fill(x, y), (y * width + x) * 4);
  return { width, height, data };
}
const blank = (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) });
const pixel = (img, x, y) => [...img.data.slice((y * img.width + x) * 4, (y * img.width + x) * 4 + 4)];

describe('remapTileThroughGrid', () => {
  const tile = image(5, 4, (x, y) => [x * 50, y * 60, 7, 255]);

  it('repeats the tile in both directions through an identity map', () => {
    const grid = transformGrid(buildRemapGrid(23, 17, (x, y) => [x, y]), [1, 0, 0, 1, 0, 0]);
    const out = blank(23, 17);
    remapTileThroughGrid(tile, out, grid);
    for (const [x, y] of [[0, 0], [4, 3], [5, 4], [13, 9], [22, 16]]) expect(pixel(out, x, y)).toEqual(pixel(tile, x % 5, y % 4));
  });

  it('wraps negative coordinates', () => {
    const grid = transformGrid(buildRemapGrid(10, 10, (x, y) => [x - 50, y - 40]), [1, 0, 0, 1, 0, 0]);
    const out = blank(10, 10);
    remapTileThroughGrid(tile, out, grid);
    expect(pixel(out, 3, 2)).toEqual(pixel(tile, 3, 2));
  });

  it('applies an affine map to the grid nodes, sampling at pixel centres', () => {
    const grid = transformGrid(buildRemapGrid(8, 8, (x, y) => [x, y]), [2, 0, 0, 2, 10, 0]);
    // Node (0,0) is the pixel centre (0.5, 0.5) → (11, 1) in tile px → index 10.5, 0.5.
    expect(grid.sx[0]).toBeCloseTo(10.5, 6);
    expect(grid.sy[0]).toBeCloseTo(0.5, 6);
  });
});
