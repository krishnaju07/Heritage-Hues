/*
 * Print-layer names, layer id uniqueness (garment defaults and presets) and
 * the layer LIMITS, read from @/constants so a limit change never needs a test edit.
 */
import { describe, expect, it, vi } from 'vitest';
import { LIMITS } from '@/constants';
import { LAYER_NAME_LENGTH } from './defaults.js';
import { createBorderLayer, createPrintLayer, createProject } from './factories.js';
import * as ops from './operations.js';
import { validateProject } from './validate.js';

vi.mock('@/assets/garments', () => import('./__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('./__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('./__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('./__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('./__fixtures__/textures.js'));

const star = { kind: 'motif', motifId: 'ajrakh-eight-point-star' };
const roundTrip = (value) => JSON.parse(JSON.stringify(value));

/** Every print and border layer id of a project, in document order. */
function layerIds(project) {
  return [
    ...Object.values(project.regions).flatMap((r) => r.prints.map((l) => l.id)),
    ...Object.values(project.borders).flatMap((b) => b.layers.map((l) => l.id)),
  ];
}

describe('PrintLayer.name', () => {
  it('defaults to empty and is sanitised and capped by the factory', () => {
    expect(createPrintLayer().name).toBe('');
    expect(createPrintLayer({ name: '  Hem\u0000  dots ' }).name).toBe('Hem dots');
    expect(createPrintLayer({ name: 'n'.repeat(500) }).name).toHaveLength(LAYER_NAME_LENGTH);
    expect(createPrintLayer({ name: 42 }).name).toBe('');
  });

  it('updatePrintLayer renames, clears with an empty string, and keeps it on invalid input', () => {
    let project = createProject({ garmentId: 'kurta' });
    const layerId = project.regions['front-body'].prints[0].id;
    const layer = () => project.regions['front-body'].prints[0];

    project = ops.updatePrintLayer(project, 'front-body', layerId, {
      name: ' Coral\u0007 lattice ',
    });
    expect(layer().name).toBe('Coral lattice');
    expect(layer().id).toBe(layerId);

    const same = ops.updatePrintLayer(project, 'front-body', layerId, { name: 'Coral lattice' });
    expect(same).toBe(project);
    expect(ops.updatePrintLayer(project, 'front-body', layerId, { name: null })).toBe(project);
    expect(
      ops.updatePrintLayer(project, 'front-body', layerId, { size: 70 }).regions['front-body']
        .prints[0].name,
    ).toBe('Coral lattice');

    project = ops.updatePrintLayer(project, 'front-body', layerId, { name: '' });
    expect(layer().name).toBe('');
  });

  it('survives add, duplicate and validation; old documents without a name get one', () => {
    let project = createProject({ garmentId: 'kurta' });
    project = ops.addPrintLayer(project, 'collar', {
      id: 'lyr_named01',
      source: star,
      name: 'Dots',
    });
    project = ops.duplicatePrintLayer(project, 'collar', 'lyr_named01', { newId: 'lyr_named02' });
    expect(project.regions.collar.prints.map((l) => l.name)).toEqual(['Dots', 'Dots']);

    const stored = roundTrip(project);
    delete stored.regions['front-body'].prints[0].name;
    const { ok, project: valid, issues } = validateProject(stored);
    expect(ok).toBe(true);
    expect(issues).toEqual([]);
    expect(valid.regions.collar.prints[1].name).toBe('Dots');
    expect(valid.regions['front-body'].prints[0].name).toBe('');
  });
});

describe('layer ids', () => {
  it('createProject gives every default print and border layer an id, unique in the project', () => {
    const project = createProject({ garmentId: 'kurta' });
    const ids = layerIds(project);
    expect(ids).toHaveLength(2); // the fixture kurta ships one print and one border layer, no ids
    for (const id of ids) expect(id).toMatch(/^lyr_/);
    expect(new Set(ids).size).toBe(ids.length);
    expect(layerIds(createProject({ garmentId: 'kurta' }))).not.toEqual(ids);
  });

  it('resetDesign and resetRegion issue fresh ids', () => {
    const project = createProject({ garmentId: 'kurta' });
    const [printId] = layerIds(project);
    const changed = ops.updateRegion(project, 'front-body', { color: '#123456' });
    const reset = ops.resetDesign(changed);
    expect(reset.regions['front-body'].color).toBe(project.regions['front-body'].color);
    expect(reset.regions['front-body'].prints[0].id).not.toBe(printId);
    expect(ops.resetRegion(changed, 'front-body').regions['front-body'].prints[0].id).not.toBe(
      printId,
    );
  });

  it('applying a print preset re-issues its layer ids, so two regions never share one', () => {
    const preset = {
      color: '#d8735a',
      prints: [
        { id: 'lyr_preset-1', source: star, repeat: 'grid' },
        { id: 'lyr_preset-2', source: star, repeat: 'scatter' },
      ],
    };
    let project = createProject({ garmentId: 'kurta' });
    project = ops.applyPrintPreset(project, 'front-body', preset);
    project = ops.applyPrintPreset(project, 'collar', preset);
    const ids = layerIds(project);
    expect(ids).not.toContain('lyr_preset-1');
    expect(ids).not.toContain('lyr_preset-2');
    expect(new Set(ids).size).toBe(ids.length);
    expect(project.regions.collar.prints).toHaveLength(2);
  });

  it('applying a border preset re-issues its layer ids', () => {
    const preset = {
      id: 'kangura-test',
      style: { width: 40, layers: [{ id: 'lyr_kangura-test-1', source: star, mode: 'strip' }] },
    };
    let project = createProject({ garmentId: 'kurta' });
    project = ops.applyBorderPreset(project, 'bottom-border', preset);
    project = ops.applyBorderPreset(project, 'sleeve-border', preset);
    const ids = layerIds(project);
    expect(ids).not.toContain('lyr_kangura-test-1');
    expect(new Set(ids).size).toBe(ids.length);
    expect(project.borders['sleeve-border']).toMatchObject({
      visible: true,
      presetId: 'kangura-test',
    });
  });
});

describe('layer LIMITS', () => {
  it('print spacing accepts the whole LIMITS.printSpacing range and clamps beyond it', () => {
    const { min, max } = LIMITS.printSpacing;
    expect(createPrintLayer({ spacingX: max, spacingY: max - 1 })).toMatchObject({
      spacingX: max,
      spacingY: max - 1,
    });
    expect(createPrintLayer({ spacingX: max + 1, spacingY: min - 1 })).toMatchObject({
      spacingX: max,
      spacingY: min,
    });
  });

  it('border motif size accepts LIMITS.borderMotifSize.min and clamps below it', () => {
    const { min, max } = LIMITS.borderMotifSize;
    expect(createBorderLayer({ size: min }).size).toBe(min);
    expect(createBorderLayer({ size: min / 2 }).size).toBe(min);
    expect(createBorderLayer({ size: max * 2 }).size).toBe(max);
  });

  it('validation keeps in-range spacing and size and clamps the rest to LIMITS', () => {
    const project = roundTrip(createProject({ garmentId: 'kurta' }));
    project.regions['front-body'].prints[0].spacingX = LIMITS.printSpacing.max;
    project.regions['front-body'].prints[0].spacingY = LIMITS.printSpacing.max * 3;
    project.borders['bottom-border'].layers[0].size = LIMITS.borderMotifSize.min;
    project.borders['bottom-border'].layers.push({ source: star, size: 0 });
    const { ok, project: valid } = validateProject(project);
    expect(ok).toBe(true);
    expect(valid.regions['front-body'].prints[0]).toMatchObject({
      spacingX: LIMITS.printSpacing.max,
      spacingY: LIMITS.printSpacing.max,
    });
    expect(valid.borders['bottom-border'].layers.map((l) => l.size)).toEqual([
      LIMITS.borderMotifSize.min,
      LIMITS.borderMotifSize.min,
    ]);
  });
});
