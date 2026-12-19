/*
 * Pixel remap for fold displacement (pure; works on raw RGBA arrays).
 * dst(p) = src(p + d(p) · scale · amount), bilinear in both the displacement
 * grid and the source pixels. Pixels with no displacement keep their value.
 *
 * Hot loop: column weights are precomputed once, each row only visits the
 * span of grid columns that actually move, and opaque neighbourhoods are
 * blended two channels at a time in 32-bit words (8-bit fixed-point weights).
 */

/**
 * @typedef {object} DisplacementGrid
 * @property {Float32Array} dx   garment units, cols × rows
 * @property {Float32Array} dy
 * @property {number} cols  @property {number} rows  @property {number} cell  garment units per cell
 */

const EPSILON = 0.08; // pixel offsets under a tenth of a pixel are invisible: copy instead
const LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

/** Grid row values interpolated at a fixed y. Returns the [first, last] non-zero column or null. */
function interpolateRow(field, grid, fy, out) {
  const { cols, rows } = grid;
  const y = fy < 0 ? 0 : fy > rows - 1 ? rows - 1 : fy;
  const r0 = Math.floor(y);
  const r1 = Math.min(rows - 1, r0 + 1);
  const t = y - r0;
  const a = r0 * cols;
  const b = r1 * cols;
  let first = -1;
  let last = -1;
  for (let c = 0; c < cols; c += 1) {
    const value = field[a + c] + (field[b + c] - field[a + c]) * t;
    out[c] = value;
    if (value !== 0) {
      if (first < 0) first = c;
      last = c;
    }
  }
  return first < 0 ? null : [first, last];
}

/** Lerp two RGBA words with an 8-bit weight f (0…256), two channels per multiply. */
function lerpWord(a, b, f) {
  const g = 256 - f;
  const rb = ((((a & 0xff00ff) * g + (b & 0xff00ff) * f) >>> 8) & 0xff00ff) >>> 0;
  const ag = ((((a >>> 8) & 0xff00ff) * g + ((b >>> 8) & 0xff00ff) * f) & 0xff00ff00) >>> 0;
  return (rb | ag) >>> 0;
}

/** Alpha-weighted bilinear sample (transparent neighbours must not bleed dark fringes). */
function sampleWeighted(src, i00, i10, i01, i11, wx, wy) {
  const w00 = (1 - wx) * (1 - wy) * src[i00 + 3];
  const w10 = wx * (1 - wy) * src[i10 + 3];
  const w01 = (1 - wx) * wy * src[i01 + 3];
  const w11 = wx * wy * src[i11 + 3];
  const alpha = w00 + w10 + w01 + w11;
  if (alpha <= 0) return [0, 0, 0, 0];
  const k = 1 / alpha;
  return [
    (src[i00] * w00 + src[i10] * w10 + src[i01] * w01 + src[i11] * w11) * k,
    (src[i00 + 1] * w00 + src[i10 + 1] * w10 + src[i01 + 1] * w01 + src[i11 + 1] * w11) * k,
    (src[i00 + 2] * w00 + src[i10 + 2] * w10 + src[i01 + 2] * w01 + src[i11 + 2] * w11) * k,
    alpha,
  ];
}

/**
 * Remap `src` into `dst` (both RGBA, width × height). `dst` must start as a copy of `src`.
 * @param {Uint8ClampedArray} src
 * @param {Uint8ClampedArray} dst
 * @param {number} width
 * @param {number} height
 * @param {DisplacementGrid} grid
 * @param {{ scale: number, amount: number, originX?: number, originY?: number,
 *   rowSpans?: { start: Int32Array, end: Int32Array }, rowStart?: number, rowEnd?: number }} options
 *        scale = pixels per garment unit; origin = garment position of pixel (0, 0)'s corner;
 *        rowSpans = per-row inclusive pixel range worth remapping (pixels outside are kept);
 *        rowStart / rowEnd = the band of rows to remap (end exclusive). Rows only read `src` and
 *        write their own row of `dst`, so remapping in bands gives exactly the same pixels.
 * @returns {number} count of pixels that moved
 */
export function remapPixels(src, dst, width, height, grid, { scale, amount, originX = 0, originY = 0, rowSpans = null, rowStart = 0, rowEnd = height }) {
  const gain = scale * amount;
  if (!(gain > 0) || width <= 0 || height <= 0) return 0;
  const { cols, cell } = grid;
  const rowDx = new Float32Array(cols);
  const rowDy = new Float32Array(cols);
  // Column mapping is the same for every row: grid column and weight per pixel x.
  const colIndex = new Int32Array(width);
  const colWeight = new Float32Array(width);
  for (let x = 0; x < width; x += 1) {
    let fx = (originX + (x + 0.5) / scale) / cell - 0.5;
    fx = fx < 0 ? 0 : fx > cols - 1 ? cols - 1 : fx;
    colIndex[x] = fx | 0;
    colWeight[x] = fx - (fx | 0);
  }
  const words = LITTLE_ENDIAN ? new Uint32Array(src.buffer, src.byteOffset, width * height) : null;
  const out = LITTLE_ENDIAN ? new Uint32Array(dst.buffer, dst.byteOffset, width * height) : null;
  const maxX = width - 1;
  const maxY = height - 1;
  const pxPerCol = scale * cell;
  let moved = 0;

  const yEnd = Math.min(height, rowEnd);
  for (let y = Math.max(0, rowStart); y < yEnd; y += 1) {
    const fy = (originY + (y + 0.5) / scale) / cell - 0.5;
    const spanX = interpolateRow(grid.dx, grid, fy, rowDx);
    const spanY = interpolateRow(grid.dy, grid, fy, rowDy);
    if (!spanX && !spanY) continue;
    // Pixel range whose grid columns can be non-zero (one column of slack for interpolation).
    const firstCol = Math.min(spanX ? spanX[0] : cols, spanY ? spanY[0] : cols) - 1;
    const lastCol = Math.max(spanX ? spanX[1] : -1, spanY ? spanY[1] : -1) + 1;
    let x0 = Math.max(0, Math.floor((firstCol + 0.5) * pxPerCol - originX * scale) - 1);
    let x1 = Math.min(maxX, Math.ceil((lastCol + 1.5) * pxPerCol - originX * scale) + 1);
    if (rowSpans) {
      x0 = Math.max(x0, rowSpans.start[y]);
      x1 = Math.min(x1, rowSpans.end[y]);
    }
    const rowBase = y * width;
    for (let x = x0; x <= x1; x += 1) {
      const c0 = colIndex[x];
      const c1 = c0 + 1 < cols ? c0 + 1 : c0;
      const t = colWeight[x];
      const ox = (rowDx[c0] + (rowDx[c1] - rowDx[c0]) * t) * gain;
      const oy = (rowDy[c0] + (rowDy[c1] - rowDy[c0]) * t) * gain;
      if (ox < EPSILON && ox > -EPSILON && oy < EPSILON && oy > -EPSILON) continue;
      let sx = x + ox;
      let sy = y + oy;
      sx = sx < 0 ? 0 : sx > maxX ? maxX : sx;
      sy = sy < 0 ? 0 : sy > maxY ? maxY : sy;
      const px = sx | 0;
      const py = sy | 0;
      const qx = px < maxX ? px + 1 : px;
      const qy = py < maxY ? py + 1 : py;
      const wx = sx - px;
      const wy = sy - py;
      const k00 = py * width + px;
      const k10 = py * width + qx;
      const k01 = qy * width + px;
      const k11 = qy * width + qx;
      moved += 1;
      if (words) {
        const p00 = words[k00];
        const p10 = words[k10];
        const p01 = words[k01];
        const p11 = words[k11];
        if (((p00 & p10 & p01 & p11) >>> 24) === 255) {
          const fx = (wx * 256 + 0.5) | 0;
          out[rowBase + x] = lerpWord(lerpWord(p00, p10, fx), lerpWord(p01, p11, fx), (wy * 256 + 0.5) | 0);
          continue;
        }
      }
      const [r, g, b, a] = sampleWeighted(src, k00 * 4, k10 * 4, k01 * 4, k11 * 4, wx, wy);
      const o = (rowBase + x) * 4;
      dst[o] = r;
      dst[o + 1] = g;
      dst[o + 2] = b;
      dst[o + 3] = a;
    }
  }
  return moved;
}
