import { describe, expect, it, vi } from 'vitest';
import { CAPS, LIMITS, SCHEMA_VERSION } from '@/constants';
import { createProject } from './factories.js';
import { isHexColor, normalizeHexColor, validateProject } from './validate.js';

vi.mock('@/assets/garments', () => import('./__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('./__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('./__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('./__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('./__fixtures__/textures.js'));

const star = { kind: 'motif', motifId: 'ajrakh-eight-point-star' };
const roundTrip = (value) => JSON.parse(JSON.stringify(value));

describe('isHexColor / normalizeHexColor', () => {
  it('accepts short and long hex in any case', () => {
    expect(isHexColor('#abc')).toBe(true);
    expect(isHexColor('#A1B2C3')).toBe(true);
    expect(normalizeHexColor('#ABC')).toBe('#aabbcc');
    expect(normalizeHexColor(' #A1B2C3 ')).toBe('#a1b2c3');
  });
  it('rejects everything else', () => {
    for (const bad of [
      'abc',
      '#abcd',
      '#12345g',
      'red',
      'rgb(0,0,0)',
      '#aabbccdd',
      null,
      12,
      {},
      '#'.repeat(1e6),
    ]) {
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
      expect(validateProject({ ...createProject({ garmentId: 'kurta' }), garmentId }).ok).toBe(
        false,
      );
    }
  });
  it('documents from a newer schema', () => {
    const result = validateProject({
      ...createProject({ garmentId: 'kurta' }),
      schemaVersion: SCHEMA_VERSION + 1,
    });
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
        {
          id: 'lyr_dup0001',
          source: star,
          size: Infinity,
          spacingX: -Infinity,
          rotation: 1e9,
          repeat: 'evil',
          blend: 'xor',
        },
        { id: 'lyr_dup0001', source: { kind: 'motif', motifId: 'unknown-motif' } },
        { id: 'lyr_x00002', source: { kind: 'asset', assetId: '../secret' } },
        { id: 'lyr_x00003', source: { kind: 'url', url: 'https://evil.test/x.png' } },
        {
          id: 'lyr_x00004',
          source: star,
          colors: JSON.parse('{"primary":"#FFF","__proto__":{"polluted":true},"ink":"bad"}'),
        },
        { id: 'lyr_x00005', source: star, colors: Object.create({ primary: '#000000' }) },
        'not a layer',
        ...Array.from({ length: 10 }, () => ({ source: star })),
      ],
    };
    base.regions.yoke = { color: '#000000' };
    base.regions.constructor = { color: '#000000' };
    delete base.regions.collar;
    base.borders['bottom-border'] = {
      width: '9999',
      layers: { length: 5 },
      lines: { outer: { width: -1 } },
      background: 'transparent',
    };
    base.motifs.front = [
      {
        id: 'mtf_abcdef',
        source: star,
        x: NaN,
        y: 1e12,
        width: 0,
        height: 1e9,
        rotation: 725,
        opacity: 2,
        clip: 'yoke',
        groupId: 'bad id',
      },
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
    expect(first).toMatchObject({
      id: 'lyr_dup0001',
      size: LIMITS.printSize.default,
      rotation: LIMITS.printRotation.max,
    });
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
    expect(Object.keys(project.regions)).toEqual([
      'front-body',
      'back-body',
      'collar',
      'left-sleeve',
    ]);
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
    expect(a).toMatchObject({
      id: 'mtf_abcdef',
      x: 600,
      y: 3000,
      width: LIMITS.motifSize.min,
      height: LIMITS.motifSize.max,
    });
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
    expect(project.look).toEqual({
      description: '',
      fabric: '',
      details: '',
      season: null,
      notes: 'ok',
    });
    expect(Date.parse(project.createdAt)).not.toBeNaN();
  });

  it('ignores prototype-polluting keys at the top level', () => {
    const input = JSON.parse(
      JSON.stringify(createProject({ garmentId: 'kurta' })).replace(
        '{',
        '{"__proto__":{"polluted":"yes"},"constructor":{"x":1},',
      ),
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
    input.regions.collar.prints = [
      { id: huge, source: { kind: 'motif', motifId: huge } },
      { source: { kind: 'asset', assetId: `ast_${huge}` } },
    ];
    input.motifs.front = [
      { id: huge, name: huge, source: star, clip: huge, groupId: huge, blend: huge },
    ];
    input.look = { description: huge, fabric: huge, details: huge, notes: huge, season: huge };
    input.createdAt = huge;
    input.stage = { background: huge, color: huge };
    const started = performance.now();
    const { ok, project } = validateProject(input);
    expect(performance.now() - started).toBeLessThan(1500);
    expect(ok).toBe(true);
    expect(project.id).toMatch(/^prj_[a-z0-9]{12}$/);
    expect(project.regions.collar.prints).toEqual([]);
    expect(project.motifs.front[0]).toMatchObject({
      clip: 'garment',
      groupId: null,
      blend: 'source-over',
    });
    expect(project.motifs.front[0].name).toHaveLength(60);
    expect(project.look.description).toHaveLength(CAPS.descriptionLength);
    expect(project.look.fabric).toHaveLength(CAPS.fieldLength);
  });

  it('checks asset existence only when hasAsset is given', () => {
    const input = roundTrip(createProject({ garmentId: 'kurta' }));
    input.motifs.front = [{ source: { kind: 'asset', assetId: 'ast_abcdef123' } }];
    expect(validateProject(input).project.motifs.front).toHaveLength(1);
    expect(validateProject(input, { hasAsset: () => false }).project.motifs.front).toHaveLength(0);
    expect(
      validateProject(input, { hasAsset: (id) => id === 'ast_abcdef123' }).project.motifs.front,
    ).toHaveLength(1);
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
