import { describe, expect, it, vi } from 'vitest';
import { CAPS, LIMITS } from '@/constants';
import { createProject } from '../factories.js';
import * as ops from '../operations.js';

vi.mock('@/assets/garments', () => import('../__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('../__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('../__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('../__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('../__fixtures__/textures.js'));

const peacock = { kind: 'motif', motifId: 'kalamkari-peacock' };
const fresh = () => createProject({ garmentId: 'kurta' });

describe('region operations', () => {
  it('updateRegion patches with structural sharing', () => {
    const project = fresh();
    const next = ops.updateRegion(project, 'collar', { color: '#ABC', opacity: 5 });
    expect(next).not.toBe(project);
    expect(next.regions.collar).toMatchObject({ color: '#aabbcc', opacity: 1 });
    expect(next.regions['front-body']).toBe(project.regions['front-body']);
    expect(next.borders).toBe(project.borders);
    expect(next.motifs).toBe(project.motifs);
    expect(project.regions.collar.color).toBe('#211c1a');
  });

  it('returns the same project for no-ops', () => {
    const project = fresh();
    expect(ops.updateRegion(project, 'collar', { color: '#211C1A' })).toBe(project);
    expect(ops.updateRegion(project, 'collar', { color: 'nope' })).toBe(project);
    expect(ops.updateRegion(project, 'yoke', { color: '#000000' })).toBe(project);
    expect(ops.updateRegion(project, '__proto__', { color: '#000000' })).toBe(project);
    expect(ops.updateRegion(project, 'collar', null)).toBe(project);
    expect(ops.updateRegion(project, 'collar', { prints: [] })).toBe(project);
    expect(ops.setRegionVisible(project, 'collar', true)).toBe(project);
  });

  it('setRegionVisible and resetRegion', () => {
    const hidden = ops.setRegionVisible(fresh(), 'collar', false);
    expect(hidden.regions.collar.visible).toBe(false);
    const reset = ops.resetRegion(hidden, 'collar');
    expect(reset.regions.collar.visible).toBe(true);
    expect(ops.resetRegion(reset, 'collar')).toBe(reset);
    expect(ops.resetRegion(reset, 'unknown')).toBe(reset);
  });

  it('copy and paste region style with fresh layer ids', () => {
    const project = fresh();
    const style = ops.copyRegionStyle(project, 'front-body');
    expect(style).toEqual(project.regions['front-body']);
    expect(style).not.toBe(project.regions['front-body']);
    const pasted = ops.pasteRegionStyle(project, 'left-sleeve', style);
    expect(pasted.regions['left-sleeve'].color).toBe('#70213f');
    expect(pasted.regions['left-sleeve'].prints[0].id).not.toBe(style.prints[0].id);
    expect(ops.pasteRegionStyle(project, 'front-body', style)).toBe(project);
    expect(ops.copyRegionStyle(project, 'nope')).toBeNull();
    expect(ops.pasteRegionStyle(project, 'collar', 'style')).toBe(project);
  });

  it('applyPrintPreset uses the preset colour and its valid layers', () => {
    const project = ops.setRegionVisible(fresh(), 'collar', false);
    const next = ops.applyPrintPreset(project, 'collar', 'archive-01');
    const collar = next.regions.collar;
    expect(collar.color).toBe('#d8735a');
    expect(collar.visible).toBe(false);
    expect(collar.prints.map((l) => l.source.motifId)).toEqual([
      'ajrakh-eight-point-star',
      'paisley-buta',
    ]);
    expect(collar.prints[0]).toMatchObject({
      repeat: 'diamond',
      size: 90,
      colors: { primary: '#f4efe6' },
    });
    expect(ops.applyPrintPreset(next, 'collar', 'archive-01')).toBe(next);
    expect(ops.applyPrintPreset(project, 'collar', 'unknown')).toBe(project);
    expect(ops.applyPrintPreset(project, 'collar', 'constructor')).toBe(project);
  });
});

describe('print layer operations', () => {
  it('add, update, duplicate, move, remove', () => {
    let project = fresh();
    project = ops.addPrintLayer(project, 'collar', {
      id: 'lyr_custom1',
      source: peacock,
      size: 40,
    });
    expect(project.regions.collar.prints).toHaveLength(1);
    expect(project.regions.collar.prints[0]).toMatchObject({ id: 'lyr_custom1', size: 40 });

    project = ops.updatePrintLayer(project, 'collar', 'lyr_custom1', {
      scatter: { density: 2 },
      colors: { ink: '#000' },
    });
    const layer = project.regions.collar.prints[0];
    expect(layer.scatter).toEqual({
      seed: 1,
      density: LIMITS.scatterDensity.max,
      jitter: 0.6,
      randomRotation: false,
    });
    expect(layer.colors).toEqual({ ink: '#000000' });

    project = ops.updatePrintLayer(project, 'collar', 'lyr_custom1', {
      colors: { ink: null, primary: '#111111' },
    });
    expect(project.regions.collar.prints[0].colors).toEqual({ primary: '#111111' });
    project = ops.updatePrintLayer(project, 'collar', 'lyr_custom1', { colors: null });
    expect(project.regions.collar.prints[0].colors).toEqual({});

    project = ops.duplicatePrintLayer(project, 'collar', 'lyr_custom1', { newId: 'lyr_copy001' });
    expect(project.regions.collar.prints.map((l) => l.id)).toEqual(['lyr_custom1', 'lyr_copy001']);
    project = ops.movePrintLayer(project, 'collar', 'lyr_copy001', 0);
    expect(project.regions.collar.prints.map((l) => l.id)).toEqual(['lyr_copy001', 'lyr_custom1']);
    project = ops.removePrintLayer(project, 'collar', 'lyr_copy001');
    expect(project.regions.collar.prints.map((l) => l.id)).toEqual(['lyr_custom1']);
  });

  it('keeps the current value for invalid patch values and ignores id changes', () => {
    const project = ops.addPrintLayer(fresh(), 'collar', { id: 'lyr_custom1' });
    expect(
      ops.updatePrintLayer(project, 'collar', 'lyr_custom1', {
        size: NaN,
        repeat: 'bogus',
        source: { kind: 'motif', motifId: 'nope' },
      }),
    ).toBe(project);
    expect(ops.updatePrintLayer(project, 'collar', 'lyr_custom1', { id: 'lyr_other01' })).toBe(
      project,
    );
    expect(ops.updatePrintLayer(project, 'collar', 'missing', { size: 30 })).toBe(project);
    expect(ops.updatePrintLayer(project, 'collar', 'lyr_custom1', 'size')).toBe(project);
  });

  it('enforces the layer cap and rejects unknown explicit sources', () => {
    let project = fresh();
    for (let i = 0; i < CAPS.printLayersPerRegion + 2; i += 1)
      project = ops.addPrintLayer(project, 'collar');
    expect(project.regions.collar.prints).toHaveLength(CAPS.printLayersPerRegion);
    const full = project;
    expect(ops.duplicatePrintLayer(full, 'collar', full.regions.collar.prints[0].id)).toBe(full);
    const other = fresh();
    expect(ops.addPrintLayer(other, 'collar', { source: { kind: 'asset', assetId: 'bad' } })).toBe(
      other,
    );
    expect(ops.addPrintLayer(other, 'nope', {})).toBe(other);
  });

  it('replaces a colliding id when adding', () => {
    const project = ops.addPrintLayer(fresh(), 'collar', { id: 'lyr_same001' });
    const next = ops.addPrintLayer(project, 'collar', { id: 'lyr_same001' });
    const ids = next.regions.collar.prints.map((l) => l.id);
    expect(new Set(ids).size).toBe(2);
  });

  it('move is a no-op for the same index or bad input', () => {
    const project = ops.addPrintLayer(
      ops.addPrintLayer(fresh(), 'collar', { id: 'lyr_aaaaaa' }),
      'collar',
      { id: 'lyr_bbbbbb' },
    );
    expect(ops.movePrintLayer(project, 'collar', 'lyr_aaaaaa', 0)).toBe(project);
    expect(ops.movePrintLayer(project, 'collar', 'lyr_aaaaaa', NaN)).toBe(project);
    expect(
      ops.movePrintLayer(project, 'collar', 'lyr_aaaaaa', 99).regions.collar.prints[1].id,
    ).toBe('lyr_aaaaaa');
  });
});
