/*
 * Procedural fabric textures (pure). Produces a seamless, mid-grey RGBA tile
 * that is applied with soft-light: brighter than 128 lifts the cloth, darker
 * sinks it. Thread structure, slubs, yarn tone, fibre noise and jacquard
 * figures are all periodic over the tile, so tiles butt without seams.
 */
import { clamp } from '@/utils/math.js';
import { hash01, periodicNoise1, periodicNoise2, tileFbm } from './noise.js';

export const WEAVES = Object.freeze(['plain', 'twill', 'satin', 'basket', 'pile', 'sheer', 'jacquard', 'denim']);

/** Average slub length in threads (slubs are periodic over the tile). */
const SLUB_LENGTH = 9;

/** Threads per weave repeat (tiles must hold whole repeats). */
export const WEAVE_REPEAT = Object.freeze({ plain: 2, twill: 4, satin: 5, basket: 4, pile: 1, sheer: 2, jacquard: 20, denim: 4 });

const mod = (n, m) => ((n % m) + m) % m;
const frac = (x) => x - Math.floor(x);
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Which yarn is on the face at thread cell (i, j): true = warp (runs vertically).
 * Jacquard switches between warp-faced and weft-faced satin by its figure mask.
 */
export function warpUp(weave, i, j, inFigure = true) {
  switch (weave) {
    case 'basket':
      return ((((i >> 1) + (j >> 1)) % 2) + 2) % 2 === 0;
    case 'twill':
      return mod(i + j, 4) < 2;
    case 'denim':
      return mod(i + j, 4) !== 0;
    case 'satin':
      return mod(2 * i + j, 5) !== 0;
    case 'jacquard':
      return inFigure ? mod(2 * i + j, 5) !== 0 : mod(2 * i + j, 5) === 0;
    default:
      return mod(i + j, 2) === 0;
  }
}

/** Normalised texture params with safe ranges (TextureParams, ARCHITECTURE §7.3). */
export function normalizeTextureParams(params = {}) {
  const sheen = params.sheen ?? {};
  return {
    weave: WEAVES.includes(params.weave) ? params.weave : 'plain',
    pitch: clamp(Number(params.pitch) || 3, 1.5, 8),
    slub: clamp(Number(params.slub) || 0, 0, 1),
    noise: clamp(Number(params.noise) || 0, 0, 1),
    contrast: clamp(Number.isFinite(params.contrast) ? params.contrast : 0.5, 0, 1),
    sheen: {
      strength: clamp(Number(sheen.strength) || 0, 0, 1),
      angle: Number.isFinite(sheen.angle) ? sheen.angle : 0,
      width: clamp(Number.isFinite(sheen.width) ? sheen.width : 0.5, 0, 1),
    },
    sheer: Boolean(params.sheer),
    figureScale: clamp(Number(params.figureScale) || 48, 12, 400),
  };
}

/**
 * Tile plan: pixel size, whole thread counts and supersampling for a scale.
 * @param {object} params  TextureParams (normalised or raw)
 * @param {{ scale: number, width?: number, height?: number }} options  width/height = requested tile px
 */
export function planTextureTile(params, { scale, width, height } = {}) {
  const p = normalizeTextureParams(params);
  const s = clamp(Number(scale) || 1, 0.05, 16);
  const repeat = WEAVE_REPEAT[p.weave];
  const figured = p.weave === 'jacquard';
  const baseUnits = figured ? p.figureScale * Math.max(2, Math.round(160 / p.figureScale)) : 160;
  let tileW = Math.round(clamp(Number(width) || baseUnits * s, 24, 1024));
  let tileH = Math.round(clamp(Number(height) || baseUnits * s, 24, 1024));
  const figuresX = Math.max(1, Math.round(tileW / s / p.figureScale));
  const figuresY = Math.max(1, Math.round(tileH / s / p.figureScale));
  if (figured) {
    // Whole-pixel figure cells: the figure is computed once and tiled.
    tileW = Math.max(figuresX, Math.round(tileW / figuresX) * figuresX);
    tileH = Math.max(figuresY, Math.round(tileH / figuresY) * figuresY);
  }
  const unitsW = tileW / s;
  const unitsH = tileH / s;
  const weftPitch = p.weave === 'denim' ? p.pitch * 1.4 : p.pitch;
  const threadsX = Math.max(repeat, Math.round(unitsW / p.pitch / repeat) * repeat);
  const threadsY = Math.max(repeat, Math.round(unitsH / weftPitch / repeat) * repeat);
  const pitchPx = tileW / threadsX;
  const supersample = clamp(Math.ceil(3 / pitchPx), 1, 4);
  return {
    width: tileW,
    height: tileH,
    threadsX,
    threadsY,
    slubsX: Math.max(1, Math.round(threadsX / SLUB_LENGTH)),
    slubsY: Math.max(1, Math.round(threadsY / SLUB_LENGTH)),
    figuresX,
    figuresY,
    supersample: Math.min(supersample, Math.max(1, Math.floor(2048 / Math.max(tileW, tileH)))),
    pitchPx,
  };
}

/** Jacquard / brocade figure: quatrefoil medallions on a lozenge lattice (0…1 mask). */
function figureMask(u, v, figuresX, figuresY) {
  const a = frac(u * figuresX) * 2 - 1;
  const b = frac(v * figuresY) * 2 - 1;
  const r = Math.hypot(a, b);
  const theta = Math.atan2(b, a);
  const petal = 0.5 * (0.72 + 0.28 * Math.cos(4 * theta));
  const medallion = 1 - smoothstep(petal - 0.035, petal + 0.035, r);
  const eye = smoothstep(0.1, 0.14, r);
  const lattice = 1 - smoothstep(0.05, 0.09, Math.abs(Math.abs(a) + Math.abs(b) - 1));
  return Math.max(medallion * eye, lattice);
}

const slubShape = (n) => Math.max(0, n - 0.56) * 2.3;

function threadProfile(across, widthFactor) {
  const t = (2 * across - 1) / widthFactor;
  const p = 1 - t * t;
  return p > 0 ? Math.sqrt(p) : -1;
}

/** Face table over one weave repeat: 1 where the warp is on the face. */
function faceTable(weave, repeat, inFigure) {
  const table = new Uint8Array(repeat * repeat);
  for (let j = 0; j < repeat; j += 1) {
    for (let i = 0; i < repeat; i += 1) table[j * repeat + i] = warpUp(weave, i, j, inFigure) ? 1 : 0;
  }
  return table;
}

/** Periodic field on a coarse lattice (low-frequency noise), sampled bilinearly with wrap. */
function periodicGrid(size, fn) {
  const data = new Float32Array(size * size);
  for (let r = 0; r < size; r += 1) for (let c = 0; c < size; c += 1) data[r * size + c] = fn(c / size, r / size);
  return { size, data };
}

function sampleWrapped({ size, data }, u, v) {
  const x = u * size;
  const y = v * size;
  const c0 = Math.floor(x);
  const r0 = Math.floor(y);
  const tx = x - c0;
  const ty = y - r0;
  const a = mod(c0, size);
  const b = mod(c0 + 1, size);
  const top = mod(r0, size) * size;
  const bottom = mod(r0 + 1, size) * size;
  const upper = data[top + a] + (data[top + b] - data[top + a]) * tx;
  const lower = data[bottom + a] + (data[bottom + b] - data[bottom + a]) * tx;
  return upper + (lower - upper) * ty;
}

/** Slub thickness of every thread at every pixel along it (periodic over the tile). */
function slubTable(threads, steps, lattice, seed, amount) {
  const table = new Float32Array(threads * steps);
  if (amount <= 0) return table;
  for (let t = 0; t < threads; t += 1) {
    for (let k = 0; k < steps; k += 1) {
      table[t * steps + k] = amount * slubShape(periodicNoise1(((k + 0.5) / steps) * lattice, lattice, seed, t));
    }
  }
  return table;
}

/** Per-thread yarn tone: neighbouring yarns never dye exactly alike. */
function toneTable(threads, salt, seed, slub) {
  return Float32Array.from({ length: threads }, (_, i) => (hash01(i, salt, 0, seed) - 0.5) * (0.12 + slub * 0.5));
}

/** Depth of the gap between threads (packed cloth shows little of it). */
const GAP = -0.34;

/** One sample of the weave relief, roughly −1…1 (0 = mid-grey). */
function weaveSample(ctx, u, v, x, y) {
  const { plan, table, repeat, widthBase, denim } = ctx;
  const tx = u * plan.threadsX;
  const ty = v * plan.threadsY;
  const i = tx | 0;
  const j = ty | 0;
  const fu = tx - i;
  const fv = ty - j;
  const im = i % repeat;
  const jm = j % repeat;
  if (table[jm * repeat + im]) {
    const slub = ctx.slubWarp[i * plan.height + y];
    const profile = threadProfile(fu, widthBase * (1 + slub * 0.5));
    const before = !table[((jm + repeat - 1) % repeat) * repeat + im];
    const after = !table[((jm + 1) % repeat) * repeat + im];
    const along = (before ? smoothstep(0, 0.4, fv) : 1) * (after ? smoothstep(0, 0.4, 1 - fv) : 1);
    const value = profile < 0 ? GAP : (profile * 0.75 + 0.25) * (0.55 + 0.45 * along) - 0.5;
    return value + ctx.warpTone[i] + slub * 0.35 + crossingTone(ctx, i, j);
  }
  const slub = ctx.slubWeft[j * plan.width + x];
  const profile = threadProfile(fv, widthBase * (1 + slub * 0.5));
  const before = table[jm * repeat + ((im + repeat - 1) % repeat)];
  const after = table[jm * repeat + ((im + 1) % repeat)];
  const along = (before ? smoothstep(0, 0.4, fu) : 1) * (after ? smoothstep(0, 0.4, 1 - fu) : 1);
  const value = profile < 0 ? GAP : (profile * 0.75 + 0.25) * (0.55 + 0.45 * along) - 0.5;
  return value + ctx.weftTone[j] + slub * 0.35 + crossingTone(ctx, i, j) + (denim ? 0.55 : -0.04);
}

/** Every crossing sits a little differently: breaks the ruled-grid look of a perfect weave. */
function crossingTone(ctx, i, j) {
  return (hash01(i, j, 5, ctx.seed) - 0.5) * 0.16;
}

/** Relief values of a woven tile (supersampled, box-filtered to the tile pixels). */
function wovenValues(p, plan, s) {
  const { width, height, supersample: ss } = plan;
  const repeat = WEAVE_REPEAT[p.weave];
  const faceIn = faceTable(p.weave, repeat, true);
  const faceOut = p.weave === 'jacquard' ? faceTable(p.weave, repeat, false) : faceIn;
  const figure = p.weave === 'jacquard' ? new Float32Array(width * height) : null;
  if (figure) {
    const cellW = Math.max(1, Math.round(width / plan.figuresX));
    const cellH = Math.max(1, Math.round(height / plan.figuresY));
    const cell = new Float32Array(cellW * cellH);
    for (let y = 0; y < cellH; y += 1) {
      for (let x = 0; x < cellW; x += 1) cell[y * cellW + x] = figureMask((x + 0.5) / cellW, (y + 0.5) / cellH, 1, 1);
    }
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) figure[y * width + x] = cell[(y % cellH) * cellW + (x % cellW)];
    }
  }
  const ctx = {
    plan,
    repeat,
    table: faceIn,
    widthBase: p.sheer ? 0.5 : 0.94,
    seed: s,
    denim: p.weave === 'denim',
    warpTone: toneTable(plan.threadsX, 7, s, p.slub),
    weftTone: toneTable(plan.threadsY, 9, s, p.slub),
    slubWarp: slubTable(plan.threadsX, height, plan.slubsY, s, p.slub),
    slubWeft: slubTable(plan.threadsY, width, plan.slubsX, s + 17, p.slub),
  };
  // Threads finer than ~3 px blur into the cloth (the supersampling filters them); repeat-scale
  // structure (twill ribs, slubs, figures) still shows, so the weave never vanishes entirely.
  const visibility = 0.45 + 0.55 * smoothstep(1.2, 3.2, plan.pitchPx);
  const gain = p.contrast * 0.5 * visibility * (p.sheer ? 0.7 : 1);
  const values = new Float32Array(width * height);
  const sub = 1 / ss;
  const area = ss * ss;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      ctx.table = figure && figure[index] <= 0.5 ? faceOut : faceIn;
      let acc = 0;
      for (let sy = 0; sy < ss; sy += 1) {
        const v = (y + (sy + 0.5) * sub) / height;
        for (let sx = 0; sx < ss; sx += 1) acc += weaveSample(ctx, (x + (sx + 0.5) * sub) / width, v, x, y);
      }
      let value = (acc / area) * gain;
      if (figure) {
        // Raised figure: lit on its top-left edge, shadowed bottom-right.
        const upLeft = figure[mod(y - 1, height) * width + mod(x - 1, width)];
        const downRight = figure[mod(y + 1, height) * width + mod(x + 1, width)];
        value += (upLeft - downRight) * 0.2 * p.contrast;
      }
      values[index] = value;
    }
  }
  return values;
}

/** Velvet / pile: soft mottling and brushed pile marks, no thread structure. */
function pileValues(p, plan, s) {
  const { width, height } = plan;
  const mottle = periodicGrid(96, (u, v) => tileFbm(u, v, 3, 4, 4, s));
  const values = new Float32Array(width * height);
  const gain = p.contrast * 0.5;
  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width;
      const brushed = periodicNoise2(u * 48, v * 7, 48, 7, s + 5) - 0.5;
      values[y * width + x] = ((sampleWrapped(mottle, u, v) - 0.5) * 0.95 + brushed * 0.5) * gain;
    }
  }
  return values;
}

/**
 * Generate the tile pixels. Deterministic for identical params, plan and seed.
 * @param {object} params  TextureParams
 * @param {ReturnType<typeof planTextureTile>} plan
 * @param {number} [seed]
 * @returns {Uint8ClampedArray} RGBA (grey, opaque), plan.width × plan.height
 */
export function generateTexturePixels(params, plan, seed = 1) {
  const p = normalizeTextureParams(params);
  const { width, height } = plan;
  const s = seed >>> 0;
  const values = p.weave === 'pile' ? pileValues(p, plan, s) : wovenValues(p, plan, s);
  const fineNoise = p.noise * 0.16;
  const mottleNoise = p.noise * 0.22;
  const mottle = periodicGrid(64, (u, v) => tileFbm(u, v, 6, 6, 3, s + 31));
  let sum = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const value =
        values[index] + (hash01(x, y, 3, s) - 0.5) * fineNoise + (sampleWrapped(mottle, (x + 0.5) / width, (y + 0.5) / height) - 0.5) * mottleNoise;
      values[index] = value;
      sum += value;
    }
  }
  // Re-centre on mid-grey so the texture never shifts the overall dye colour.
  const mean = sum / values.length;
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < values.length; i += 1) {
    const grey = 128 + (values[i] - mean) * 255;
    const o = i * 4;
    pixels[o] = grey;
    pixels[o + 1] = grey;
    pixels[o + 2] = grey;
    pixels[o + 3] = 255;
  }
  return pixels;
}
