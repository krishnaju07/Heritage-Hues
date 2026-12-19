import { describe, expect, it } from 'vitest';
import { getGarment } from '@/assets/garments';
import { getKeepsakeFormat, getKeepsakeTemplate } from '@/assets/keepsakes';
import { createResolvers } from '@/engine/motif';
import { createProject, createPrintLayer } from '@/model';
import {
  derivePalette,
  eyebrowText,
  isShowingBorder,
  pickBorderSlot,
  pickPrintRegion,
  pickSignatureMotif,
  resolveKeepsakeContent,
} from './content.js';
import { planKeepsakeAssets } from './assets.js';
import { resolveKeepsakeLayout } from './layout.js';
import { normalizeKeepsakeRequest } from './request.js';

const garment = getGarment('kurta');
const resolvers = createResolvers();
const regionIds = garment.regions.map((r) => r.id);
const slotIds = garment.borders.map((b) => b.id);

/** A kurta whose only print sits on its second region and whose only border is its last slot. */
function designedKurta() {
  const base = createProject({ garmentId: 'kurta', name: 'Indigo Morning' });
  const regions = Object.fromEntries(Object.entries(base.regions).map(([id, style]) => [id, { ...style, prints: [] }]));
  const borders = Object.fromEntries(Object.entries(base.borders).map(([id, style]) => [id, { ...style, visible: false }]));
  const printed = regionIds[1];
  regions[printed] = {
    ...regions[printed],
    color: '#2b3a67',
    prints: [createPrintLayer({ source: { kind: 'motif', motifId: 'ajrakh-eight-point-star' }, repeat: 'half-drop' })],
  };
  const edged = slotIds[slotIds.length - 1];
  borders[edged] = { ...base.borders[edged], visible: true };
  return { project: { ...base, regions, borders, palette: ['#2B3A67', '#c9a15a', 'nope'] }, printed, edged };
}

describe('slot content resolution', () => {
  it('fills swatches from the first region that carries a visible print', () => {
    const { project, printed } = designedKurta();
    expect(pickPrintRegion(project, garment)).toBe(printed);
  });

  it('honours a chosen region, even a plain one, when it is visible', () => {
    const { project } = designedKurta();
    expect(pickPrintRegion(project, garment, regionIds[0])).toBe(regionIds[0]);
    const hidden = { ...project, regions: { ...project.regions, [regionIds[0]]: { ...project.regions[regionIds[0]], visible: false } } };
    expect(pickPrintRegion(hidden, garment, regionIds[0])).not.toBe(regionIds[0]);
  });

  it('falls back to a plain dyed region when nothing is printed', () => {
    const { project } = designedKurta();
    const plain = { ...project, regions: Object.fromEntries(Object.entries(project.regions).map(([id, s]) => [id, { ...s, prints: [] }])) };
    expect(pickPrintRegion(plain, garment)).toBe(regionIds[0]);
  });

  it('edges the card with a visible border, preferring the chosen one', () => {
    const { project, edged } = designedKurta();
    expect(pickBorderSlot(project, garment)).toBe(edged);
    expect(pickBorderSlot(project, garment, slotIds[0])).toBe(edged);
    const none = { ...project, borders: { ...project.borders, [edged]: { ...project.borders[edged], visible: false } } };
    expect(pickBorderSlot(none, garment)).toBeNull();
    expect(isShowingBorder(null)).toBe(false);
  });

  it('takes the signature motif from the main print', () => {
    const { project, printed } = designedKurta();
    expect(pickSignatureMotif(project, printed, null).source).toEqual({ kind: 'motif', motifId: 'ajrakh-eight-point-star' });
    expect(pickSignatureMotif({ ...project, regions: {} }, null, null)).toBeNull();
  });

  it('derives FABRIC / DETAILS words and a clean palette', () => {
    const { project } = designedKurta();
    const content = resolveKeepsakeContent({ project, garment, resolvers });
    expect(content.title).toBe('Indigo Morning');
    expect(content.details).toMatch(/half-drop/);
    expect(content.fabric).toMatch(/Ajrakh print/);
    expect(content.description.length).toBeGreaterThan(0);
    expect(derivePalette(project, garment)[0]).toBe('#2b3a67');
    expect(derivePalette(project, garment)).not.toContain('nope');
  });

  it('prefers the look details written by the person and their own title', () => {
    const { project } = designedKurta();
    const look = { ...project.look, fabric: 'Hand-block printed silk', details: 'Wrap bodice', season: 'festive', description: 'A study.' };
    const content = resolveKeepsakeContent({ project: { ...project, look }, garment, text: { title: 'For Amma' }, resolvers });
    expect(content).toMatchObject({ title: 'For Amma', fabric: 'Hand-block printed silk', details: 'Wrap bodice', description: 'A study.' });
    expect(content.season).toBe('Festive / Occasionwear');
    expect(eyebrowText('garment-season', content)).toBe(`${garment.name} · Festive / Occasionwear`);
    expect(eyebrowText('season', { ...content, season: null })).toBe(garment.name);
    expect(eyebrowText('season-only', { ...content, season: null })).toBe('');
    expect(eyebrowText('front', content)).toBe('Front');
  });
});

describe('planKeepsakeAssets', () => {
  it('asks for prints, borders, garment views and the motif the layout draws', () => {
    const { project } = designedKurta();
    const req = normalizeKeepsakeRequest({ format: 'mini-print', template: 'archive', project });
    const layout = resolveKeepsakeLayout(getKeepsakeFormat('mini-print'), getKeepsakeTemplate('archive'), { width: 600, height: 840 });
    const plan = planKeepsakeAssets(layout, resolveKeepsakeContent({ ...req, resolvers }), req);
    expect(plan.prints.size).toBe(1);
    expect(plan.garments.size).toBe(0);
    expect(plan.motifPx).toBeGreaterThan(0);
  });

  it('plans both garment views for the Pair template within the render-scale bounds', () => {
    const { project } = designedKurta();
    const req = normalizeKeepsakeRequest({ format: 'postcard', template: 'pair', project });
    const layout = resolveKeepsakeLayout(req.format, req.template, {});
    const plan = planKeepsakeAssets(layout, resolveKeepsakeContent({ ...req, resolvers }), req);
    expect([...plan.garments.keys()].sort()).toEqual(['back', 'front']);
    for (const scale of plan.garments.values()) {
      expect(scale).toBeGreaterThanOrEqual(0.1);
      expect(scale).toBeLessThanOrEqual(4);
    }
  });
});
