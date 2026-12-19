/*
 * Deterministic pseudo-random numbers. Scatter layouts hash (seed, column, row)
 * into an independent stream per lattice cell, so a layout depends only on its
 * seed and never on the order or extent in which cells are visited.
 */

/** Integer hash of three 32-bit values (murmur3-style finaliser). */
export function hash3(a, b, c) {
  let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15) ^ (b | 0), 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 13) ^ (c | 0), 0x27d4eb2f);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * mulberry32: fast, well-distributed 32-bit generator.
 * @param {number} seed
 * @returns {() => number} values in [0, 1)
 */
export function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
