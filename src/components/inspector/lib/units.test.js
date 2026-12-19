import { describe, expect, it } from 'vitest';
import { LIMITS } from '@/constants';
import { clampToLimit, formatValue, toDisplayLimit } from './units.js';

describe('toDisplayLimit', () => {
  it('scales fractions to percent with clean steps', () => {
    const d = toDisplayLimit(LIMITS.opacity, 'percent');
    expect(d).toMatchObject({ min: 0, max: 100, step: 1, unit: '%' });
    expect(d.toDisplay(0.07)).toBe(7);
    expect(d.fromDisplay(45)).toBe(0.45);
  });

  it('keeps garment units as px', () => {
    const d = toDisplayLimit(LIMITS.printSize, 'units');
    expect(d).toMatchObject({ min: 12, max: 600, step: 1, unit: 'px' });
    expect(d.fromDisplay(9999)).toBe(600);
  });

  it('clamps converted values back into the limit', () => {
    const d = toDisplayLimit(LIMITS.regionOpacity, 'percent');
    expect(d.fromDisplay(2)).toBe(0.15);
  });
});

describe('clampToLimit', () => {
  it('clamps and snaps to the step', () => {
    expect(clampToLimit(13.4, LIMITS.printSize)).toBe(13);
    expect(clampToLimit(0.333, LIMITS.opacity)).toBe(0.33);
    expect(clampToLimit(1.25, LIMITS.borderLineWidth)).toBe(1.5);
  });

  it('falls back to the default for non-finite input', () => {
    expect(clampToLimit(Number.NaN, LIMITS.printSize)).toBe(72);
  });
});

describe('formatValue', () => {
  it('formats each scale', () => {
    expect(formatValue(72)).toBe('72 px');
    expect(formatValue(0.45, 'percent')).toBe('45 %');
    expect(formatValue(-30, 'degrees')).toBe('-30°');
    expect(formatValue(12, 'count')).toBe('12');
  });
});
