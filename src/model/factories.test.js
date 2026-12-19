import { describe, expect, it, vi } from 'vitest';
import {
  ARTBOARD,
  CAPS,
  FABRIC_DEFAULT,
  LIMITS,
  REALISM_DEFAULT,
  SCHEMA_VERSION,
} from '@/constants';
import { AppError, isValidId } from '@/utils';
import {
  createBorderLayer,
  createBorderLine,
  createBorderStyle,
  createCollection,
  createDefaultBorderStyle,
  createDefaultRegionStyle,
  createMotifInstance,
  createPrintLayer,
  createProject,
  createRegionStyle,
  createSavedMotif,
  defaultLookMeta,
  defaultProjectName,
} from './factories.js';
import { getGarment } from './__fixtures__/garments.js';

vi.mock('@/assets/garments', () => import('./__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('./__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('./__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('./__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('./__fixtures__/textures.js'));

describe('createProject', () => {
  it('applies the garment defaults', () => {
    const project = createProject({ garmentId: 'kurta' });
    expect(project.schemaVersion).toBe(SCHEMA_VERSION);
    expect(project.id).toMatch(/^prj_/);
    expect(isValidId(project.id)).toBe(true);
    expect(project.name).toBe('Untitled kurta');
    expect(project.collectionId).toBeNull();
    expect(Object.keys(project.regions)).toEqual([
      'front-body',
      'back-body',
      'collar',
      'left-sleeve',
    ]);
    expect(Object.keys(project.borders)).toEqual(['bottom-border', 'sleeve-border']);
    expect(project.regions['front-body'].color).toBe('#70213f');
    expect(project.regions['front-body'].prints).toHaveLength(1);
    expect(project.regions['front-body'].prints[0]).toMatchObject({ repeat: 'grid', size: 60 });
    expect(project.regions['front-body'].prints[0].id).toMatch(/^lyr_/);
    expect(project.regions.collar.opacity).toBe(0.9);
    expect(project.regions['left-sleeve'].color).toBe('#efe7da');
    expect(project.borders['bottom-border']).toMatchObject({
      visible: true,
      width: 48,
      background: '#211c1a',
    });
    expect(project.borders['sleeve-border'].visible).toBe(false);
    expect(project.palette).toEqual(['#70213f', '#e5b96f']);
    expect(project.fabric).toEqual({ textureId: 'silk', intensity: 0.4 });
    expect(project.realism).toEqual(REALISM_DEFAULT);
    expect(project.stage).toEqual({ background: 'ivory', color: null, shadow: true });
    expect(project.motifs).toEqual({ front: [], back: [] });
    expect(project.look).toEqual(defaultLookMeta());
    expect(Date.parse(project.createdAt)).not.toBeNaN();
    expect(project.updatedAt).toBe(project.createdAt);
  });

  it('sanitises the name and keeps a valid collection id', () => {
    const project = createProject({
      garmentId: 'shirt',
      name: '  Indigo\u0000 shirt  ',
      collectionId: 'col_abc123',
    });
    expect(project.name).toBe('Indigo shirt');
    expect(project.collectionId).toBe('col_abc123');
    expect(project.fabric).toEqual(FABRIC_DEFAULT);
  });

  it('caps long names and ignores bad collection ids', () => {
    const project = createProject({
      garmentId: 'shirt',
      name: 'x'.repeat(500),
      collectionId: 'prj_abcdef',
    });
    expect(project.name).toHaveLength(CAPS.projectNameLength);
    expect(project.collectionId).toBeNull();
  });

  it('throws an AppError for unknown garments', () => {
    expect(() => createProject({ garmentId: 'cape' })).toThrow(AppError);
    expect(() => createProject({ garmentId: 'constructor' })).toThrow(/not available/);
    expect(() => createProject()).toThrow(AppError);
  });

  it('creates independent projects', () => {
    const a = createProject({ garmentId: 'kurta' });
    const b = createProject({ garmentId: 'kurta' });
    expect(a.id).not.toBe(b.id);
    expect(a.regions['front-body'].prints[0].id).not.toBe(b.regions['front-body'].prints[0].id);
    a.regions['front-body'].prints[0].size = 1;
    expect(b.regions['front-body'].prints[0].size).toBe(60);
  });
});

describe('layer and style factories', () => {
  it('createPrintLayer fills defaults and clamps', () => {
    const layer = createPrintLayer({
      size: 5000,
      spacingX: -3,
      repeat: 'nope',
      colors: { primary: '#ABC', bogus: '#fff' },
    });
    expect(layer.id).toMatch(/^lyr_/);
    expect(layer.size).toBe(LIMITS.printSize.max);
    expect(layer.spacingX).toBe(LIMITS.printSpacing.min);
    expect(layer.repeat).toBe('half-drop');
    expect(layer.colors).toEqual({ primary: '#aabbcc' });
    expect(layer.source).toEqual({ kind: 'motif', motifId: 'ajrakh-eight-point-star' });
    expect(layer.scatter).toEqual({ seed: 1, density: 0.45, jitter: 0.6, randomRotation: false });
    expect(layer.radial).toEqual({ count: 12, rings: 3, cx: 0.5, cy: 0.5 });
    expect(layer.single).toEqual({ x: 0.5, y: 0.5 });
    expect(layer.blend).toBe('source-over');
  });

  it('createPrintLayer rounds integer fields', () => {
    const layer = createPrintLayer({ radial: { count: 7.6, rings: 99 }, scatter: { seed: 12.4 } });
    expect(layer.radial.count).toBe(8);
    expect(layer.radial.rings).toBe(LIMITS.radialRings.max);
    expect(layer.scatter.seed).toBe(12);
  });

  it('createRegionStyle normalises prints and caps them', () => {
    const style = createRegionStyle({
      color: 'red',
      opacity: 0,
      prints: Array.from({ length: 9 }, () => ({})),
    });
    expect(style.color).toBe('#efe7da');
    expect(style.opacity).toBe(LIMITS.regionOpacity.min);
    expect(style.prints).toHaveLength(CAPS.printLayersPerRegion);
  });

  it('createBorderStyle / createBorderLayer / createBorderLine', () => {
    const style = createBorderStyle({
      width: 1,
      background: null,
      lines: { outer: { color: '#FFF' } },
    });
    expect(style).toMatchObject({
      visible: false,
      width: LIMITS.borderWidth.min,
      background: null,
      layers: [],
      presetId: null,
    });
    expect(style.lines.outer.color).toBe('#ffffff');
    expect(style.lines.inner.color).toBe('#b48a3c');
    const layer = createBorderLayer({ mode: 'strip', offset: 3, arrangement: 'mirror' });
    expect(layer).toMatchObject({ mode: 'strip', offset: 0.5, arrangement: 'mirror' });
    expect(createBorderLine({ width: 100 }).width).toBe(LIMITS.borderLineWidth.max);
  });

  it('createMotifInstance names after the library motif and validates clip', () => {
    const garment = getGarment('kurta');
    const motif = createMotifInstance(
      { source: { kind: 'motif', motifId: 'kalamkari-peacock' }, clip: 'collar' },
      { garment },
    );
    expect(motif.id).toMatch(/^mtf_/);
    expect(motif.name).toBe('Peacock');
    expect(motif.clip).toBe('collar');
    expect(motif).toMatchObject({
      x: ARTBOARD.width / 2,
      y: ARTBOARD.height / 2,
      width: 160,
      height: 160,
    });
    expect(createMotifInstance({ clip: 'yoke' }, { garment }).clip).toBe('garment');
    expect(createMotifInstance({ rotation: 270 }).rotation).toBe(-90);
  });

  it('createCollection and createSavedMotif', () => {
    const collection = createCollection({
      name: ' Monsoon ',
      projectIds: ['prj_aaaaaa', 'prj_aaaaaa', 'bad'],
    });
    expect(collection.id).toMatch(/^col_/);
    expect(collection).toMatchObject({
      name: 'Monsoon',
      projectIds: ['prj_aaaaaa'],
      coverProjectId: null,
      season: null,
    });
    expect(createCollection().name).toBe('Untitled collection');
    const saved = createSavedMotif({
      name: 'Star',
      source: { kind: 'motif', motifId: 'ajrakh-eight-point-star' },
    });
    expect(saved.id).toMatch(/^sav_/);
    expect(() => createSavedMotif({ source: { kind: 'motif', motifId: 'unknown' } })).toThrow(
      AppError,
    );
  });

  it('garment default helpers return fresh defaults', () => {
    const garment = getGarment('kurta');
    const a = createDefaultRegionStyle(garment, 'front-body');
    const b = createDefaultRegionStyle(garment, 'front-body');
    expect(a.prints[0].id).not.toBe(b.prints[0].id);
    expect(createDefaultBorderStyle(garment, 'sleeve-border').visible).toBe(false);
    expect(defaultProjectName(garment)).toBe('Untitled kurta');
    expect(defaultProjectName(null)).toBe('Untitled design');
  });
});
