/*
 * Pixel remapping for warps. The destination → source map is sampled on a
 * coarse grid (every GRID_STEP px) and interpolated per pixel; the map is smooth,
 * so this matches a per-pixel evaluation to well under 0.01 px while skipping
 * almost all of the trigonometry. Sampling is bilinear with premultiplied alpha
 * so transparent neighbours never darken motif edges.
 */

export const GRID_STEP = 8;

/**
 * Source pixel coordinates for every grid node of a width × height destination.
 * @param {number} width destination px
 * @param {number} height destination px
 * @param {(x: number, y: number) => [number, number]} map destination px centre → source px
 * @returns {{ step: number, columns: number, rows: number, sx: Float32Array, sy: Float32Array }}
 */
export function buildRemapGrid(width, height, map) {
  const step = GRID_STEP;
  const columns = Math.ceil(width / step) + 1;
  const rows = Math.ceil(height / step) + 1;
  const sx = new Float32Array(columns * rows);
  const sy = new Float32Array(columns * rows);
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < columns; i += 1) {
      const [x, y] = map(i * step + 0.5, j * step + 0.5);
      sx[j * columns + i] = x;
      sy[j * columns + i] = y;
    }
  }
  return { step, columns, rows, sx, sy };
}

/** Bilinear sample at the edge of the source, where some taps fall outside it. */
function sampleEdge(sd, sw, sh, fx, fy, od, o) {
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;
  for (let n = 0; n < 4; n += 1) {
    const x = x0 + (n & 1);
    const y = y0 + (n >> 1);
    if (x < 0 || y < 0 || x >= sw || y >= sh) continue;
    const w = (n & 1 ? tx : 1 - tx) * (n >> 1 ? ty : 1 - ty);
    const idx = (y * sw + x) * 4;
    const wa = w * sd[idx + 3];
    r += wa * sd[idx];
    g += wa * sd[idx + 1];
    b += wa * sd[idx + 2];
    a += wa;
  }
  if (a > 0) {
    od[o] = r / a;
    od[o + 1] = g / a;
    od[o + 2] = b / a;
    od[o + 3] = a;
  }
}

/**
 * Fill `out` by sampling `src` through the grid map. Source coordinates step linearly across each
 * grid cell; fully transparent neighbourhoods are skipped early.
 * @param {ImageData} src
 * @param {ImageData} out
 * @param {{ step: number, columns: number, sx: Float32Array, sy: Float32Array }} grid
 */
export function remapThroughGrid(src, out, grid) {
  const sd = src.data;
  const sw = src.width;
  const sh = src.height;
  // One packed RGBA store per pixel (little-endian byte order matches ImageData).
  const o32 = new Uint32Array(out.data.buffer, out.data.byteOffset, out.data.length >> 2);
  const ow = out.width;
  const oh = out.height;
  const { step, columns, sx, sy } = grid;
  const inv = 1 / step;
  const rowX = new Float64Array(columns);
  const rowY = new Float64Array(columns);
  const stride = sw * 4;
  const maxX = sw - 1;
  const maxY = sh - 1;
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
      let fx = rowX[i];
      let fy = rowY[i];
      for (let x = xStart; x < xEnd; x += 1, o += 4, fx += dfx, fy += dfy) {
        if (fx < 0 || fy < 0 || fx >= maxX || fy >= maxY) {
          if (fx >= -1 && fy >= -1 && fx < sw && fy < sh) sampleEdge(sd, sw, sh, fx, fy, out.data, o);
          continue;
        }
        const x0 = fx | 0;
        const y0 = fy | 0;
        const i00 = y0 * stride + x0 * 4;
        const i01 = i00 + stride;
        const a00 = sd[i00 + 3];
        const a10 = sd[i00 + 7];
        const a01 = sd[i01 + 3];
        const a11 = sd[i01 + 7];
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
        const r = ((sd[i00] * w00 + sd[i00 + 4] * w10 + sd[i01] * w01 + sd[i01 + 4] * w11) * k + 0.5) | 0;
        const g = ((sd[i00 + 1] * w00 + sd[i00 + 5] * w10 + sd[i01 + 1] * w01 + sd[i01 + 5] * w11) * k + 0.5) | 0;
        const b = ((sd[i00 + 2] * w00 + sd[i00 + 6] * w10 + sd[i01 + 2] * w01 + sd[i01 + 6] * w11) * k + 0.5) | 0;
        o32[o >> 2] = ((((a + 0.5) | 0) << 24) | (b << 16) | (g << 8) | r) >>> 0;
      }
    }
  }
}
