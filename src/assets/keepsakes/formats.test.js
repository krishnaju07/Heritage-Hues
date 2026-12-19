import { describe, expect, it } from 'vitest';
import { CAPS } from '@/constants';
import {
  KEEPSAKE_FORMATS,
  KEEPSAKE_FORMAT_GROUPS,
  KEEPSAKE_FORMAT_IDS,
  PRINT_BLEED_MM,
  getKeepsakeFormat,
  getTierSize,
  mmToPx,
  printPixelSize,
  shapeForAspect,
} from './formats.js';

describe('mmToPx', () => {
  it('converts one inch to the dpi', () => {
    expect(mmToPx(25.4)).toBe(300);
    expect(mmToPx(25.4, 72)).toBe(72);
  });

  it('rounds to whole pixels', () => {
    expect(mmToPx(3)).toBe(35); // 35.43
    expect(mmToPx(210)).toBe(2480); // A4 width without bleed
  });
});

describe('printPixelSize', () => {
  it('adds bleed on both sides before converting', () => {
    // 2 × 6 in bookmark: (50.8 + 6) mm and (152.4 + 6) mm at 300 dpi
    expect(printPixelSize(50.8, 152.4, 3)).toEqual({ width: 671, height: 1871 });
    // A4: (210 + 6) × (297 + 6) mm
    expect(printPixelSize(210, 297, 3)).toEqual({ width: 2551, height: 3579 });
    expect(printPixelSize(210, 297, 0)).toEqual({ width: 2480, height: 3508 });
  });
});

describe('KEEPSAKE_FORMATS', () => {
  const expected = {
    bookmark: { mm: [50.8, 152.4], digital: [600, 1800], shape: 'strip' },
    postcard: { mm: [152.4, 101.6], digital: [1800, 1200], shape: 'landscape' },
    'mini-print': { mm: [127, 177.8], digital: [1500, 2100], shape: 'portrait' },
    magnet: { mm: [76.2, 76.2], digital: [1080, 1080], shape: 'square' },
    'a5-print': { mm: [148, 210], digital: [1240, 1748], shape: 'portrait' },
    'a4-print': { mm: [210, 297], digital: [1240, 1754], shape: 'portrait' },
  };

  it.each(Object.entries(expected))('%s has its trim, print and digital sizes', (id, spec) => {
    const format = getKeepsakeFormat(id);
    expect(format.kind).toBe('print');
    expect([format.widthMm, format.heightMm]).toEqual(spec.mm);
    expect(format.bleedMm).toBe(PRINT_BLEED_MM);
    expect(format.print).toEqual(printPixelSize(spec.mm[0], spec.mm[1], PRINT_BLEED_MM));
    expect([format.digital.width, format.digital.height]).toEqual(spec.digital);
    expect(format.shape).toBe(spec.shape);
  });

  it('lists the screen-only formats without a print size', () => {
    const screen = { wallpaper: [1290, 2796, 'tall'], 'social-card': [1080, 1350, 'portrait'], story: [1080, 1920, 'tall'] };
    for (const [id, [w, h, shape]] of Object.entries(screen)) {
      const format = getKeepsakeFormat(id);
      expect(format.kind).toBe('digital');
      expect(format.print).toBeUndefined();
      expect(format.widthMm).toBeNull();
      expect(format.digital).toEqual({ width: w, height: h });
      expect(format.shape).toBe(shape);
      expect(getTierSize(format, 'print')).toBeNull();
    }
  });

  it('keeps every print within the export pixel cap', () => {
    for (const format of KEEPSAKE_FORMATS) {
      const size = format.print ?? format.digital;
      expect(size.width * size.height).toBeLessThanOrEqual(CAPS.maxExportPixels);
    }
  });

  it('keeps digital aspects close to the physical trim', () => {
    for (const format of KEEPSAKE_FORMATS.filter((f) => f.kind === 'print')) {
      const trim = format.widthMm / format.heightMm;
      const digital = format.digital.width / format.digital.height;
      expect(Math.abs(trim - digital) / trim).toBeLessThan(0.02);
    }
  });

  it('has unique ids and frozen entries', () => {
    expect(new Set(KEEPSAKE_FORMAT_IDS).size).toBe(KEEPSAKE_FORMATS.length);
    expect(Object.isFrozen(KEEPSAKE_FORMATS[0])).toBe(true);
  });

  it('groups every format exactly once, paper before screen', () => {
    expect(KEEPSAKE_FORMAT_GROUPS.map((g) => g.id)).toEqual(['paper', 'screen']);
    const grouped = KEEPSAKE_FORMAT_GROUPS.flatMap((g) => g.formats.map((f) => f.id));
    expect(grouped).toEqual(KEEPSAKE_FORMAT_IDS);
  });

  it('returns null for unknown or prototype ids', () => {
    expect(getKeepsakeFormat('poster')).toBeNull();
    expect(getKeepsakeFormat('constructor')).toBeNull();
    expect(getKeepsakeFormat(undefined)).toBeNull();
  });
});

describe('shapeForAspect', () => {
  it('classifies aspect ratios into layout shapes', () => {
    expect(shapeForAspect(1 / 3)).toBe('strip');
    expect(shapeForAspect(1290 / 2796)).toBe('tall');
    expect(shapeForAspect(9 / 16)).toBe('tall');
    expect(shapeForAspect(5 / 7)).toBe('portrait');
    expect(shapeForAspect(4 / 5)).toBe('portrait');
    expect(shapeForAspect(1)).toBe('square');
    expect(shapeForAspect(3 / 2)).toBe('landscape');
  });
});
