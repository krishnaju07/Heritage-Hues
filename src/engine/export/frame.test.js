import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DOOR_MARK } from '@/assets/brand/doorMark.js';
import { KEEPSAKE_FORMATS, MM_PER_INCH } from '@/assets/keepsakes';
import { BRAND } from '@/config/brand.js';
import { ARTBOARD } from '@/constants';
import { fixtureGarment, fixtureProject, motifImage } from '@/engine/garment/garment.fixture.js';
import { installMockCanvas } from '@/engine/garment/mockCanvas.fixture.js';

vi.mock('@/engine/motif', async (importOriginal) => ({
  ...(await importOriginal()),
  loadSourceImage: vi.fn(async () => ({ ...motifImage, width: 64, height: 64 })),
}));

const { exportFrame, planFrameExport, planFrameSignature, validateFrameRequest } = await import('./frame.js');

let mock;
beforeAll(() => {
  mock = installMockCanvas();
});
afterAll(() => mock.restore());

/**
 * The frame rectangle of a format: its aspect, as large as fits 90 % of the artboard, centred. Paper
 * formats use their trim aspect for print and their digital pixels' aspect (A4/A5 differ slightly).
 */
function boundsFor(format, tier = 'digital') {
  const aspect = tier === 'print' ? format.widthMm / format.heightMm : format.digital.width / format.digital.height;
  const maxW = ARTBOARD.width * 0.9;
  const maxH = ARTBOARD.height * 0.9;
  const width = aspect > maxW / maxH ? maxW : maxH * aspect;
  const height = width / aspect;
  return { x: (ARTBOARD.width - width) / 2, y: (ARTBOARD.height - height) / 2, width, height };
}

const frameOf = (format, extra = {}, tier = 'digital') => ({ ...fixtureGarment, id: `frame-${format.id}`, kind: 'frame', keepsakeFormatId: format.id, bounds: boundsFor(format, tier), ...extra });

describe('planFrameExport', () => {
  it('maps the frame rectangle exactly onto the digital pixels of every format', () => {
    for (const format of KEEPSAKE_FORMATS) {
      const bounds = boundsFor(format);
      const plan = planFrameExport(bounds, format, 'digital');
      expect([plan.width, plan.height]).toEqual([format.digital.width, format.digital.height]);
      expect(plan.field.x).toBeCloseTo(bounds.x, 6);
      expect(plan.field.y).toBeCloseTo(bounds.y, 6);
      expect(plan.field.width).toBeCloseTo(bounds.width, 6);
      expect(plan.field.height).toBeCloseTo(bounds.height, 6);
      expect(Number.isInteger(plan.source.x) && Number.isInteger(plan.source.y)).toBe(true);
      expect(plan.render).toEqual({ width: Math.round(ARTBOARD.width * plan.scale), height: Math.round(ARTBOARD.height * plan.scale) });
    }
  });

  it('grows the field by 3 mm of bleed on every side for print, at 300 dpi', () => {
    for (const format of KEEPSAKE_FORMATS.filter((f) => f.print)) {
      const bounds = boundsFor(format, 'print');
      const plan = planFrameExport(bounds, format, 'print');
      expect([plan.width, plan.height]).toEqual([format.print.width, format.print.height]);
      // 300 dpi across the trim.
      expect(plan.scale * bounds.width).toBeCloseTo((format.widthMm / MM_PER_INCH) * 300, 6);
      const bleedUnits = (format.bleedMm * bounds.width) / format.widthMm;
      expect(Math.abs(plan.field.x - (bounds.x - bleedUnits)) * plan.scale).toBeLessThan(1);
      expect(Math.abs(plan.field.width - (bounds.width + 2 * bleedUnits)) * plan.scale).toBeLessThan(1);
      expect(Math.abs(plan.field.height - (bounds.height + 2 * bleedUnits)) * plan.scale).toBeLessThan(1);
      expect(plan.bleedPx).toBeCloseTo((format.bleedMm / MM_PER_INCH) * 300, 0);
    }
  });

  it('uses the largest centred rectangle of the format inside bounds of another aspect', () => {
    const format = KEEPSAKE_FORMATS.find((f) => f.id === 'magnet');
    const bounds = { x: 100, y: 200, width: 800, height: 400 };
    const plan = planFrameExport(bounds, format, 'digital');
    expect(plan.field.width).toBeCloseTo(400, 6);
    expect(plan.field.height).toBeCloseTo(400, 6);
    expect(plan.field.x + plan.field.width / 2).toBeCloseTo(500, 6);
    expect(plan.field.y + plan.field.height / 2).toBeCloseTo(400, 6);
  });
});

describe('validateFrameRequest', () => {
  const format = KEEPSAKE_FORMATS[0];
  const project = fixtureProject();
  it('refuses garments that are not frames, frames without bounds, unknown formats and print-less formats', () => {
    const invalid = expect.objectContaining({ code: 'export/invalid-request' });
    expect(() => validateFrameRequest({ project, garment: fixtureGarment, formatId: format.id })).toThrow(invalid);
    expect(() => validateFrameRequest({ project, garment: frameOf(format, { bounds: null }) })).toThrow(invalid);
    expect(() => validateFrameRequest({ project, garment: frameOf(format, { bounds: { x: 0, y: 0, width: 0, height: 10 } }) })).toThrow(invalid);
    expect(() => validateFrameRequest({ project, garment: frameOf(format), formatId: 'billboard' })).toThrow(invalid);
    const wallpaper = KEEPSAKE_FORMATS.find((f) => f.id === 'wallpaper');
    expect(() => validateFrameRequest({ project, garment: frameOf(wallpaper), tier: 'print' })).toThrow(invalid);
    expect(() => validateFrameRequest({ project, garment: frameOf(format), tier: 'poster' })).toThrow(invalid);
  });

  it('defaults the format to the frame own keepsake format', () => {
    expect(validateFrameRequest({ project, garment: frameOf(format) }).format.id).toBe(format.id);
  });
});

describe('exportFrame', () => {
  it('outputs exactly the digital pixel size of every format, cropped from the render', async () => {
    for (const format of KEEPSAKE_FORMATS) {
      const garment = frameOf(format);
      const result = await exportFrame({ project: fixtureProject(), garment, formatId: format.id }, { resolvers: {} });
      expect([result.width, result.height], format.id).toEqual([format.digital.width, format.digital.height]);
      expect(result.blob.type).toBe('image/png');
      expect(result.pdf).toBeUndefined();
      expect(result.fileName).toBe(`fixture-look-${format.id}.png`);
      const plan = planFrameExport(garment.bounds, format, 'digital');
      const output = mock.canvases.findLast((c) => c.context?.calls.some((call) => call.name === 'drawImage' && call.args[5] === 0 && call.args[7] === format.digital.width));
      const crop = output.context.calls.find((call) => call.name === 'drawImage');
      expect(crop.args.slice(1)).toEqual([plan.source.x, plan.source.y, plan.width, plan.height, 0, 0, plan.width, plan.height]);
      expect(crop.args[0].width).toBe(1); // the full render was released after the crop
    }
  });

  it('outputs the 300 dpi print size with bleed, plus a PDF, for every paper format', async () => {
    for (const format of KEEPSAKE_FORMATS.filter((f) => f.print)) {
      const result = await exportFrame({ project: fixtureProject(), garment: frameOf(format, {}, 'print'), tier: 'print' }, { resolvers: {} });
      expect([result.width, result.height], format.id).toEqual([format.print.width, format.print.height]);
      expect(result.pdf.type).toBe('application/pdf');
      expect(result.fileName).toBe(`fixture-look-${format.id}-print.png`);
      expect(result.pdfFileName).toBe(`fixture-look-${format.id}-print.pdf`);
    }
  });

  it('reports every step once, in order, up to the total', async () => {
    const steps = [];
    const format = KEEPSAKE_FORMATS.find((f) => f.id === 'postcard');
    await exportFrame({ project: fixtureProject(), garment: frameOf(format, {}, 'print'), tier: 'print' }, { resolvers: {}, onProgress: (p) => steps.push(p) });
    expect(steps.map((s) => s.step)).toEqual(steps.map((_, i) => i + 1));
    expect(steps.at(-1).step).toBe(steps[0].total);
    expect(steps.some((s) => s.label.startsWith('Frame: printing'))).toBe(true);
  });

  it('stops with export/aborted when cancelled mid-render, reporting nothing after', async () => {
    const controller = new AbortController();
    const steps = [];
    const format = KEEPSAKE_FORMATS.find((f) => f.id === 'bookmark');
    const onProgress = (p) => {
      steps.push(p);
      if (p.label.startsWith('Frame: printing')) controller.abort();
    };
    await expect(exportFrame({ project: fixtureProject(), garment: frameOf(format) }, { resolvers: {}, onProgress, signal: controller.signal })).rejects.toMatchObject({
      code: 'export/aborted',
    });
    expect(steps.at(-1).label.startsWith('Frame: printing')).toBe(true);
    expect(steps.at(-1).step).toBeLessThan(steps[0].total);
  });
});

describe('exportFrame signature', () => {
  /** Text drawn on canvases created since `from` (the output canvas is released after encoding). */
  const textSince = (from) => mock.canvases.slice(from).flatMap((c) => c.context?.calls.filter((call) => call.name === 'fillText') ?? []);

  it('signs the foot of the frame inside the safe area when a signature is given', async () => {
    for (const [id, tier] of [['bookmark', 'digital'], ['wallpaper', 'digital'], ['postcard', 'print']]) {
      const format = KEEPSAKE_FORMATS.find((f) => f.id === id);
      const steps = [];
      const from = mock.canvases.length;
      await exportFrame(
        { project: fixtureProject(), garment: frameOf(format, {}, tier), tier, signature: { text: `${BRAND.keepsakeSignature}\u0007 `, mark: DOOR_MARK } },
        { resolvers: {}, onProgress: (p) => steps.push(p.label) },
      );
      expect(steps).toContain('Signing the frame');
      const [line] = textSince(from);
      expect(line.args[0], id).toBe(BRAND.keepsakeSignature);
      const plan = planFrameExport(frameOf(format, {}, tier).bounds, format, tier);
      const { band, px } = planFrameSignature(plan);
      expect(band.y + band.height).toBeLessThan(plan.height - plan.bleedPx);
      expect(band.x).toBeGreaterThan(plan.bleedPx);
      expect(band.height / (plan.height - 2 * plan.bleedPx)).toBeLessThan(0.08);
      expect(px).toBeGreaterThanOrEqual(9);
      expect(line.args[2]).toBeGreaterThan(band.y);
      expect(line.args[2]).toBeLessThan(band.y + band.height);
    }
  });

  it('draws nothing extra without a signature', async () => {
    const format = KEEPSAKE_FORMATS.find((f) => f.id === 'magnet');
    const from = mock.canvases.length;
    await exportFrame({ project: fixtureProject(), garment: frameOf(format) }, { resolvers: {} });
    expect(textSince(from)).toEqual([]);
  });

  it('sizes the line from the short side of the frame', () => {
    const plan = (id) => {
      const format = KEEPSAKE_FORMATS.find((f) => f.id === id);
      return planFrameSignature(planFrameExport(boundsFor(format), format));
    };
    expect(plan('bookmark').px).toBeCloseTo(600 * 0.026, 6);
    expect(plan('wallpaper').px).toBeCloseTo(1290 * 0.026, 6);
    expect(plan('bookmark').markSize).toBeCloseTo(600 * 0.035, 6);
  });
});
