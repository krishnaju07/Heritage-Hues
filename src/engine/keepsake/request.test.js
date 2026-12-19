import { describe, expect, it } from 'vitest';
import { getGarment } from '@/assets/garments';
import { AppError } from '@/utils';
import { buildKeepsakeFileName, normalizeKeepsakeRequest, normalizeKeepsakeText } from './request.js';

const kurta = getGarment('kurta');
const regionId = kurta.regions[0].id;
const slotId = kurta.borders[0].id;

/** Minimal renderable project (the model's own factories are covered by its tests). */
const project = {
  id: 'prj_test000001',
  name: 'Indigo Morning',
  garmentId: 'kurta',
  regions: { [regionId]: { visible: true, color: '#2b3a67', opacity: 1, prints: [] } },
  borders: { [slotId]: { visible: true, width: 56, background: null, opacity: 1, layers: [], lines: {} } },
  motifs: { front: [], back: [] },
  look: { description: '', fabric: '', details: '', season: null, notes: '' },
  palette: [],
};

const base = { format: 'bookmark', template: 'heirloom', project };
const codeOf = (fn) => {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    return error.code;
  }
  return null;
};

describe('normalizeKeepsakeRequest', () => {
  it('resolves ids to definitions with defaults', () => {
    const req = normalizeKeepsakeRequest(base);
    expect(req.format.id).toBe('bookmark');
    expect(req.template.id).toBe('heirloom');
    expect(req.garment.id).toBe('kurta');
    expect(req.tier).toBe('digital');
    expect(req.text).toEqual({ title: '', line: '' });
    expect(req.options).toEqual({ view: 'front', regionId: null, slotId: null, background: 'paper', tasselHole: true });
  });

  it('accepts formatId / templateId and definition objects', () => {
    const req = normalizeKeepsakeRequest({ formatId: 'postcard', templateId: 'plate', project });
    expect([req.format.id, req.template.id]).toEqual(['postcard', 'plate']);
    const again = normalizeKeepsakeRequest({ ...req });
    expect([again.format.id, again.template.id]).toEqual(['postcard', 'plate']);
  });

  it('rejects unknown formats, templates and tiers', () => {
    expect(codeOf(() => normalizeKeepsakeRequest({ ...base, format: 'poster' }))).toBe('keepsake/unknown-format');
    expect(codeOf(() => normalizeKeepsakeRequest({ ...base, template: '__proto__' }))).toBe('keepsake/unknown-template');
    expect(codeOf(() => normalizeKeepsakeRequest({ ...base, tier: 'gold' }))).toBe('keepsake/invalid-tier');
    expect(codeOf(() => normalizeKeepsakeRequest(null))).toBe('keepsake/invalid-request');
  });

  it('refuses the print tier for screen-only formats', () => {
    expect(codeOf(() => normalizeKeepsakeRequest({ ...base, format: 'wallpaper', tier: 'print' }))).toBe('keepsake/print-unavailable');
    expect(normalizeKeepsakeRequest({ ...base, tier: 'print' }).tier).toBe('print');
  });

  it('rejects projects it cannot render', () => {
    expect(codeOf(() => normalizeKeepsakeRequest({ ...base, project: { garmentId: 'kurta' } }))).toBe('keepsake/invalid-project');
    expect(codeOf(() => normalizeKeepsakeRequest({ ...base, project: { ...project, garmentId: 'cape' } }))).toBe('keepsake/unknown-garment');
  });

  it('sanitises the personal text', () => {
    const req = normalizeKeepsakeRequest({ ...base, text: { title: '  Rose\u0000 Garden  ', line: `Designed by ${'A'.repeat(100)}` } });
    expect(req.text.title).toBe('Rose Garden');
    expect(req.text.line).toHaveLength(60);
    expect(normalizeKeepsakeText('nope')).toEqual({ title: '', line: '' });
  });

  it('keeps only options that fit the project, garment and template', () => {
    const good = normalizeKeepsakeRequest({ ...base, options: { view: 'back', regionId, slotId, background: 'charcoal', tasselHole: false } });
    expect(good.options).toEqual({ view: 'back', regionId, slotId, background: 'charcoal', tasselHole: false });
    const bad = normalizeKeepsakeRequest({ ...base, options: { view: 'side', regionId: 'pallu', slotId: 'constructor', background: 'neon' } });
    expect(bad.options).toEqual({ view: 'front', regionId: null, slotId: null, background: 'paper', tasselHole: true });
  });

  it('uses a supplied garment only when it matches the project', () => {
    const custom = { ...kurta, name: 'Custom kurta' };
    expect(normalizeKeepsakeRequest({ ...base, garment: custom }).garment.name).toBe('Custom kurta');
    expect(normalizeKeepsakeRequest({ ...base, garment: { id: 'saree', views: {} } }).garment.id).toBe('kurta');
  });
});

describe('buildKeepsakeFileName', () => {
  const format = { id: 'bookmark' };
  const template = { id: 'heirloom' };

  it('names files after the brand, title, format and template', () => {
    expect(buildKeepsakeFileName({ title: 'Indigo Morning!', format, template })).toBe('heritage-hues-indigo-morning-bookmark-heirloom.png');
  });

  it('marks print files and keeps the extension safe', () => {
    expect(buildKeepsakeFileName({ title: 'Rosé', format, template, tier: 'print', extension: 'pdf' })).toBe(
      'heritage-hues-rose-bookmark-heirloom-print.pdf',
    );
    expect(buildKeepsakeFileName({ title: '', format, template, extension: '../exe' })).toBe('heritage-hues-keepsake-bookmark-heirloom.png');
  });
});
