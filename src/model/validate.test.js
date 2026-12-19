import { describe, expect, it, vi } from 'vitest';
import { CAPS, LIMITS, SCHEMA_VERSION } from '@/constants';
import { createProject } from './factories.js';
import {
  isHexColor,
  normalizeHexColor,
  toProjectMeta,
  validateAsset,
  validateCollection,
  validateProject,
  validateProjectMeta,
  validateSavedMotif,
} from './validate.js';

vi.mock('@/assets/garments', () => import('./__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('./__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('./__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('./__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('./__fixtures__/textures.js'));

const star = { kind: 'motif', motifId: 'ajrakh-eight-point-star' };
const roundTrip = (value) => JSON.parse(JSON.stringify(value));
const PNG_URL = 'data:image/png;base64,iVBORw0KGgo=';

describe('isHexColor / normalizeHexColor', () => {
  it('accepts short and long hex in any case', () => {
    expect(isHexColor('#abc')).toBe(true);
    expect(isHexColor('#A1B2C3')).toBe(true);
    expect(normalizeHexColor('#ABC')).toBe('#aabbcc');
    expect(normalizeHexColor(' #A1B2C3 ')).toBe('#a1b2c3');
  });
  it('rejects everything else', () => {
    for (const bad of ['abc', '#abcd', '#12345g', 'red', 'rgb(0,0,0)', '#aabbccdd', null, 12, {}, '#'.repeat(1e6)]) {
      expect(normalizeHexColor(bad)).toBeNull();
    }
    expect(isHexColor(undefined)).toBe(false);
  });
});

describe('validateProject: accepts and round-trips', () => {
  it('a fresh project validates with no issues', () => {
    const project = createProject({ garmentId: 'kurta' });
    const result = validateProject(roundTrip(project));
    expect(result.ok).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.project).toEqual(project);
  });
});

describe('validateProject: rejects', () => {
  it.each([null, undefined, 42, 'project', [], new Date()])('non-object %#', (input) => {
    const result = validateProject(input);
    expect(result).toMatchObject({ ok: false, project: null });
    expect(result.issues.length).toBeGreaterThan(0);
  });
  it('unknown, hostile or missing garments', () => {
    for (const garmentId of ['cape', 'constructor', '__proto__', 'toString', undefined, 7]) {
      expect(validateProject({ ...createProject({ garmentId: 'kurta' }), garmentId }).ok).toBe(false);
    }
  });
  it('documents from a newer schema', () => {
    const result = validateProject({ ...createProject({ garmentId: 'kurta' }), schemaVersion: SCHEMA_VERSION + 1 });
    expect(result.ok).toBe(false);
    expect(result.issues[0]).toMatch(/newer/);
  });
});

describe('validateProject: repairs hostile input', () => {
  const hostile = () => {
    const base = roundTrip(createProject({ garmentId: 'kurta' }));
    base.schemaVersion = '1';
    base.id = '../../etc/passwd';
    base.name = '\u0000\u0007 Evil\u202e name\n' + 'x'.repeat(10 * 1024 * 1024);
    base.collectionId = 'javascript:alert(1)';
    base.palette = ['#FFF', 'red', null, ...Array.from({ length: 100 }, () => '#000000')];
    base.regions['front-body'] = {
      visible: 'yes',
      color: 'url(javascript:alert(1))',
      opacity: NaN,
      prints: [
        { id: 'lyr_dup0001', source: star, size: Infinity, spacingX: -Infinity, rotation: 1e9, repeat: 'evil', blend: 'xor' },
        { id: 'lyr_dup0001', source: { kind: 'motif', motifId: 'unknown-motif' } },
        { id: 'lyr_x00002', source: { kind: 'asset', assetId: '../secret' } },
        { id: 'lyr_x00003', source: { kind: 'url', url: 'https://evil.test/x.png' } },
        { id: 'lyr_x00004', source: star, colors: JSON.parse('{"primary":"#FFF","__proto__":{"polluted":true},"ink":"bad"}') },
        { id: 'lyr_x00005', source: star, colors: Object.create({ primary: '#000000' }) },
        'not a layer',
        ...Array.from({ length: 10 }, () => ({ source: star })),
      ],
    };
    base.regions.yoke = { color: '#000000' };
    base.regions.constructor = { color: '#000000' };
    delete base.regions.collar;
    base.borders['bottom-border'] = { width: '9999', layers: { length: 5 }, lines: { outer: { width: -1 } }, background: 'transparent' };
    base.motifs.front = [
      { id: 'mtf_abcdef', source: star, x: NaN, y: 1e12, width: 0, height: 1e9, rotation: 725, opacity: 2, clip: 'yoke', groupId: 'bad id' },
      { id: 'mtf_abcdef', source: star, name: '<img src=x onerror=alert(1)>' },
      { source: { kind: 'motif', motifId: 'constructor' } },
      null,
    ];
    base.motifs.back = 'nope';
    base.fabric = { textureId: '__proto__', intensity: -5 };
    base.realism = { folds: '1', shadows: 3, sheen: null };
    base.stage = { background: 'custom', color: null, shadow: 1 };
    base.look = { description: 42, season: 'winter', notes: 'ok\u0000' };
    base.createdAt = 'yesterday';
    base.extra = { nested: true };
    return base;
  };

  it('returns ok with a fully repaired document', () => {
    const { ok, project, issues } = validateProject(hostile());
    expect(ok).toBe(true);
    expect(issues.length).toBeGreaterThan(5);
    expect(project.schemaVersion).toBe(SCHEMA_VERSION);
    expect(project.id).toMatch(/^prj_[a-z0-9]{12}$/);
    expect(project.name.startsWith('Evil')).toBe(true);
    expect(project.name.length).toBeLessThanOrEqual(CAPS.projectNameLength);
    expect([...project.name].every((ch) => ch.charCodeAt(0) >= 0x20)).toBe(true);
    expect(project.collectionId).toBeNull();
    expect(project.palette).toHaveLength(CAPS.paletteSize);
    expect(project.palette[0]).toBe('#ffffff');
    expect(project).not.toHaveProperty('extra');
  });

  it('clamps numbers, drops unknown sources and dedupes ids in regions', () => {
    const { project } = validateProject(hostile());
    const region = project.regions['front-body'];
    expect(region.visible).toBe(true);
    // Invalid fields of a present region fall back to the garment default, not the global default.
    expect(region.color).toBe('#70213f');
    expect(region.opacity).toBe(LIMITS.regionOpacity.default);
    expect(region.prints).toHaveLength(CAPS.printLayersPerRegion);
    const [first, second] = region.prints;
    expect(first).toMatchObject({ id: 'lyr_dup0001', size: LIMITS.printSize.default, rotation: LIMITS.printRotation.max });
    expect(first.spacingX).toBe(LIMITS.printSpacing.default);
    expect(first.repeat).toBe('half-drop');
    expect(first.blend).toBe('source-over');
    expect(second.colors).toEqual({ primary: '#ffffff' });
    expect(Object.getPrototypeOf(second.colors)).toBe(Object.prototype);
    expect(Object.hasOwn(second.colors, '__proto__')).toBe(false);
    // A colour map with a foreign prototype is not a plain record: nothing is read from it.
    expect(region.prints[2].colors).toEqual({});
    expect({}.polluted).toBeUndefined();
    const ids = region.prints.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps exactly the garment regions and slots', () => {
    const { project } = validateProject(hostile());
    expect(Object.keys(project.regions)).toEqual(['front-body', 'back-body', 'collar', 'left-sleeve']);
    expect(Object.hasOwn(project.regions, 'yoke')).toBe(false);
    expect(Object.hasOwn(project.regions, 'constructor')).toBe(false);
    expect(project.regions.collar.color).toBe('#211c1a');
    expect(Object.keys(project.borders)).toEqual(['bottom-border', 'sleeve-border']);
    const border = project.borders['bottom-border'];
    expect(border.width).toBe(48);
    expect(border.background).toBe('#211c1a');
    expect(border.lines.outer.width).toBe(LIMITS.borderLineWidth.min);
    expect(border.layers).toHaveLength(1);
  });

  it('repairs motifs', () => {
    const { project } = validateProject(hostile());
    expect(project.motifs.back).toEqual([]);
    expect(project.motifs.front).toHaveLength(2);
    const [a, b] = project.motifs.front;
    expect(a).toMatchObject({ id: 'mtf_abcdef', x: 600, y: 3000, width: LIMITS.motifSize.min, height: LIMITS.motifSize.max });
    expect(a.rotation).toBe(5);
    expect(a.opacity).toBe(1);
    expect(a.clip).toBe('garment');
    expect(a.groupId).toBeNull();
    expect(b.id).not.toBe('mtf_abcdef');
    expect(b.name).toBe('<img src=x onerror=alert(1)>');
  });

  it('repairs fabric, realism, stage, look and dates', () => {
    const { project } = validateProject(hostile());
    expect(project.fabric).toEqual({ textureId: 'cotton', intensity: 0 });
    expect(project.realism).toEqual({ folds: 0.7, shadows: 1, sheen: 0.35 });
    expect(project.stage).toEqual({ background: 'ivory', color: null, shadow: true });
    expect(project.look).toEqual({ description: '', fabric: '', details: '', season: null, notes: 'ok' });
    expect(Date.parse(project.createdAt)).not.toBeNaN();
  });

  it('ignores prototype-polluting keys at the top level', () => {
    const input = JSON.parse(
      JSON.stringify(createProject({ garmentId: 'kurta' })).replace('{', '{"__proto__":{"polluted":"yes"},"constructor":{"x":1},'),
    );
    const { ok, project } = validateProject(input);
    expect(ok).toBe(true);
    expect(Object.getPrototypeOf(project)).toBe(Object.prototype);
    expect(project.polluted).toBeUndefined();
    expect({}.polluted).toBeUndefined();
  });

  it('handles huge arrays without scanning them all', () => {
    const input = roundTrip(createProject({ garmentId: 'kurta' }));
    input.motifs.front = new Array(1_000_000).fill({ source: star });
    const started = performance.now();
    const { project, issues } = validateProject(input);
    expect(performance.now() - started).toBeLessThan(2000);
    expect(project.motifs.front).toHaveLength(CAPS.motifsPerView);
    expect(issues.some((i) => i.includes('truncated'))).toBe(true);
  });

  it('rejects 10 MB strings in every kind of field quickly', () => {
    const huge = 'a'.repeat(10 * 1024 * 1024);
    const input = roundTrip(createProject({ garmentId: 'kurta' }));
    input.id = `prj_${huge}`;
    input.garmentId = 'kurta';
    input.regions.collar.color = `#${huge}`;
    input.regions.collar.prints = [{ id: huge, source: { kind: 'motif', motifId: huge } }, { source: { kind: 'asset', assetId: `ast_${huge}` } }];
    input.motifs.front = [{ id: huge, name: huge, source: star, clip: huge, groupId: huge, blend: huge }];
    input.look = { description: huge, fabric: huge, details: huge, notes: huge, season: huge };
    input.createdAt = huge;
    input.stage = { background: huge, color: huge };
    const started = performance.now();
    const { ok, project } = validateProject(input);
    expect(performance.now() - started).toBeLessThan(1500);
    expect(ok).toBe(true);
    expect(project.id).toMatch(/^prj_[a-z0-9]{12}$/);
    expect(project.regions.collar.prints).toEqual([]);
    expect(project.motifs.front[0]).toMatchObject({ clip: 'garment', groupId: null, blend: 'source-over' });
    expect(project.motifs.front[0].name).toHaveLength(60);
    expect(project.look.description).toHaveLength(CAPS.descriptionLength);
    expect(project.look.fabric).toHaveLength(CAPS.fieldLength);
  });

  it('checks asset existence only when hasAsset is given', () => {
    const input = roundTrip(createProject({ garmentId: 'kurta' }));
    input.motifs.front = [{ source: { kind: 'asset', assetId: 'ast_abcdef123' } }];
    expect(validateProject(input).project.motifs.front).toHaveLength(1);
    expect(validateProject(input, { hasAsset: () => false }).project.motifs.front).toHaveLength(0);
    expect(validateProject(input, { hasAsset: (id) => id === 'ast_abcdef123' }).project.motifs.front).toHaveLength(1);
  });

  it('fills missing regions and borders from garment defaults', () => {
    const input = roundTrip(createProject({ garmentId: 'kurta' }));
    delete input.regions;
    input.borders = 'bad';
    const { ok, project } = validateProject(input);
    expect(ok).toBe(true);
    expect(project.regions['front-body'].color).toBe('#70213f');
    expect(project.borders['bottom-border'].visible).toBe(true);
  });
});

describe('validateCollection', () => {
  it('rejects objects with a foreign prototype', () => {
    expect(validateCollection(Object.create({ polluted: true })).ok).toBe(false);
    expect(validateProject(Object.create({ garmentId: 'kurta' })).ok).toBe(false);
  });

  it('repairs a hostile collection', () => {
    const { ok, collection } = validateCollection({
      id: 'col_<script>',
      name: '\u0000',
      description: 'd'.repeat(5000),
      season: 'monsoon',
      projectIds: ['prj_aaaaaa', 'prj_aaaaaa', 'prj_bbbbbb', 42, '__proto__', ...Array.from({ length: 200 }, (_, i) => `prj_${String(i).padStart(6, '0')}`)],
      coverProjectId: 'prj_zzzzzz',
      ...JSON.parse('{"__proto__":{"polluted":true}}'),
    });
    expect(ok).toBe(true);
    expect(collection.id).toMatch(/^col_/);
    expect(collection.name).toBe('Untitled collection');
    expect(collection.description).toHaveLength(CAPS.descriptionLength);
    expect(collection.season).toBeNull();
    expect(collection.projectIds).toHaveLength(CAPS.collectionLooks);
    expect(collection.projectIds.slice(0, 2)).toEqual(['prj_aaaaaa', 'prj_bbbbbb']);
    expect(collection.coverProjectId).toBeNull();
  });
  it('keeps a valid cover and rejects non-objects', () => {
    const { collection } = validateCollection({ id: 'col_abcdef', name: 'Monsoon', projectIds: ['prj_aaaaaa'], coverProjectId: 'prj_aaaaaa', season: 'festive' });
    expect(collection).toMatchObject({ id: 'col_abcdef', coverProjectId: 'prj_aaaaaa', season: 'festive' });
    expect(validateCollection('x').ok).toBe(false);
    expect(validateCollection([]).ok).toBe(false);
  });
});

describe('validateAsset', () => {
  const raster = { id: 'ast_abcdef', name: 'Block print', kind: 'raster', mime: 'image/png', dataUrl: PNG_URL, width: 100, height: 80, createdAt: '2026-01-01T00:00:00.000Z' };
  const vector = { id: 'ast_vector1', name: 'Vine', kind: 'vector', mime: 'image/svg+xml', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="#ABCDEF" d="M0 0h10v10z"/></svg>', colors: ['#ABCDEF', '#abcdef', 'nope'], width: 10, height: 10 };

  it('accepts valid raster and vector assets', () => {
    expect(validateAsset(raster)).toMatchObject({ ok: true, asset: raster });
    const result = validateAsset(vector);
    expect(result.ok).toBe(true);
    expect(result.asset.colors).toEqual(['#abcdef']);
  });

  it.each([
    ['remote url', { ...raster, dataUrl: 'https://evil.test/a.png' }],
    ['svg data url', { ...raster, dataUrl: 'data:image/svg+xml;base64,PHN2Zz4=' }],
    ['html data url', { ...raster, dataUrl: 'data:text/html;base64,PHNjcmlwdD4=' }],
    ['bad id', { ...raster, id: 'ast_../x' }],
    ['kind mismatch', { ...raster, kind: 'vector' }],
    ['unknown mime', { ...raster, mime: 'image/gif' }],
    ['oversized raster', { ...raster, width: CAPS.storedRasterMaxSide + 1 }],
    ['NaN size', { ...raster, height: NaN }],
    ['script in svg', { ...vector, svg: '<svg><script>alert(1)</script></svg>' }],
    ['handler in svg', { ...vector, svg: '<svg onload="alert(1)"></svg>' }],
    ['javascript href', { ...vector, svg: '<svg><a href="javascript:alert(1)"/></svg>' }],
    ['not svg', { ...vector, svg: '<html></html>' }],
  ])('rejects %s', (_label, input) => {
    expect(validateAsset(input).ok).toBe(false);
  });

  it('re-sanitises vector markup when a sanitiser is given', () => {
    const sanitizeSvg = vi.fn(() => ({ svg: '<svg viewBox="0 0 1 1"></svg>', colors: ['#111111'] }));
    const { asset } = validateAsset(vector, { sanitizeSvg });
    expect(sanitizeSvg).toHaveBeenCalledOnce();
    expect(asset.svg).toBe('<svg viewBox="0 0 1 1"></svg>');
    expect(asset.colors).toEqual(['#111111']);
    const throwing = () => {
      throw Object.assign(new Error('bad'), { code: 'upload/svg-unsafe' });
    };
    expect(validateAsset(vector, { sanitizeSvg: throwing })).toMatchObject({ ok: false, asset: null });
  });

  it('sanitises the display name', () => {
    const { asset } = validateAsset({ ...raster, name: '\u0000 ' + 'n'.repeat(400) });
    expect(asset.name).toHaveLength(60);
  });
});

describe('validateSavedMotif / validateProjectMeta / toProjectMeta', () => {
  it('saved motifs need a valid source', () => {
    expect(validateSavedMotif({ id: 'sav_abcdef', name: 'Star', source: star, colors: { primary: '#FFF' } })).toMatchObject({
      ok: true,
      savedMotif: { id: 'sav_abcdef', colors: { primary: '#ffffff' } },
    });
    expect(validateSavedMotif({ source: { kind: 'motif', motifId: 'nope' } }).ok).toBe(false);
  });

  it('project metas are validated cheaply', () => {
    const project = createProject({ garmentId: 'kurta', name: 'Rose' });
    expect(validateProjectMeta(roundTrip(project))).toEqual(toProjectMeta(project));
    expect(validateProjectMeta({ ...project, garmentId: 'nope' })).toBeNull();
    expect(validateProjectMeta({ ...project, id: 'bad' })).toBeNull();
    expect(validateProjectMeta({ ...project, name: 5, updatedAt: 'x' })).toMatchObject({
      name: 'Untitled kurta',
      updatedAt: new Date(0).toISOString(),
    });
  });
});
