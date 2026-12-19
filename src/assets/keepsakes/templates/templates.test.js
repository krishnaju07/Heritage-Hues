import { describe, expect, it } from 'vitest';
import { KEEPSAKE_FORMATS, getKeepsakeFormat } from '../formats.js';
import { KEEPSAKE_GROUND_IDS } from '../grounds.js';
import {
  KEEPSAKE_TEMPLATES,
  getKeepsakeGroundChoices,
  getKeepsakeTemplate,
  getKeepsakeTemplates,
  getTemplateLayout,
  getTemplateNeeds,
} from './index.js';

const SLOT_TYPES = new Set([
  'background', 'panel', 'printField', 'borderBand', 'frame', 'garmentPlate', 'motifAccent',
  'palette', 'rule', 'tasselHole', 'title', 'line', 'eyebrow', 'label', 'description', 'brandMark',
]);
const TEXT_TYPES = new Set(['title', 'line', 'eyebrow', 'label', 'description', 'brandMark']);
const SHAPES = ['strip', 'tall', 'portrait', 'square', 'landscape'];
const EPS = 1e-9;

describe('getKeepsakeTemplates', () => {
  it.each(KEEPSAKE_FORMATS.map((f) => f.id))('offers at least three templates for %s', (formatId) => {
    expect(getKeepsakeTemplates(formatId).length).toBeGreaterThanOrEqual(3);
  });

  it('returns nothing for an unknown format', () => {
    expect(getKeepsakeTemplates('poster')).toEqual([]);
  });

  it('looks templates up by id only', () => {
    expect(getKeepsakeTemplate('heirloom').name).toBe('Heirloom');
    expect(getKeepsakeTemplate('constructor')).toBeNull();
  });
});

describe('template layouts', () => {
  const layouts = KEEPSAKE_TEMPLATES.flatMap((t) => SHAPES.map((shape) => [t.id, shape, t.layouts[shape]]));

  it('have unique template ids and valid ground choices', () => {
    expect(new Set(KEEPSAKE_TEMPLATES.map((t) => t.id)).size).toBe(KEEPSAKE_TEMPLATES.length);
    for (const template of KEEPSAKE_TEMPLATES) {
      expect(template.grounds.length).toBeGreaterThan(0);
      for (const g of template.grounds) expect(KEEPSAKE_GROUND_IDS).toContain(g);
    }
  });

  it.each(layouts)('%s / %s starts with one background and uses known slots', (_id, _shape, slots) => {
    expect(Array.isArray(slots)).toBe(true);
    expect(slots[0].type).toBe('background');
    expect(slots.filter((s) => s.type === 'background')).toHaveLength(1);
    for (const slot of slots) expect(SLOT_TYPES.has(slot.type)).toBe(true);
    expect(slots.some((s) => s.type === 'title')).toBe(true);
    expect(slots.some((s) => s.type === 'brandMark')).toBe(true);
  });

  it.each(layouts)('%s / %s keeps every rect inside the trim', (_id, _shape, slots) => {
    for (const slot of slots.filter((s) => s.rect)) {
      if (Array.isArray(slot.rect)) {
        const [x, y, w, h] = slot.rect;
        expect(w).toBeGreaterThan(0);
        expect(h).toBeGreaterThan(0);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + w).toBeLessThanOrEqual(1 + EPS);
        expect(y + h).toBeLessThanOrEqual(1 + EPS);
      } else {
        expect(slot.rect.inset).toBeGreaterThanOrEqual(0);
        expect(slot.rect.inset).toBeLessThan(0.5);
      }
    }
  });

  it.each(layouts)('%s / %s gives text a size and grounds a valid id', (_id, _shape, slots) => {
    for (const slot of slots) {
      if (TEXT_TYPES.has(slot.type)) expect(slot.size).toBeGreaterThan(0);
      if (slot.ground) expect([...KEEPSAKE_GROUND_IDS, 'choice', 'none']).toContain(slot.ground);
      if (slot.tone && slot.tone !== 'auto') expect([...KEEPSAKE_GROUND_IDS, 'choice']).toContain(slot.tone);
      if (slot.type === 'eyebrow') expect(['season', 'season-only', 'garment', 'garment-season', 'front', 'back']).toContain(slot.content);
      if (slot.type === 'label') expect(['fabric', 'details', 'notes']).toContain(slot.content);
    }
  });
});

describe('getKeepsakeGroundChoices', () => {
  it('offers the template grounds when a slot follows the choice', () => {
    const pair = getKeepsakeTemplate('pair');
    expect(getKeepsakeGroundChoices(pair, getKeepsakeFormat('mini-print'))).toEqual(['paper', 'charcoal']);
  });

  it('offers nothing when no slot would change', () => {
    const plate = getKeepsakeTemplate('plate');
    expect(getTemplateLayout(plate, getKeepsakeFormat('story'))[0].ground).toBe('stone');
    expect(getKeepsakeGroundChoices(plate, getKeepsakeFormat('story'))).toEqual([]);
  });
});

describe('getTemplateNeeds', () => {
  it('reports only the choices a layout uses', () => {
    const bookmark = getKeepsakeFormat('bookmark');
    expect(getTemplateNeeds(getKeepsakeTemplate('heirloom'), bookmark)).toEqual({
      region: true,
      border: true,
      view: false,
      ground: true,
      tasselHole: true,
    });
    expect(getTemplateNeeds(getKeepsakeTemplate('pair'), getKeepsakeFormat('story'))).toMatchObject({ view: false, region: false, border: true });
    expect(getTemplateNeeds(getKeepsakeTemplate('plate'), getKeepsakeFormat('magnet'))).toMatchObject({ view: true, tasselHole: false });
  });
});
