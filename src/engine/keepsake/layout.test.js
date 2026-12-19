import { describe, expect, it } from 'vitest';
import { getKeepsakeFormat, getKeepsakeTemplate } from '@/assets/keepsakes';
import { AppError } from '@/utils';
import { fitAspect, getKeepsakeCanvasSize, resolveFontPx, resolveKeepsakeLayout, resolveSlotBox } from './layout.js';

const bookmark = getKeepsakeFormat('bookmark');
const a5 = getKeepsakeFormat('a5-print');
const heirloom = getKeepsakeTemplate('heirloom');
const plate = getKeepsakeTemplate('plate');

describe('getKeepsakeCanvasSize', () => {
  it('uses the tier size by default', () => {
    expect(getKeepsakeCanvasSize(bookmark, 'digital')).toEqual({ width: 600, height: 1800 });
    expect(getKeepsakeCanvasSize(bookmark, 'print')).toEqual({ width: 671, height: 1871 });
  });

  it('scales to a preview width at the same aspect', () => {
    expect(getKeepsakeCanvasSize(bookmark, 'digital', 300)).toEqual({ width: 300, height: 900 });
    expect(getKeepsakeCanvasSize(a5, 'print', 400)).toEqual({ width: 400, height: Math.round((400 * 2551) / 1819) });
  });

  it('refuses a print size for screen-only formats', () => {
    expect(() => getKeepsakeCanvasSize(getKeepsakeFormat('wallpaper'), 'print')).toThrow(AppError);
  });
});

describe('resolveKeepsakeLayout', () => {
  it('digital: the trim is the whole canvas and there is no bleed', () => {
    const layout = resolveKeepsakeLayout(bookmark, heirloom, { tier: 'digital' });
    expect(layout.bleed).toBe(0);
    expect(layout.trim).toEqual({ x: 0, y: 0, width: 600, height: 1800 });
    expect(layout.short).toBe(600);
    expect(layout.pxPerMm).toBeCloseTo(600 / 50.8, 6);
  });

  it('print: 3 mm bleed at 300 dpi around the trim', () => {
    const layout = resolveKeepsakeLayout(bookmark, heirloom, { tier: 'print' });
    const pxPerMm = 671 / (50.8 + 6);
    expect(layout.width).toBe(671);
    expect(layout.height).toBe(1871);
    expect(layout.pxPerMm).toBeCloseTo(pxPerMm, 6);
    expect(layout.bleed).toBeCloseTo(3 * pxPerMm, 6);
    expect(layout.trim.width).toBeCloseTo(671 - 6 * pxPerMm, 6);
  });

  it('runs bleed slots out to the canvas edge and keeps others in the trim', () => {
    const layout = resolveKeepsakeLayout(bookmark, heirloom, { tier: 'print' });
    const field = layout.slots.find((s) => s.type === 'printField');
    expect(field.box).toEqual({ x: 0, y: 0, width: 671, height: 1871 });
    const panel = layout.slots.find((s) => s.type === 'panel');
    expect(panel.box.x).toBeGreaterThan(layout.trim.x);
    expect(panel.box.x + panel.box.width).toBeLessThan(layout.trim.x + layout.trim.width);
  });

  it('only draws the brand mark on the digital tier', () => {
    const digital = resolveKeepsakeLayout(a5, plate, { tier: 'digital' });
    const print = resolveKeepsakeLayout(a5, plate, { tier: 'print' });
    expect(digital.slots.some((s) => s.type === 'brandMark')).toBe(true);
    expect(print.slots.some((s) => s.type === 'brandMark')).toBe(false);
  });

  it('draws the tassel hole only on formats that have one, unless turned off', () => {
    const has = (format, options) => resolveKeepsakeLayout(format, plate, { options }).slots.some((s) => s.type === 'tasselHole');
    expect(has(bookmark, {})).toBe(true);
    expect(has(bookmark, { tasselHole: false })).toBe(false);
    expect(plate.layouts.strip.some((s) => s.type === 'tasselHole')).toBe(true);
    expect(has(getKeepsakeFormat('magnet'), {})).toBe(false);
  });

  it('applies a ground choice to choice slots and auto text', () => {
    const layout = resolveKeepsakeLayout(a5, plate, { options: { background: 'charcoal' } });
    expect(layout.ground).toBe('charcoal');
    expect(layout.slots[0].ground).toBe('charcoal');
    const title = layout.slots.find((s) => s.type === 'title');
    expect(title.tone).toBe('charcoal');
    const stage = layout.slots.find((s) => s.type === 'garmentPlate');
    expect(stage.ground).toBe('stone');
  });

  it('ignores a ground the template does not offer', () => {
    const layout = resolveKeepsakeLayout(a5, plate, { options: { background: 'neon' } });
    expect(layout.ground).toBe('paper');
  });

  it('refuses a template without a layout for the shape', () => {
    const partial = { ...plate, layouts: { strip: plate.layouts.strip } };
    expect(() => resolveKeepsakeLayout(a5, partial)).toThrow(/not available/);
  });
});

describe('resolveSlotBox', () => {
  const trim = { x: 10, y: 10, width: 200, height: 400 };
  const canvas = { width: 220, height: 420 };

  it('maps fractions onto the trim', () => {
    expect(resolveSlotBox({ rect: [0.5, 0.25, 0.5, 0.5] }, trim, canvas, 200)).toEqual({ x: 110, y: 110, width: 100, height: 200 });
  });

  it('turns an inset into equal margins of the short side', () => {
    expect(resolveSlotBox({ rect: { inset: 0.1 } }, trim, canvas, 200)).toEqual({ x: 30, y: 30, width: 160, height: 360 });
  });

  it('fits an aspect inside the rect, anchored', () => {
    const box = resolveSlotBox({ rect: [0, 0, 1, 1], aspect: 1, anchor: 'top' }, trim, canvas, 200);
    expect(box).toEqual({ x: 10, y: 10, width: 200, height: 200 });
    expect(fitAspect({ x: 0, y: 0, width: 100, height: 50 }, 1, 'left')).toEqual({ x: 0, y: 0, width: 50, height: 50 });
  });
});

describe('resolveFontPx', () => {
  it('scales with the short side and clamps in millimetres', () => {
    expect(resolveFontPx({ size: 0.1 }, 600, 10)).toBe(60);
    expect(resolveFontPx({ size: 0.01, minMm: 2 }, 600, 10)).toBe(20);
    expect(resolveFontPx({ size: 0.1, maxMm: 3 }, 600, 10)).toBe(30);
    expect(resolveFontPx({}, 600, 10)).toBe(0);
  });
});
