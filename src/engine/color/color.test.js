import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  darken,
  hslToRgb,
  isDark,
  lighten,
  luminance,
  mix,
  parseColor,
  readableInk,
  rgbToHsl,
  toHex,
  toRgba,
} from './index.js';

describe('parseColor', () => {
  it.each([
    ['#abc', { r: 170, g: 187, b: 204, a: 1 }],
    ['#AABBCC', { r: 170, g: 187, b: 204, a: 1 }],
    ['#aabbcc80', { r: 170, g: 187, b: 204, a: 0.502 }],
    ['#abc8', { r: 170, g: 187, b: 204, a: 0.533 }],
    ['rgb(10, 20, 30)', { r: 10, g: 20, b: 30, a: 1 }],
    ['rgba(10,20,30,0.5)', { r: 10, g: 20, b: 30, a: 0.5 }],
    ['rgb(10 20 30 / 25%)', { r: 10, g: 20, b: 30, a: 0.25 }],
    ['rgb(100%, 50%, 0%)', { r: 255, g: 128, b: 0, a: 1 }],
    ['hsl(0, 100%, 50%)', { r: 255, g: 0, b: 0, a: 1 }],
    ['hsla(120deg 100% 25% / 0.4)', { r: 0, g: 128, b: 0, a: 0.4 }],
    ['hsl(0.5turn, 100%, 50%)', { r: 0, g: 255, b: 255, a: 1 }],
    ['Crimson', { r: 220, g: 20, b: 60, a: 1 }],
    ['transparent', { r: 0, g: 0, b: 0, a: 0 }],
    ['  #fff  ', { r: 255, g: 255, b: 255, a: 1 }],
  ])('parses %s', (input, expected) => {
    expect(parseColor(input)).toEqual(expected);
  });

  it.each(['none', 'currentColor', 'url(#g)', '#abcd1', 'rgb(1,2)', 'hsl(x, 1%, 1%)', '', 42, null])(
    'rejects %s',
    (input) => {
      expect(parseColor(input)).toBeNull();
    },
  );

  it('clamps out-of-range channels', () => {
    expect(parseColor('rgb(300, -5, 20)')).toEqual({ r: 255, g: 0, b: 20, a: 1 });
  });
});

describe('conversions', () => {
  it('formats hex and rgba', () => {
    expect(toHex('rgb(107, 30, 46)')).toBe('#6b1e2e');
    expect(toHex('#6B1E2E80')).toBe('#6b1e2e');
    expect(toHex('#6B1E2E80', { alpha: true })).toBe('#6b1e2e80');
    expect(toHex('nope')).toBeNull();
    expect(toRgba('#6b1e2e', 0.5)).toBe('rgba(107, 30, 46, 0.5)');
    expect(toRgba('#6b1e2e80')).toBe('rgba(107, 30, 46, 0.502)');
    expect(toRgba('#6b1e2e', 3)).toBe('rgba(107, 30, 46, 1)');
    expect(toRgba('bad', 1)).toBeNull();
  });

  it('round-trips HSL', () => {
    for (const hex of ['#6b1e2e', '#a8823f', '#2f6b4f', '#808080', '#ffffff', '#000000']) {
      const { r, g, b } = parseColor(hex);
      const { h, s, l } = rgbToHsl(r, g, b);
      const back = hslToRgb(h, s, l);
      expect(Math.abs(back.r - r) + Math.abs(back.g - g) + Math.abs(back.b - b)).toBeLessThanOrEqual(2);
    }
  });
});

describe('mixing', () => {
  it('mixes in sRGB and clamps t', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mix('#ff0000', '#0000ff', 0)).toBe('#ff0000');
    expect(mix('#ff0000', '#0000ff', 7)).toBe('#0000ff');
    expect(mix('#ff000000', '#ff0000', 0.5)).toBe('#ff000080');
    expect(mix('bad', '#fff', 0.5)).toBeNull();
  });

  it('lightens and darkens', () => {
    expect(lighten('#000000', 0.25)).toBe('#404040');
    expect(darken('#ffffff', 0.25)).toBe('#bfbfbf');
    expect(lighten('#6b1e2e', 0)).toBe('#6b1e2e');
    expect(darken('#6b1e2e', 1)).toBe('#000000');
  });
});

describe('contrast', () => {
  it('computes WCAG luminance and contrast ratios', () => {
    expect(luminance('#ffffff')).toBeCloseTo(1, 9);
    expect(luminance('#000000')).toBe(0);
    expect(contrastRatio('#000', '#fff')).toBeCloseTo(21, 6);
    expect(contrastRatio('#fff', '#fff')).toBeCloseTo(1, 9);
    // Design tokens: ink on surface and ink-subtle on app background stay ≥ 4.5:1.
    expect(contrastRatio('#211c1a', '#fbf8f2')).toBeGreaterThan(15);
    expect(contrastRatio('#71665d', '#f3eee5')).toBeGreaterThanOrEqual(4.5);
    expect(Number.isNaN(contrastRatio('bad', '#fff'))).toBe(true);
  });

  it('picks the readable interface ink', () => {
    expect(readableInk('#6b1e2e')).toBe('#fbf8f2');
    expect(readableInk('#f3eee5')).toBe('#211c1a');
    expect(readableInk('#a8823f')).toBe('#211c1a');
    expect(readableInk('not a colour')).toBe('#211c1a');
    expect(isDark('#121010')).toBe(true);
    expect(isDark('#e9d9bf')).toBe(false);
  });
});
