/*
 * Remapping straight from a repeat tile. For tiling repeats the flat print is
 * the tile under the pattern transform, so a warp can sample the (small, cached)
 * tile with wrap-around instead of rasterising and reading back a large flat
 * print first. Bilinear, premultiplied alpha, periodic in both directions.
 */

const tilePixels = new WeakMap();

/** Pixels of a tile canvas, read back once per tile (tiles are cached and never redrawn). */
export function readTilePixels(canvas) {
  let pixels = tilePixels.get(canvas);
  if (!pixels) {
    pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    tilePixels.set(canvas, pixels);
  }
  return pixels;
}

/**
 * Fill `out` from a periodic tile through a grid map whose nodes are tile-pixel coordinates.
 * @param {ImageData} tile
 * @param {ImageData} out
 * @param {{ step: number, columns: number, sx: Float32Array, sy: Float32Array }} grid
 */
export function remapTileThroughGrid(tile, out, grid) {
  const td = tile.data;
  const tw = tile.width;
  const th = tile.height;
  const od = new Uint8Array(out.data.buffer, out.data.byteOffset, out.data.length);
  const ow = out.width;
  const oh = out.height;
  const { step, columns, sx, sy } = grid;
  const inv = 1 / step;
  const rowX = new Float64Array(columns);
  const rowY = new Float64Array(columns);
  const stride = tw * 4;
  for (let y = 0; y < oh; y += 1) {
    const j = (y * inv) | 0;
    const ty = (y - j * step) * inv;
    const top = j * columns;
    const bottom = top + columns;
    for (let i = 0; i < columns; i += 1) {
      rowX[i] = sx[top + i] + (sx[bottom + i] - sx[top + i]) * ty;
      rowY[i] = sy[top + i] + (sy[bottom + i] - sy[top + i]) * ty;
    }
    let o = y * ow * 4;
    for (let i = 0; i < columns - 1; i += 1) {
      const xStart = i * step;
      if (xStart >= ow) break;
      const xEnd = Math.min(ow, xStart + step);
      const dfx = (rowX[i + 1] - rowX[i]) * inv;
      const dfy = (rowY[i + 1] - rowY[i]) * inv;
      // Wrap into the tile once per cell, then incrementally: coordinates move < 1 tile per pixel.
      let fx = rowX[i] - Math.floor(rowX[i] / tw) * tw;
      let fy = rowY[i] - Math.floor(rowY[i] / th) * th;
      for (let x = xStart; x < xEnd; x += 1, o += 4, fx += dfx, fy += dfy) {
        while (fx >= tw) fx -= tw;
        while (fx < 0) fx += tw;
        while (fy >= th) fy -= th;
        while (fy < 0) fy += th;
        const x0 = fx | 0;
        const y0 = fy | 0;
        const x1 = x0 + 1 >= tw ? 0 : x0 + 1;
        const r0 = y0 * stride;
        const r1 = (y0 + 1 >= th ? 0 : y0 + 1) * stride;
        const i00 = r0 + x0 * 4;
        const i10 = r0 + x1 * 4;
        const i01 = r1 + x0 * 4;
        const i11 = r1 + x1 * 4;
        const a00 = td[i00 + 3];
        const a10 = td[i10 + 3];
        const a01 = td[i01 + 3];
        const a11 = td[i11 + 3];
        if ((a00 | a10 | a01 | a11) === 0) continue;
        const ax = fx - x0;
        const ay = fy - y0;
        const w00 = (1 - ax) * (1 - ay) * a00;
        const w10 = ax * (1 - ay) * a10;
        const w01 = (1 - ax) * ay * a01;
        const w11 = ax * ay * a11;
        const a = w00 + w10 + w01 + w11;
        if (a < 0.5) continue;
        const k = 1 / a;
        od[o] = (td[i00] * w00 + td[i10] * w10 + td[i01] * w01 + td[i11] * w11) * k + 0.5;
        od[o + 1] = (td[i00 + 1] * w00 + td[i10 + 1] * w10 + td[i01 + 1] * w01 + td[i11 + 1] * w11) * k + 0.5;
        od[o + 2] = (td[i00 + 2] * w00 + td[i10 + 2] * w10 + td[i01 + 2] * w01 + td[i11 + 2] * w11) * k + 0.5;
        od[o + 3] = a + 0.5;
      }
    }
  }
}

/**
 * Map a garment-unit grid (nodes = source garment points) into tile pixels with an affine matrix.
 * @param {{ sx: Float32Array, sy: Float32Array }} grid
 * @param {number[]} m garment → tile px [a, b, c, d, e, f]
 */
export function transformGrid(grid, m) {
  const sx = new Float32Array(grid.sx.length);
  const sy = new Float32Array(grid.sy.length);
  for (let i = 0; i < sx.length; i += 1) {
    const x = grid.sx[i];
    const y = grid.sy[i];
    sx[i] = m[0] * x + m[2] * y + m[4] - 0.5;
    sy[i] = m[1] * x + m[3] * y + m[5] - 0.5;
  }
  return { ...grid, sx, sy };
}
