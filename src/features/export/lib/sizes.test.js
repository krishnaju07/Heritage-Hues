import { describe, expect, it } from 'vitest';
import { CAPS } from '@/constants';
import { checkPixelBudget, fitInBox, formatBytes, formatMegapixels, formatPhysicalSize, formatPixelSize } from './sizes.js';

describe('size formatting', () => {
  it('formats pixel and megapixel sizes', () => {
    expect(formatPixelSize(2400, 3000)).toBe('2400 × 3000 px');
    expect(formatMegapixels(7_200_000)).toBe('7.2 MP');
    expect(formatMegapixels(57_600_000)).toBe('58 MP');
  });

  it('formats physical sizes in inches when they are whole or half inches', () => {
    expect(formatPhysicalSize(50.8, 152.4)).toBe('2 × 6 in');
    expect(formatPhysicalSize(127, 177.8)).toBe('5 × 7 in');
    expect(formatPhysicalSize(148, 210)).toBe('148 × 210 mm');
  });

  it('formats byte counts', () => {
    expect(formatBytes(500)).toBe('1 KB');
    expect(formatBytes(3.2 * 1024 * 1024)).toBe('3.2 MB');
    expect(formatBytes(Number.NaN)).toBe('');
  });
});

describe('fitInBox', () => {
  it('keeps the proportion inside the box', () => {
    expect(fitInBox(2, 6, 48)).toEqual({ width: 16, height: 48 });
    expect(fitInBox(1080, 1350, 40)).toEqual({ width: 32, height: 40 });
    expect(fitInBox(0, 10, 40)).toEqual({ width: 40, height: 40 });
  });
});

describe('checkPixelBudget', () => {
  it('passes sizes within the cap and explains sizes above it', () => {
    expect(checkPixelBudget({ width: 4800, height: 6000 })).toBeNull();
    const over = checkPixelBudget({ width: 9600, height: 6000 });
    expect(over.code).toBe('export/too-large');
    expect(over.message).toMatch(/58 MP/);
    expect(checkPixelBudget({ width: 10, height: 10 }, 99)).not.toBeNull();
    expect(CAPS.maxExportPixels).toBe(40_000_000);
  });
});
