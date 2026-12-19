import { describe, expect, it } from 'vitest';
import { FEATURES } from '@/config/brand.js';
import {
  buildKeepsakeRequest,
  createKeepsakeOptions,
  formatAspect,
  formatShortSize,
  formatSizeLabel,
  getKeepsakeTiers,
  isPrintTierEnabled,
  keepsakeText,
  normalizeKeepsakeOptions,
  templateFeatures,
  templatesForFormat,
  validateKeepsakeOptions,
} from './keepsakeRequests.js';
import { listBorderSlots, listPrintRegions } from './projectOptions.js';
import { describeSource, makeGarment, makeProject } from './testFixtures.js';

const FORMATS = [
  { id: 'bookmark', name: 'Bookmark', kind: 'print', widthMm: 50.8, heightMm: 152.4, bleedMm: 3, digital: { width: 600, height: 1800 }, print: { width: 671, height: 1871 }, features: { tasselHole: true } },
  { id: 'a5-print', name: 'A5 art print', kind: 'print', widthMm: 148, heightMm: 210, bleedMm: 3, digital: { width: 1240, height: 1754 }, print: { width: 1819, height: 2551 } },
  { id: 'social-card', name: 'Social card', kind: 'digital', digital: { width: 1080, height: 1350 } },
];
const TEMPLATES = [
  { id: 'plate', name: 'Plate' },
  { id: 'swatch-strip', name: 'Swatch strip', formats: ['bookmark'] },
  { id: 'screen', name: 'Screen', formats: ['digital'] },
];

function makeContext(extra = {}) {
  const project = makeProject();
  const garment = makeGarment();
  return {
    project,
    garment,
    editorView: 'front',
    formats: FORMATS,
    templates: TEMPLATES,
    regions: listPrintRegions(project, garment, describeSource),
    slots: listBorderSlots(project, garment),
    features: { printReadyKeepsakes: false },
    getGroundChoices: (template) => (template.id === 'screen' ? [] : ['paper', 'charcoal']),
    ...extra,
  };
}

describe('print-ready gating', () => {
  it('launches with the print-ready tier switched off', () => {
    expect(FEATURES.printReadyKeepsakes).toBe(false);
    expect(isPrintTierEnabled()).toBe(false);
    expect(getKeepsakeTiers(FORMATS[0])).toEqual(['digital']);
  });

  it('offers the print tier only when the flag is on and the format has a print size', () => {
    const on = { printReadyKeepsakes: true };
    expect(getKeepsakeTiers(FORMATS[0], on)).toEqual(['digital', 'print']);
    expect(getKeepsakeTiers(FORMATS[2], on)).toEqual(['digital']);
    expect(getKeepsakeTiers(FORMATS[0], { printReadyKeepsakes: false })).toEqual(['digital']);
    expect(getKeepsakeTiers(FORMATS[0], { printReadyKeepsakes: 'true' })).toEqual(['digital']);
  });

  it('never lets a print request through while the flag is off', () => {
    const context = makeContext();
    const options = normalizeKeepsakeOptions({ formatId: 'bookmark', tier: 'print' }, context);
    expect(options.tier).toBe('digital');
    expect(() => buildKeepsakeRequest(options, context, { tier: 'print' })).toThrow(TypeError);
    const enabled = makeContext({ features: { printReadyKeepsakes: true } });
    expect(buildKeepsakeRequest(options, enabled, { tier: 'print' }).tier).toBe('print');
  });
});

describe('format helpers', () => {
  it('labels print formats physically and screen formats in pixels', () => {
    expect(formatSizeLabel(FORMATS[0])).toBe('2 × 6 in');
    expect(formatSizeLabel(FORMATS[1])).toBe('148 × 210 mm');
    expect(formatSizeLabel(FORMATS[2])).toBe('1080 × 1350 px');
  });

  it("prefers the format's own size label, keeping a compact one for cards", () => {
    const a5 = { ...FORMATS[1], sizeLabel: 'A5 · 148 × 210 mm' };
    expect(formatSizeLabel(a5)).toBe('A5 · 148 × 210 mm');
    expect(formatShortSize(a5)).toBe('148 × 210 mm');
  });

  it('reads the proportion from the digital size', () => {
    expect(formatAspect(FORMATS[2])).toBeCloseTo(0.8);
    expect(formatAspect({})).toBe(1);
  });

  it('filters templates by format id or kind', () => {
    expect(templatesForFormat(TEMPLATES, FORMATS[0]).map((t) => t.id)).toEqual(['plate', 'swatch-strip']);
    expect(templatesForFormat(TEMPLATES, FORMATS[2]).map((t) => t.id)).toEqual(['plate', 'screen']);
    expect(templatesForFormat(TEMPLATES, null)).toEqual([]);
  });
});

describe('keepsake options', () => {
  const context = makeContext();

  it('defaults to the first format, a fitting template and the project name', () => {
    expect(createKeepsakeOptions(context)).toEqual({
      formatId: 'bookmark',
      templateId: 'plate',
      groundId: 'paper',
      title: 'Indigo Kurta',
      designer: '',
      viewId: 'front',
      regionId: 'front-body',
      slotId: 'bottom-border',
      tasselHole: true,
      tier: 'digital',
    });
  });

  it('keeps a valid ground and drops grounds a layout ignores', () => {
    expect(normalizeKeepsakeOptions({ formatId: 'bookmark', groundId: 'charcoal' }, context).groundId).toBe('charcoal');
    expect(normalizeKeepsakeOptions({ formatId: 'bookmark', groundId: 'neon' }, context).groundId).toBe('paper');
    expect(normalizeKeepsakeOptions({ formatId: 'social-card', templateId: 'screen', groundId: 'charcoal' }, context).groundId).toBeNull();
  });

  it('swaps a template that does not fit the new format', () => {
    const options = normalizeKeepsakeOptions({ formatId: 'social-card', templateId: 'swatch-strip' }, context);
    expect(options.templateId).toBe('plate');
  });

  it('features any region with a print and repairs unknown or undrawn choices', () => {
    const back = normalizeKeepsakeOptions({ formatId: 'bookmark', viewId: 'back', regionId: 'front-body' }, context);
    expect(back.regionId).toBe('front-body');
    const repaired = normalizeKeepsakeOptions({ formatId: 'bookmark', regionId: 'left-sleeve', slotId: 'neckline-border' }, context);
    expect(repaired.regionId).toBe('front-body');
    expect(repaired.slotId).toBe('bottom-border');
    const plain = makeContext({ regions: [], slots: [] });
    expect(normalizeKeepsakeOptions({ formatId: 'bookmark', regionId: 'front-body' }, plain)).toMatchObject({ regionId: null, slotId: null });
  });

  it('caps text while typing and sanitises it in the request', () => {
    const options = normalizeKeepsakeOptions({ formatId: 'bookmark', title: 'x'.repeat(100), designer: '  Rupa\u0000  V  ' }, context);
    expect(options.title).toHaveLength(60);
    expect(keepsakeText(options, context.project).line).toBe('Designed by Rupa V');
    expect(keepsakeText({ title: '   ', designer: '' }, context.project)).toEqual({ title: 'Indigo Kurta', line: '' });
  });

  it('validates the format and template', () => {
    expect(validateKeepsakeOptions(createKeepsakeOptions(context), context).ok).toBe(true);
    const empty = makeContext({ formats: [], templates: [] });
    const result = validateKeepsakeOptions(createKeepsakeOptions(empty), empty);
    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.field)).toEqual(['formatId', 'templateId']);
    const printOff = validateKeepsakeOptions({ ...createKeepsakeOptions(context), tier: 'print' }, context);
    expect(printOff.issues.map((issue) => issue.field)).toEqual(['tier']);
  });
});

describe('templateFeatures', () => {
  it('reports which personal options a layout draws', () => {
    const layout = [
      { type: 'background' },
      { type: 'garmentPlate', view: 'option' },
      { type: 'title' },
      { type: 'tasselHole' },
      { type: 'frame' },
    ];
    expect(templateFeatures(layout, FORMATS[0])).toEqual({ title: true, line: false, view: true, print: false, border: true, tasselHole: true });
    expect(templateFeatures(layout, FORMATS[2]).tasselHole).toBe(false);
  });

  it('ignores garment plates pinned to one view and missing layouts', () => {
    expect(templateFeatures([{ type: 'garmentPlate', view: 'front' }, { type: 'printField' }], FORMATS[1])).toMatchObject({ view: false, print: true });
    expect(templateFeatures(null, null)).toEqual({ title: false, line: false, view: false, print: false, border: false, tasselHole: false });
  });
});

describe('buildKeepsakeRequest', () => {
  const context = makeContext();

  it('passes the chosen format, template, view, print, border and text', () => {
    const options = normalizeKeepsakeOptions({ formatId: 'a5-print', viewId: 'back', designer: 'Asha' }, context);
    const request = buildKeepsakeRequest(options, context);
    expect(request).toEqual({
      format: 'a5-print',
      template: 'plate',
      project: context.project,
      garment: context.garment,
      tier: 'digital',
      text: { title: 'Indigo Kurta', line: 'Designed by Asha' },
      options: { view: 'back', regionId: 'front-body', slotId: 'bottom-border', background: 'paper', tasselHole: false },
      fileBase: 'indigo-kurta-a5-print',
    });
  });

  it('keeps the tassel hole choice only for formats that have one', () => {
    const off = normalizeKeepsakeOptions({ formatId: 'bookmark', tasselHole: false }, context);
    expect(buildKeepsakeRequest(off, context).options.tasselHole).toBe(false);
    const on = normalizeKeepsakeOptions({ formatId: 'bookmark' }, context);
    expect(buildKeepsakeRequest(on, context).options.tasselHole).toBe(true);
  });

  it('builds requests for other formats in the pack with a fitting template', () => {
    const options = normalizeKeepsakeOptions({ formatId: 'bookmark', templateId: 'swatch-strip' }, context);
    const request = buildKeepsakeRequest(options, context, { formatId: 'social-card' });
    expect(request.format).toBe('social-card');
    expect(request.template).toBe('plate');
    expect(request.fileBase).toBe('indigo-kurta-social-card');
  });
});
