import { describe, expect, it } from 'vitest';
import { CAPS, LIMITS } from '@/constants';
import {
  BORDER_LENGTH,
  buildExportRequest,
  buildPresentationRequest,
  createDesignOptions,
  estimateDesignOutput,
  getTargetAvailability,
  normalizeDesignOptions,
  previewScaleFor,
  resolveDesignFileBase,
  usesResolution,
  validateDesignOptions,
} from './designRequests.js';
import { listBorderSlots, listPlacedMotifs, listPrintRegions } from './projectOptions.js';
import { describeSource, LIBRARY_MOTIFS, makeGarment, makeProject } from './testFixtures.js';

function makeContext(projectOverrides, extra = {}) {
  const project = makeProject(projectOverrides);
  const garment = makeGarment();
  return {
    project,
    garment,
    editorView: 'front',
    regions: listPrintRegions(project, garment, describeSource),
    slots: listBorderSlots(project, garment),
    placedMotifs: listPlacedMotifs(project),
    libraryMotifs: LIBRARY_MOTIFS,
    collection: null,
    ...extra,
  };
}

describe('getTargetAvailability', () => {
  it('offers every target for a project with prints, borders and motifs', () => {
    const availability = getTargetAvailability(makeContext());
    expect(Object.values(availability).every((entry) => entry.available)).toBe(true);
  });

  it('explains why pattern tiles and borders are unavailable on a plain project', () => {
    const plain = makeContext({
      regions: { 'front-body': { prints: [] } },
      borders: { 'bottom-border': { visible: false } },
    });
    const availability = getTargetAvailability(plain);
    expect(availability['pattern-tile']).toEqual({ available: false, reason: expect.stringMatching(/print/i) });
    expect(availability.border).toEqual({ available: false, reason: expect.stringMatching(/border/i) });
    expect(availability.canvas.available).toBe(true);
  });
});

describe('normalizeDesignOptions', () => {
  const context = makeContext();

  it('creates sensible defaults from the editor view', () => {
    const options = createDesignOptions({ ...context, editorView: 'back' });
    expect(options).toMatchObject({
      target: 'canvas',
      viewId: 'back',
      scale: LIMITS.exportScale.default,
      transparent: false,
      regionId: 'front-body',
      layerIndex: 0,
      slotId: 'bottom-border',
      motif: { kind: 'placed', instanceId: 'mtf_two' },
      tilePixels: LIMITS.tilePixels.default,
      borderLength: BORDER_LENGTH.default,
    });
  });

  it('clamps and snaps numbers to the shared limits', () => {
    const options = normalizeDesignOptions(
      { target: 'pattern-tile', scale: 9, tilePixels: 5000, borderLength: 10, motifPixels: 300.4 },
      context,
    );
    expect(options.scale).toBe(LIMITS.exportScale.max);
    expect(options.tilePixels).toBe(LIMITS.tilePixels.max);
    expect(options.borderLength).toBe(BORDER_LENGTH.min);
    expect(options.motifPixels % LIMITS.tilePixels.step).toBe(0);
  });

  it('treats non-numeric input as the default instead of NaN', () => {
    const options = normalizeDesignOptions({ target: 'canvas', scale: 'abc', tilePixels: undefined }, context);
    expect(options.scale).toBe(LIMITS.exportScale.default);
    expect(options.tilePixels).toBe(LIMITS.tilePixels.default);
  });

  it('falls back to the canvas for unknown or unavailable targets', () => {
    expect(normalizeDesignOptions({ target: 'svg' }, context).target).toBe('canvas');
    const plain = makeContext({ regions: {} });
    expect(normalizeDesignOptions({ target: 'pattern-tile' }, plain).target).toBe('canvas');
  });

  it('only allows the "both" view on the full canvas', () => {
    expect(normalizeDesignOptions({ target: 'canvas', viewId: 'both' }, context).viewId).toBe('both');
    expect(normalizeDesignOptions({ target: 'garment', viewId: 'both' }, context).viewId).toBe('front');
  });

  it('forces transparency where it always or never applies', () => {
    expect(normalizeDesignOptions({ target: 'garment', transparent: false }, context).transparent).toBe(true);
    expect(normalizeDesignOptions({ target: 'motif', transparent: false }, context).transparent).toBe(true);
    expect(normalizeDesignOptions({ target: 'presentation', transparent: true }, context).transparent).toBe(false);
    expect(normalizeDesignOptions({ target: 'canvas', transparent: 'yes' }, context).transparent).toBe(false);
  });

  it('repairs references to regions, layers, slots and motifs that do not exist', () => {
    const options = normalizeDesignOptions(
      { target: 'pattern-tile', regionId: 'nope', layerIndex: 7, slotId: 'nope', motif: { kind: 'placed', instanceId: 'mtf_gone' } },
      context,
    );
    expect(options.regionId).toBe('front-body');
    expect(options.layerIndex).toBe(1);
    expect(options.slotId).toBe('bottom-border');
    expect(options.motif).toEqual({ kind: 'placed', instanceId: 'mtf_two' });
  });

  it('keeps a valid library motif choice and repairs an unknown one', () => {
    expect(normalizeDesignOptions({ motif: { kind: 'library', motifId: 'paisley-buta' } }, context).motif).toEqual({
      kind: 'library',
      motifId: 'paisley-buta',
    });
    expect(normalizeDesignOptions({ motif: { kind: 'library', motifId: 'x' } }, context).motif).toEqual({
      kind: 'library',
      motifId: 'ajrakh-rosette',
    });
  });
});

describe('estimateDesignOutput and validation', () => {
  const context = makeContext();

  it('computes canvas sizes from the artboard and resolution', () => {
    const front = normalizeDesignOptions({ target: 'canvas', viewId: 'front', scale: 2 }, context);
    expect(estimateDesignOutput(front, context)).toMatchObject({ width: 2400, height: 3000, count: 1 });
    const both = normalizeDesignOptions({ target: 'canvas', viewId: 'both', scale: 1 }, context);
    expect(estimateDesignOutput(both, context)).toMatchObject({ width: 2400, height: 1500 });
  });

  it('uses the border band width and strip length', () => {
    const options = normalizeDesignOptions({ target: 'border', scale: 2, borderLength: 1000 }, context);
    expect(estimateDesignOutput(options, context)).toMatchObject({ width: 2000, height: 120 });
  });

  it('sizes placed motifs by their size on the garment × resolution', () => {
    const options = normalizeDesignOptions({ target: 'motif', motif: { kind: 'placed', instanceId: 'mtf_one' }, scale: 3 }, context);
    expect(estimateDesignOutput(options, context)).toMatchObject({ width: 600, height: 300 });
    expect(usesResolution(options)).toBe(true);
  });

  it('keeps a library motif proportion on the long side', () => {
    const options = normalizeDesignOptions({ target: 'motif', motif: { kind: 'library', motifId: 'paisley-buta' }, motifPixels: 1024 }, context);
    expect(estimateDesignOutput(options, context)).toMatchObject({ width: 614, height: 1024 });
    expect(usesResolution(options)).toBe(false);
  });

  it('counts a cover plus one sheet per look for collections, one sheet when unfiled', () => {
    const options = normalizeDesignOptions({ target: 'presentation', scale: 1 }, context);
    expect(estimateDesignOutput(options, context).count).toBe(1);
    const filed = { ...context, collection: { id: 'col_x', name: 'Monsoon', lookCount: 4 } };
    expect(estimateDesignOutput(options, filed)).toMatchObject({ width: 1920, height: 1080, count: 5 });
  });

  it('blocks exports above the pixel budget with an actionable message', () => {
    const options = normalizeDesignOptions({ target: 'canvas', viewId: 'both', scale: 4 }, context);
    const pixels = 9600 * 6000;
    expect(pixels).toBeGreaterThan(CAPS.maxExportPixels);
    const result = validateDesignOptions(options, context);
    expect(result.ok).toBe(false);
    expect(result.issues[0]).toMatchObject({ field: 'size', message: expect.stringMatching(/lower resolution/i) });
    expect(validateDesignOptions({ ...options, scale: 2 }, context).ok).toBe(true);
  });
});

describe('buildExportRequest', () => {
  const context = makeContext();

  it('builds a canvas request with the document and garment', () => {
    const options = normalizeDesignOptions({ target: 'canvas', viewId: 'both', scale: 2, transparent: true }, context);
    expect(buildExportRequest(options, context)).toEqual({
      target: 'canvas',
      project: context.project,
      garment: context.garment,
      viewId: 'both',
      scale: 2,
      transparent: true,
    });
  });

  it('adds region, layer and tile size for pattern tiles only', () => {
    const options = normalizeDesignOptions({ target: 'pattern-tile', regionId: 'back-body', tilePixels: 512 }, context);
    const request = buildExportRequest(options, context);
    expect(request).toMatchObject({ target: 'pattern-tile', regionId: 'back-body', layerIndex: 0, tilePixels: 512 });
    expect(request).not.toHaveProperty('slotId');
  });

  it('adds slot and strip length for borders', () => {
    const options = normalizeDesignOptions({ target: 'border', borderLength: 1500 }, context);
    expect(buildExportRequest(options, context)).toMatchObject({ target: 'border', slotId: 'bottom-border', borderLength: 1500 });
  });

  it('points motif requests at the instance (and its view) or a library source', () => {
    const placed = normalizeDesignOptions({ target: 'motif', motif: { kind: 'placed', instanceId: 'mtf_one' }, scale: 2 }, context);
    const placedRequest = buildExportRequest(placed, { ...context, editorView: 'back' });
    expect(placedRequest).toMatchObject({ instanceId: 'mtf_one', viewId: 'front', scale: 2, transparent: true });
    expect(placedRequest).not.toHaveProperty('pixelSize');
    const library = normalizeDesignOptions({ target: 'motif', motif: { kind: 'library', motifId: 'paisley-buta' }, motifPixels: 768 }, context);
    const request = buildExportRequest(library, context);
    expect(request).toMatchObject({ source: { kind: 'motif', motifId: 'paisley-buta' }, colors: {}, pixelSize: 768 });
    expect(request).not.toHaveProperty('instanceId');
  });

  it('refuses presentations, which have their own request', () => {
    const options = normalizeDesignOptions({ target: 'presentation' }, context);
    expect(() => buildExportRequest(options, context)).toThrow(TypeError);
    expect(buildPresentationRequest(options, { collection: null, looks: [] })).toEqual({ collection: null, looks: [], scale: 2 });
  });
});

describe('previewScaleFor', () => {
  const context = makeContext();

  it('previews at 1× except small placed motifs, which render larger to stay sharp', () => {
    expect(previewScaleFor(normalizeDesignOptions({ target: 'canvas' }, context), context)).toBe(1);
    const lotus = normalizeDesignOptions({ target: 'motif', motif: { kind: 'placed', instanceId: 'mtf_one' } }, context);
    expect(previewScaleFor(lotus, context)).toBe(4);
    const library = normalizeDesignOptions({ target: 'motif', motif: { kind: 'library', motifId: 'ajrakh-rosette' } }, context);
    expect(previewScaleFor(library, context)).toBe(1);
  });
});

describe('resolveDesignFileBase', () => {
  const context = makeContext();

  it('uses the generated name until the person edits it', () => {
    const options = normalizeDesignOptions({ target: 'canvas', viewId: 'front', scale: 2 }, context);
    expect(resolveDesignFileBase(options, context)).toBe('indigo-kurta-front-2x');
    expect(resolveDesignFileBase({ ...options, fileName: 'My Look!.png', fileNameTouched: true }, context)).toBe('my-look');
  });

  it('falls back to the generated name when an edited name is blank', () => {
    const options = normalizeDesignOptions({ target: 'border', scale: 1 }, context);
    expect(resolveDesignFileBase({ ...options, fileName: '   ', fileNameTouched: true }, context)).toBe(
      'indigo-kurta-bottom-border-1x',
    );
  });
});
