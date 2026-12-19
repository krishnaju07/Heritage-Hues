import { describe, expect, it, vi } from 'vitest';
import { CAPS } from '@/constants';
import { createProject } from './factories.js';
import {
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
      projectIds: [
        'prj_aaaaaa',
        'prj_aaaaaa',
        'prj_bbbbbb',
        42,
        '__proto__',
        ...Array.from({ length: 200 }, (_, i) => `prj_${String(i).padStart(6, '0')}`),
      ],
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
    const { collection } = validateCollection({
      id: 'col_abcdef',
      name: 'Monsoon',
      projectIds: ['prj_aaaaaa'],
      coverProjectId: 'prj_aaaaaa',
      season: 'festive',
    });
    expect(collection).toMatchObject({
      id: 'col_abcdef',
      coverProjectId: 'prj_aaaaaa',
      season: 'festive',
    });
    expect(validateCollection('x').ok).toBe(false);
    expect(validateCollection([]).ok).toBe(false);
  });
});

describe('validateAsset', () => {
  const raster = {
    id: 'ast_abcdef',
    name: 'Block print',
    kind: 'raster',
    mime: 'image/png',
    dataUrl: PNG_URL,
    width: 100,
    height: 80,
    createdAt: '2026-01-01T00:00:00.000Z',
  };
  const vector = {
    id: 'ast_vector1',
    name: 'Vine',
    kind: 'vector',
    mime: 'image/svg+xml',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="#ABCDEF" d="M0 0h10v10z"/></svg>',
    colors: ['#ABCDEF', '#abcdef', 'nope'],
    width: 10,
    height: 10,
  };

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
    const sanitizeSvg = vi.fn(() => ({
      svg: '<svg viewBox="0 0 1 1"></svg>',
      colors: ['#111111'],
    }));
    const { asset } = validateAsset(vector, { sanitizeSvg });
    expect(sanitizeSvg).toHaveBeenCalledOnce();
    expect(asset.svg).toBe('<svg viewBox="0 0 1 1"></svg>');
    expect(asset.colors).toEqual(['#111111']);
    const throwing = () => {
      throw Object.assign(new Error('bad'), { code: 'upload/svg-unsafe' });
    };
    expect(validateAsset(vector, { sanitizeSvg: throwing })).toMatchObject({
      ok: false,
      asset: null,
    });
  });

  it('sanitises the display name', () => {
    const { asset } = validateAsset({ ...raster, name: '\u0000 ' + 'n'.repeat(400) });
    expect(asset.name).toHaveLength(60);
  });
});

describe('validateSavedMotif / validateProjectMeta / toProjectMeta', () => {
  it('saved motifs need a valid source', () => {
    expect(
      validateSavedMotif({
        id: 'sav_abcdef',
        name: 'Star',
        source: star,
        colors: { primary: '#FFF' },
      }),
    ).toMatchObject({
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
