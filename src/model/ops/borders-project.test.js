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

describe('border operations', () => {
  it('updateBorder merges lines and clamps', () => {
    const project = fresh();
    const next = ops.updateBorder(project, 'sleeve-border', {
      visible: true,
      width: 1000,
      background: null,
      lines: { inner: { color: '#FFF', width: 0 } },
    });
    const border = next.borders['sleeve-border'];
    expect(border).toMatchObject({
      visible: true,
      width: LIMITS.borderWidth.max,
      background: null,
    });
    expect(border.lines.inner).toMatchObject({
      color: '#ffffff',
      width: LIMITS.borderLineWidth.min,
    });
    expect(border.lines.outer).toEqual(project.borders['sleeve-border'].lines.outer);
    expect(next.borders['bottom-border']).toBe(project.borders['bottom-border']);
  });

  it('background accepts null (transparent) and hex, keeps the value for junk', () => {
    const project = fresh();
    const cleared = ops.updateBorder(project, 'bottom-border', { background: null });
    expect(cleared.borders['bottom-border'].background).toBeNull();
    expect(ops.updateBorder(cleared, 'bottom-border', { background: 'blue' })).toBe(cleared);
  });

  it('updateBorderLine, setBorderVisible, resetBorder', () => {
    let project = fresh();
    project = ops.updateBorderLine(project, 'bottom-border', 'outer', { inset: 99 });
    expect(project.borders['bottom-border'].lines.outer.inset).toBe(LIMITS.borderLineInset.max);
    expect(ops.updateBorderLine(project, 'bottom-border', 'middle', { inset: 1 })).toBe(project);
    project = ops.setBorderVisible(project, 'bottom-border', false);
    expect(project.borders['bottom-border'].visible).toBe(false);
    project = ops.resetBorder(project, 'bottom-border');
    expect(project.borders['bottom-border']).toMatchObject({ visible: true, width: 48 });
    expect(ops.resetBorder(project, 'bottom-border')).toBe(project);
  });

  it('applyBorderPreset applies the full style, visible, with presetId', () => {
    const project = fresh();
    const next = ops.applyBorderPreset(project, 'sleeve-border', 'ajrakh-kangura-border');
    const border = next.borders['sleeve-border'];
    expect(border).toMatchObject({
      visible: true,
      width: 64,
      background: '#1f2a44',
      presetId: 'ajrakh-kangura-border',
    });
    expect(border.lines.inner.visible).toBe(false);
    expect(border.layers[0]).toMatchObject({ mode: 'strip', size: 0.8, spacing: 10 });
    expect(border.layers[0].id).toMatch(/^lyr_/);
    expect(ops.applyBorderPreset(next, 'sleeve-border', 'ajrakh-kangura-border')).toBe(next);
    expect(ops.applyBorderPreset(project, 'sleeve-border', 'nope')).toBe(project);
    expect(ops.applyBorderPreset(project, 'sleeve-border', { id: 'x' })).toBe(project);
  });

  it('border layers: add, update, duplicate, move, remove, cap', () => {
    let project = fresh();
    project = ops.addBorderLayer(project, 'sleeve-border', {
      id: 'lyr_border1',
      source: peacock,
      arrangement: 'alternate',
    });
    project = ops.updateBorderLayer(project, 'sleeve-border', 'lyr_border1', {
      offset: -2,
      mode: 'strip',
      colors: { accent: '#123456' },
    });
    expect(project.borders['sleeve-border'].layers[0]).toMatchObject({
      offset: -0.5,
      mode: 'strip',
      arrangement: 'alternate',
      colors: { accent: '#123456' },
    });
    project = ops.duplicateBorderLayer(project, 'sleeve-border', 'lyr_border1');
    expect(project.borders['sleeve-border'].layers).toHaveLength(2);
    const copyId = project.borders['sleeve-border'].layers[1].id;
    project = ops.moveBorderLayer(project, 'sleeve-border', copyId, 0);
    expect(project.borders['sleeve-border'].layers[0].id).toBe(copyId);
    project = ops.removeBorderLayer(project, 'sleeve-border', copyId);
    expect(project.borders['sleeve-border'].layers.map((l) => l.id)).toEqual(['lyr_border1']);
    for (let i = 0; i < 10; i += 1) project = ops.addBorderLayer(project, 'sleeve-border');
    expect(project.borders['sleeve-border'].layers).toHaveLength(CAPS.borderLayers);
    expect(ops.updateBorderLayer(project, 'sleeve-border', 'lyr_border1', { offset: -0.5 })).toBe(
      project,
    );
  });

  it('copy and paste border style', () => {
    const project = fresh();
    const style = ops.copyBorderStyle(project, 'bottom-border');
    const next = ops.pasteBorderStyle(project, 'sleeve-border', style);
    expect(next.borders['sleeve-border']).toMatchObject({
      visible: true,
      width: 48,
      background: '#211c1a',
    });
    expect(next.borders['sleeve-border'].layers[0].id).not.toBe(style.layers[0].id);
    expect(ops.copyBorderStyle(project, 'nope')).toBeNull();
  });
});

describe('project-level operations', () => {
  it('rename, collection, look, fabric, realism, stage', () => {
    let project = fresh();
    expect(ops.renameProject(project, '   ')).toBe(project);
    project = ops.renameProject(project, ' Indigo\u0000 dusk ');
    expect(project.name).toBe('Indigo dusk');
    project = ops.setProjectCollection(project, 'col_abcdef');
    expect(project.collectionId).toBe('col_abcdef');
    expect(ops.setProjectCollection(project, 'bad')).toBe(project);
    expect(ops.setProjectCollection(project, null).collectionId).toBeNull();
    project = ops.updateLook(project, {
      description: 'Hand-drawn lore',
      season: 'festive',
      notes: 'a\n\n\n\nb',
    });
    expect(project.look).toMatchObject({
      description: 'Hand-drawn lore',
      season: 'festive',
      notes: 'a\n\nb',
    });
    expect(ops.updateLook(project, { season: 'monsoon' })).toBe(project);
    expect(ops.updateLook(project, { season: null }).look.season).toBeNull();
    project = ops.updateFabric(project, { textureId: 'linen', intensity: 3 });
    expect(project.fabric).toEqual({ textureId: 'linen', intensity: 1 });
    expect(ops.updateFabric(project, { textureId: 'velvet-unknown' })).toBe(project);
    project = ops.updateRealism(project, { folds: -1 });
    expect(project.realism.folds).toBe(0);
    project = ops.updateStage(project, { background: 'custom', color: '#123' });
    expect(project.stage).toEqual({ background: 'custom', color: '#112233', shadow: true });
    expect(ops.updateStage(project, { background: 'neon' })).toBe(project);
  });

  it('palette operations', () => {
    let project = fresh();
    project = ops.setPalette(project, ['#FFF', 'bad', '#000000']);
    expect(project.palette).toEqual(['#ffffff', '#000000']);
    project = ops.addPaletteColor(project, '#123456');
    expect(project.palette).toHaveLength(3);
    expect(ops.addPaletteColor(project, 'nope')).toBe(project);
    project = ops.updatePaletteColor(project, 0, '#abcdef');
    expect(project.palette[0]).toBe('#abcdef');
    expect(ops.updatePaletteColor(project, 9, '#abcdef')).toBe(project);
    expect(ops.updatePaletteColor(project, 0, '#ABCDEF')).toBe(project);
    project = ops.removePaletteColor(project, 1);
    expect(project.palette).toEqual(['#abcdef', '#123456']);
    expect(ops.removePaletteColor(project, -1)).toBe(project);
    project = ops.setPalette(
      project,
      Array.from({ length: 50 }, () => '#111111'),
    );
    expect(project.palette).toHaveLength(CAPS.paletteSize);
    expect(ops.addPaletteColor(project, '#222222')).toBe(project);
  });

  it('changeGarment carries shared regions and fixes clips', () => {
    let project = fresh();
    project = ops.updateRegion(project, 'front-body', { color: '#123456' });
    project = ops.addMotif(project, 'front', { id: 'mtf_clipped', clip: 'collar' });
    const next = ops.changeGarment(project, 'shirt');
    expect(next.garmentId).toBe('shirt');
    expect(next.name).toBe('Untitled shirt');
    expect(Object.keys(next.regions)).toEqual(['front-body', 'yoke']);
    expect(next.regions['front-body'].color).toBe('#123456');
    expect(next.regions.yoke.color).toBe('#efe7da');
    expect(Object.keys(next.borders)).toEqual(['hem-border']);
    expect(next.motifs.front[0].clip).toBe('garment');
    expect(ops.changeGarment(next, 'shirt')).toBe(next);
    expect(ops.changeGarment(next, 'nope')).toBe(next);
    const named = ops.renameProject(project, 'My kurta');
    expect(ops.changeGarment(named, 'shirt').name).toBe('My kurta');
  });

  it('resetDesign restores the garment design and clears motifs', () => {
    const project = fresh();
    expect(ops.resetDesign(project)).toBe(project);
    let edited = ops.updateRegion(project, 'collar', { color: '#000000' });
    edited = ops.addMotif(edited, 'back', {});
    edited = ops.updateLook(edited, { notes: 'keep me' });
    const reset = ops.resetDesign(edited);
    expect(reset.regions.collar.color).toBe('#211c1a');
    expect(reset.motifs.back).toEqual([]);
    expect(reset.look.notes).toBe('keep me');
    expect(reset.id).toBe(project.id);
  });
});
