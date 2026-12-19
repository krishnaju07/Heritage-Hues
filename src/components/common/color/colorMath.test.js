import { describe, expect, it } from 'vitest';
import { hexToHsv, hexToRgb, hsvToHex, isLightColor, normalizeHex, rgbToHex } from './colorMath.js';

describe('colour math', () => {
  it('normalises hex input', () => {
    expect(normalizeHex('A8823F')).toBe('#a8823f');
    expect(normalizeHex('#abc')).toBe('#aabbcc');
    expect(normalizeHex(' #6B1E2E ')).toBe('#6b1e2e');
    expect(normalizeHex('#abcd')).toBeNull();
    expect(normalizeHex('red')).toBeNull();
    expect(normalizeHex(null)).toBeNull();
  });

  it('round-trips hex through RGB and HSV', () => {
    for (const hex of ['#c8234a', '#3d5c9e', '#f1ece3', '#000000', '#ffffff', '#e9b84f']) {
      expect(rgbToHex(hexToRgb(hex))).toBe(hex);
      expect(hsvToHex(hexToHsv(hex))).toBe(hex);
    }
  });

  it('computes hue, saturation and value', () => {
    expect(hexToHsv('#ff0000')).toEqual({ h: 0, s: 1, v: 1 });
    const blue = hexToHsv('#0000ff');
    expect(blue.h).toBe(240);
    expect(hexToHsv('#808080').s).toBe(0);
  });

  it('tells light swatches from dark ones', () => {
    expect(isLightColor('#f1ece3')).toBe(true);
    expect(isLightColor('#7a1630')).toBe(false);
  });
});
