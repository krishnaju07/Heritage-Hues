/*
 * Deterministic, seedable noise for the procedural fabric generator.
 * Everything here is periodic on request so generated tiles butt seamlessly.
 */

/** 32-bit integer hash of up to three integers and a seed (fast, well mixed). */
export function hashInts(a, b = 0, c = 0, seed = 0) {
  let h = (seed ^ 0x9e3779b9) | 0;
  h = Math.imul(h ^ (a | 0), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13) ^ (b | 0), 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 16) ^ (c | 0), 0x27d4eb2f);
  h ^= h >>> 15;
  return h >>> 0;
}

/** Hash → float in [0, 1). */
export function hash01(a, b = 0, c = 0, seed = 0) {
  return hashInts(a, b, c, seed) / 4294967296;
}

/** Mulberry32 PRNG: returns a function producing floats in [0, 1). */
export function createRng(seed = 1) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mod = (n, m) => ((n % m) + m) % m;
const fade = (t) => t * t * (3 - 2 * t);

/**
 * 1-D value noise, periodic with `period` lattice cells. x is in lattice units.
 * @returns {number} 0…1
 */
export function periodicNoise1(x, period, seed = 0, channel = 0) {
  const p = Math.max(1, Math.round(period));
  const x0 = Math.floor(x);
  const t = fade(x - x0);
  const a = hash01(mod(x0, p), channel, 0, seed);
  const b = hash01(mod(x0 + 1, p), channel, 0, seed);
  return a + (b - a) * t;
}

/**
 * 2-D value noise, periodic with (periodX, periodY) lattice cells.
 * @returns {number} 0…1
 */
export function periodicNoise2(x, y, periodX, periodY, seed = 0) {
  const px = Math.max(1, Math.round(periodX));
  const py = Math.max(1, Math.round(periodY));
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = fade(x - x0);
  const ty = fade(y - y0);
  const xa = mod(x0, px);
  const xb = mod(x0 + 1, px);
  const ya = mod(y0, py);
  const yb = mod(y0 + 1, py);
  const v00 = hash01(xa, ya, 1, seed);
  const v10 = hash01(xb, ya, 1, seed);
  const v01 = hash01(xa, yb, 1, seed);
  const v11 = hash01(xb, yb, 1, seed);
  const top = v00 + (v10 - v00) * tx;
  const bottom = v01 + (v11 - v01) * tx;
  return top + (bottom - top) * ty;
}

/**
 * Periodic fractal noise over a tile: u, v in 0…1 tile space, `cells` lattice
 * cells across the tile at the first octave (each octave doubles).
 * @returns {number} roughly 0…1, mean 0.5
 */
export function tileFbm(u, v, cellsX, cellsY, octaves, seed = 0) {
  let sum = 0;
  let norm = 0;
  let amplitude = 1;
  let fx = cellsX;
  let fy = cellsY;
  for (let octave = 0; octave < octaves; octave += 1) {
    sum += amplitude * periodicNoise2(u * fx, v * fy, fx, fy, seed + octave * 101);
    norm += amplitude;
    amplitude *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  return sum / norm;
}
