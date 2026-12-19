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
    expect(collar.prints.map((l) => l.source.motifId)).toEqual(['ajrakh-eight-point-star', 'paisley-buta']);
    expect(collar.prints[0]).toMatchObject({ repeat: 'diamond', size: 90, colors: { primary: '#f4efe6' } });
    expect(ops.applyPrintPreset(next, 'collar', 'archive-01')).toBe(next);
    expect(ops.applyPrintPreset(project, 'collar', 'unknown')).toBe(project);
    expect(ops.applyPrintPreset(project, 'collar', 'constructor')).toBe(project);
  });
});

describe('print layer operations', () => {
  it('add, update, duplicate, move, remove', () => {
    let project = fresh();
    project = ops.addPrintLayer(project, 'collar', { id: 'lyr_custom1', source: peacock, size: 40 });
    expect(project.regions.collar.prints).toHaveLength(1);
    expect(project.regions.collar.prints[0]).toMatchObject({ id: 'lyr_custom1', size: 40 });

    project = ops.updatePrintLayer(project, 'collar', 'lyr_custom1', { scatter: { density: 2 }, colors: { ink: '#000' } });
    const layer = project.regions.collar.prints[0];
    expect(layer.scatter).toEqual({ seed: 1, density: LIMITS.scatterDensity.max, jitter: 0.6, randomRotation: false });
    expect(layer.colors).toEqual({ ink: '#000000' });

    project = ops.updatePrintLayer(project, 'collar', 'lyr_custom1', { colors: { ink: null, primary: '#111111' } });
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
    expect(ops.updatePrintLayer(project, 'collar', 'lyr_custom1', { size: NaN, repeat: 'bogus', source: { kind: 'motif', motifId: 'nope' } })).toBe(project);
    expect(ops.updatePrintLayer(project, 'collar', 'lyr_custom1', { id: 'lyr_other01' })).toBe(project);
    expect(ops.updatePrintLayer(project, 'collar', 'missing', { size: 30 })).toBe(project);
    expect(ops.updatePrintLayer(project, 'collar', 'lyr_custom1', 'size')).toBe(project);
  });

  it('enforces the layer cap and rejects unknown explicit sources', () => {
    let project = fresh();
    for (let i = 0; i < CAPS.printLayersPerRegion + 2; i += 1) project = ops.addPrintLayer(project, 'collar');
    expect(project.regions.collar.prints).toHaveLength(CAPS.printLayersPerRegion);
    const full = project;
    expect(ops.duplicatePrintLayer(full, 'collar', full.regions.collar.prints[0].id)).toBe(full);
    const other = fresh();
    expect(ops.addPrintLayer(other, 'collar', { source: { kind: 'asset', assetId: 'bad' } })).toBe(other);
    expect(ops.addPrintLayer(other, 'nope', {})).toBe(other);
  });

  it('replaces a colliding id when adding', () => {
    const project = ops.addPrintLayer(fresh(), 'collar', { id: 'lyr_same001' });
    const next = ops.addPrintLayer(project, 'collar', { id: 'lyr_same001' });
    const ids = next.regions.collar.prints.map((l) => l.id);
    expect(new Set(ids).size).toBe(2);
  });

  it('move is a no-op for the same index or bad input', () => {
    const project = ops.addPrintLayer(ops.addPrintLayer(fresh(), 'collar', { id: 'lyr_aaaaaa' }), 'collar', { id: 'lyr_bbbbbb' });
    expect(ops.movePrintLayer(project, 'collar', 'lyr_aaaaaa', 0)).toBe(project);
    expect(ops.movePrintLayer(project, 'collar', 'lyr_aaaaaa', NaN)).toBe(project);
    expect(ops.movePrintLayer(project, 'collar', 'lyr_aaaaaa', 99).regions.collar.prints[1].id).toBe('lyr_aaaaaa');
  });
});

describe('border operations', () => {
  it('updateBorder merges lines and clamps', () => {
    const project = fresh();
    const next = ops.updateBorder(project, 'sleeve-border', { visible: true, width: 1000, background: null, lines: { inner: { color: '#FFF', width: 0 } } });
    const border = next.borders['sleeve-border'];
    expect(border).toMatchObject({ visible: true, width: LIMITS.borderWidth.max, background: null });
    expect(border.lines.inner).toMatchObject({ color: '#ffffff', width: LIMITS.borderLineWidth.min });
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
    expect(border).toMatchObject({ visible: true, width: 64, background: '#1f2a44', presetId: 'ajrakh-kangura-border' });
    expect(border.lines.inner.visible).toBe(false);
    expect(border.layers[0]).toMatchObject({ mode: 'strip', size: 0.8, spacing: 10 });
    expect(border.layers[0].id).toMatch(/^lyr_/);
    expect(ops.applyBorderPreset(next, 'sleeve-border', 'ajrakh-kangura-border')).toBe(next);
    expect(ops.applyBorderPreset(project, 'sleeve-border', 'nope')).toBe(project);
    expect(ops.applyBorderPreset(project, 'sleeve-border', { id: 'x' })).toBe(project);
  });

  it('border layers: add, update, duplicate, move, remove, cap', () => {
    let project = fresh();
    project = ops.addBorderLayer(project, 'sleeve-border', { id: 'lyr_border1', source: peacock, arrangement: 'alternate' });
    project = ops.updateBorderLayer(project, 'sleeve-border', 'lyr_border1', { offset: -2, mode: 'strip', colors: { accent: '#123456' } });
    expect(project.borders['sleeve-border'].layers[0]).toMatchObject({ offset: -0.5, mode: 'strip', arrangement: 'alternate', colors: { accent: '#123456' } });
    project = ops.duplicateBorderLayer(project, 'sleeve-border', 'lyr_border1');
    expect(project.borders['sleeve-border'].layers).toHaveLength(2);
    const copyId = project.borders['sleeve-border'].layers[1].id;
    project = ops.moveBorderLayer(project, 'sleeve-border', copyId, 0);
    expect(project.borders['sleeve-border'].layers[0].id).toBe(copyId);
    project = ops.removeBorderLayer(project, 'sleeve-border', copyId);
    expect(project.borders['sleeve-border'].layers.map((l) => l.id)).toEqual(['lyr_border1']);
    for (let i = 0; i < 10; i += 1) project = ops.addBorderLayer(project, 'sleeve-border');
    expect(project.borders['sleeve-border'].layers).toHaveLength(CAPS.borderLayers);
    expect(ops.updateBorderLayer(project, 'sleeve-border', 'lyr_border1', { offset: -0.5 })).toBe(project);
  });

  it('copy and paste border style', () => {
    const project = fresh();
    const style = ops.copyBorderStyle(project, 'bottom-border');
    const next = ops.pasteBorderStyle(project, 'sleeve-border', style);
    expect(next.borders['sleeve-border']).toMatchObject({ visible: true, width: 48, background: '#211c1a' });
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
    project = ops.updateLook(project, { description: 'Hand-drawn lore', season: 'festive', notes: 'a\n\n\n\nb' });
    expect(project.look).toMatchObject({ description: 'Hand-drawn lore', season: 'festive', notes: 'a\n\nb' });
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
    project = ops.setPalette(project, Array.from({ length: 50 }, () => '#111111'));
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
