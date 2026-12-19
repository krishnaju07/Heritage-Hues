import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DOOR_MARK } from '@/assets/brand/doorMark.js';
import { getSampleLook } from '@/assets/lookbook';
import { BRAND } from '@/config/brand.js';
import { INK_DARK, INK_LIGHT } from '@/engine/color';
import { createMockCanvas, installMockCanvas } from '@/engine/garment/mockCanvas.fixture.js';
import { createProjectFromSampleLook } from '@/model';
import { chooseSignatureInk, normalizeSignature, paintSignatureLine, SIGNATURE_TEXT_LIMIT } from './signature.js';

const SIGNATURE = { text: BRAND.keepsakeSignature, mark: DOOR_MARK };

let mock;
beforeAll(() => {
  mock = installMockCanvas();
});
afterAll(() => mock.restore());

describe('normalizeSignature', () => {
  it('sanitises the text: control characters out, whitespace collapsed, length capped', () => {
    expect(normalizeSignature({ text: '  The inspiration\u0007 is ours.\n\tThe expression   is yours. ' }).text).toBe('The inspiration is ours. The expression is yours.');
    expect(normalizeSignature({ text: 'x'.repeat(500) }).text).toHaveLength(SIGNATURE_TEXT_LIMIT);
    expect(normalizeSignature({ text: '   ' })).toBeNull();
    expect(normalizeSignature(null)).toBeNull();
    expect(normalizeSignature({ text: 42 })).toBeNull();
  });

  it('keeps a well-formed door mark, drops a malformed one, and is idempotent', () => {
    const signature = normalizeSignature(SIGNATURE);
    expect(signature.mark.viewBox).toEqual({ minX: 0, minY: 0, width: 454, height: 444 });
    expect(signature.mark.colors).toEqual({ frame: '#2f2c27', door: '#b05c37' });
    expect(normalizeSignature(signature)).toEqual(signature);
    expect(normalizeSignature({ text: 'Hi', mark: { ...DOOR_MARK, door: 'M0 0 <script>' } }).mark).toBeNull();
    expect(normalizeSignature({ text: 'Hi', mark: { ...DOOR_MARK, viewBox: '0 0 0 10' } }).mark).toBeNull();
  });
});

describe('chooseSignatureInk', () => {
  const field = (pixel, count = 400) => {
    const data = new Uint8ClampedArray(count * 4 * 4);
    for (let i = 0; i < data.length; i += 4) data.set(pixel(i / 4), i);
    return data;
  };
  it('inks light fields charcoal and dark fields ivory, without a pill when the field is calm', () => {
    expect(chooseSignatureInk(field(() => [246, 240, 228, 255]))).toEqual({ ink: INK_DARK, pill: null });
    expect(chooseSignatureInk(field(() => [24, 22, 30, 255]))).toEqual({ ink: INK_LIGHT, pill: null });
  });
  it('asks for a pill when part of a busy field would swallow the ink', () => {
    const striped = field((i) => (i % 3 === 0 ? [20, 20, 20, 255] : [240, 236, 226, 255]));
    expect(chooseSignatureInk(striped)).toEqual({ ink: INK_DARK, pill: INK_LIGHT });
  });
});

describe('paintSignatureLine', () => {
  it('draws the door mark then the italic line, shrunk to the band', () => {
    const canvas = createMockCanvas(600, 100);
    const ctx = canvas.getContext('2d');
    // Glyphs 0.5 em wide, so shrinking the size shrinks the line (the shared mock ignores the font size).
    ctx.measureText = function measure(text) {
      return { width: String(text).length * Number(/([\d.]+)px/.exec(this.font)?.[1] ?? 10) * 0.5 };
    };
    const drawn = paintSignatureLine(ctx, normalizeSignature(SIGNATURE), { x: 20, y: 20, width: 300, height: 40 }, { px: 20, ink: INK_DARK });
    const text = ctx.calls.find((c) => c.name === 'fillText');
    expect(text.args[0]).toBe(BRAND.keepsakeSignature);
    expect(ctx.calls.filter((c) => c.name === 'fill').length).toBeGreaterThanOrEqual(3); // frame, threshold, door
    expect(drawn.width).toBeLessThanOrEqual(300);
    expect(drawn.x).toBeGreaterThanOrEqual(20);
  });
});

describe('keepsake signature', () => {
  const request = (extra = {}) => ({
    format: 'postcard',
    template: 'archive',
    project: { ...createProjectFromSampleLook(getSampleLook('01')), id: 'prj_sign0001' },
    text: { line: 'Designed by Asha' },
    ...extra,
  });
  const texts = (canvas) => canvas.getContext('2d').calls.filter((c) => c.name === 'fillText').map((c) => c.args[0]);

  it('carries the signature in the brand slot on digital and print keepsakes', async () => {
    const { renderKeepsake } = await import('@/engine/keepsake');
    for (const tier of ['digital', 'print']) {
      const canvas = createMockCanvas(tier === 'print' ? 1871 : 1800, tier === 'print' ? 1271 : 1200);
      renderKeepsake(canvas.getContext('2d'), request({ tier, signature: { text: ` ${BRAND.keepsakeSignature}\u0000`, mark: DOOR_MARK } }));
      expect(texts(canvas), tier).toContain(BRAND.keepsakeSignature);
    }
  }, 30_000);

  it('draws no signature when none is given (print keeps no brand slot)', async () => {
    const { renderKeepsake } = await import('@/engine/keepsake');
    const digital = createMockCanvas(1800, 1200);
    renderKeepsake(digital.getContext('2d'), request());
    expect(texts(digital).join(' ')).not.toContain('The inspiration');
    expect(texts(digital).join(' ')).toContain(BRAND.product);
    const print = createMockCanvas(1871, 1271);
    renderKeepsake(print.getContext('2d'), request({ tier: 'print' }));
    expect(texts(print).join(' ')).not.toContain('The inspiration');
  }, 30_000);
});
