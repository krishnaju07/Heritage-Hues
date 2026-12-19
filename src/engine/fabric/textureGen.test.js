import { describe, expect, it } from 'vitest';
import { createRng, periodicNoise1, periodicNoise2, tileFbm } from './noise.js';
import { generateTexturePixels, planTextureTile, warpUp, WEAVES, WEAVE_REPEAT } from './textureGen.js';

const params = (weave, extra = {}) => ({
  weave,
  pitch: 3,
  slub: 0.4,
  noise: 0.4,
  contrast: 0.6,
  sheen: { strength: 0, angle: 0, width: 0.5 },
  sheer: weave === 'sheer',
  figureScale: 40,
  ...extra,
});

const greyAt = (pixels, width, x, y) => pixels[(y * width + x) * 4];

/** Mean absolute difference between two pixel columns. */
function columnDiff(pixels, width, height, a, b) {
  let sum = 0;
  for (let y = 0; y < height; y += 1) sum += Math.abs(greyAt(pixels, width, a, y) - greyAt(pixels, width, b, y));
  return sum / height;
}

describe('noise', () => {
  it('is periodic and deterministic', () => {
    expect(periodicNoise1(0.3, 5, 9)).toBeCloseTo(periodicNoise1(5.3, 5, 9), 10);
    expect(periodicNoise2(1.2, 3.7, 4, 6, 3)).toBeCloseTo(periodicNoise2(5.2, 9.7, 4, 6, 3), 10);
    expect(tileFbm(0.1, 0.2, 3, 3, 3, 2)).toBeCloseTo(tileFbm(1.1, 1.2, 3, 3, 3, 2), 10);
    const a = createRng(42);
    const b = createRng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe('warpUp', () => {
  it('alternates for plain weave and steps diagonally for twill', () => {
    expect(warpUp('plain', 0, 0)).not.toBe(warpUp('plain', 1, 0));
    expect(warpUp('plain', 0, 0)).toBe(warpUp('plain', 1, 1));
    expect(warpUp('twill', 0, 0)).toBe(warpUp('twill', 1, -1));
  });

  it('binds satin exactly once per five threads in every row and column', () => {
    for (let j = 0; j < 5; j += 1) {
      const row = [0, 1, 2, 3, 4].filter((i) => !warpUp('satin', i, j)).length;
      const column = [0, 1, 2, 3, 4].filter((i) => !warpUp('satin', j, i)).length;
      expect(row).toBe(1);
      expect(column).toBe(1);
    }
  });
});

describe('planTextureTile', () => {
  it('holds whole weave repeats and supersamples sub-3px threads', () => {
    for (const weave of WEAVES) {
      const plan = planTextureTile(params(weave), { scale: 0.8 });
      expect(plan.threadsX % WEAVE_REPEAT[weave]).toBe(0);
      expect(plan.threadsY % WEAVE_REPEAT[weave]).toBe(0);
      expect(plan.supersample).toBeGreaterThanOrEqual(1);
    }
    expect(planTextureTile(params('plain', { pitch: 1.5 }), { scale: 0.5 }).supersample).toBeGreaterThan(1);
    expect(planTextureTile(params('plain', { pitch: 8 }), { scale: 4 }).supersample).toBe(1);
  });

  it('clamps the tile size', () => {
    const plan = planTextureTile(params('plain'), { scale: 1, width: 99999, height: 2 });
    expect(plan.width).toBe(1024);
    expect(plan.height).toBe(24);
  });
});

describe('generateTexturePixels', () => {
  const plan = planTextureTile(params('twill'), { scale: 1.2, width: 96, height: 96 });

  it('is deterministic for a seed and changes with the seed', () => {
    const a = generateTexturePixels(params('twill'), plan, 7);
    const b = generateTexturePixels(params('twill'), plan, 7);
    const c = generateTexturePixels(params('twill'), plan, 8);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('produces opaque, grey, mid-grey-centred tiles for every weave', () => {
    for (const weave of WEAVES) {
      const p = params(weave);
      const tilePlan = planTextureTile(p, { scale: 1, width: 80, height: 80 });
      const pixels = generateTexturePixels(p, tilePlan, 3);
      // Same per-pixel checks, counted (100k separate expect calls timed out on a loaded machine).
      let sum = 0;
      let translucent = 0;
      let tinted = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] !== 255) translucent += 1;
        if (pixels[i] !== pixels[i + 1]) tinted += 1;
        sum += pixels[i];
      }
      expect(translucent, weave).toBe(0);
      expect(tinted, weave).toBe(0);
      expect(Math.abs(sum / (pixels.length / 4) - 128)).toBeLessThan(2);
    }
  });

  it('tiles seamlessly: the wrap-around seam is no rougher than interior columns', () => {
    for (const weave of ['plain', 'twill', 'satin', 'denim', 'pile', 'jacquard']) {
      const p = params(weave);
      const tilePlan = planTextureTile(p, { scale: 2, width: 120, height: 120 });
      const pixels = generateTexturePixels(p, tilePlan, 5);
      const w = tilePlan.width;
      const seam = columnDiff(pixels, w, tilePlan.height, w - 1, 0);
      let interior = 0;
      for (let x = 1; x < w; x += 1) interior += columnDiff(pixels, w, tilePlan.height, x - 1, x);
      interior /= w - 1;
      expect(seam).toBeLessThan(interior * 2.2 + 2);
    }
  });

  it('shows more weave structure with higher contrast', () => {
    const spread = (pixels) => {
      let min = 255;
      let max = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        min = Math.min(min, pixels[i]);
        max = Math.max(max, pixels[i]);
      }
      return max - min;
    };
    const low = generateTexturePixels(params('plain', { contrast: 0.1, noise: 0, slub: 0 }), plan, 1);
    const high = generateTexturePixels(params('plain', { contrast: 0.9, noise: 0, slub: 0 }), plan, 1);
    expect(spread(high)).toBeGreaterThan(spread(low) * 2);
  });
});
