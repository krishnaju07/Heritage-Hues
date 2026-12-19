import { describe, expect, it, vi } from 'vitest';
import { SCHEMA_VERSION } from '@/constants';
import { createCollection, createProject } from '@/model';
import { AppError } from '@/utils';
import { createKvStore } from './kvStore.js';
import { createAssetRepo, createCollectionRepo, createSavedMotifRepo } from './libraryRepos.js';
import { createProjectRepo, createThumbnailRepo } from './projectRepo.js';
import { isPersistent, checkPersistence } from './databases.js';

vi.mock('@/assets/garments', () => import('@/model/__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('@/model/__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('@/model/__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('@/model/__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('@/model/__fixtures__/textures.js'));

const PNG_URL = 'data:image/png;base64,iVBORw0KGgo=';
const tick = (ms = 2) => new Promise((resolve) => setTimeout(resolve, ms));

function repos() {
  const kv = { projects: createKvStore('t-projects'), thumbs: createKvStore('t-thumbs') };
  const thumbnails = createThumbnailRepo(kv.thumbs);
  return { kv, thumbnails, projects: createProjectRepo(kv.projects, thumbnails) };
}

describe('kv store fallback', () => {
  it('uses memory when IndexedDB is missing (jsdom), cloning values', async () => {
    const kv = createKvStore('t-memory');
    expect(kv.isPersistent()).toBe(false);
    expect(await kv.ready()).toBe(false);
    const value = { a: { b: 1 } };
    await kv.set('k', value);
    value.a.b = 2;
    const read = await kv.get('k');
    expect(read).toEqual({ a: { b: 1 } });
    read.a.b = 3;
    expect(await kv.get('k')).toEqual({ a: { b: 1 } });
    expect(await kv.entries()).toEqual([['k', { a: { b: 1 } }]]);
    await kv.delete('k');
    expect(await kv.get('k')).toBeUndefined();
    await kv.set('x', 1);
    await kv.clear();
    expect(await kv.entries()).toEqual([]);
  });

  it('falls back transparently when IndexedDB claims to exist but cannot open', async () => {
    const kv = createKvStore('t-broken', { indexedDbAvailable: () => true });
    expect(kv.isPersistent()).toBe(true);
    await kv.set('k', 1);
    expect(await kv.get('k')).toBe(1);
    expect(kv.isPersistent()).toBe(false);
  });

  it('reports non-cloneable values as a write failure', async () => {
    const kv = createKvStore('t-clone');
    await expect(kv.set('k', { fn: () => 1 })).rejects.toBeInstanceOf(AppError);
  });

  it('app databases report not persistent in jsdom', async () => {
    expect(isPersistent()).toBe(false);
    expect(await checkPersistence()).toBe(false);
  });
});

describe('projectRepo', () => {
  it('saves (validated, stamped) and reads back', async () => {
    const { projects } = repos();
    const project = createProject({ garmentId: 'kurta', name: 'Rose' });
    const stored = await projects.save({ ...project, updatedAt: '2000-01-01T00:00:00.000Z' });
    expect(stored.updatedAt > '2000').toBe(true);
    expect(await projects.get(project.id)).toEqual(stored);
    expect(await projects.save(stored, { touch: false })).toEqual(stored);
  });

  it('refuses to store invalid projects', async () => {
    const { projects } = repos();
    await expect(projects.save({ garmentId: 'nope' })).rejects.toMatchObject({
      code: 'storage/invalid-project',
    });
    await expect(projects.save(null)).rejects.toBeInstanceOf(AppError);
  });

  it('lists lightweight metas newest first', async () => {
    const { projects } = repos();
    const a = await projects.save(createProject({ garmentId: 'kurta', name: 'A' }));
    await tick();
    const b = await projects.save(createProject({ garmentId: 'shirt', name: 'B' }));
    const metas = await projects.list();
    expect(metas.map((m) => m.id)).toEqual([b.id, a.id]);
    expect(metas[0]).toEqual({
      id: b.id,
      name: 'B',
      garmentId: 'shirt',
      collectionId: null,
      updatedAt: b.updatedAt,
      look: { season: null },
    });
    expect(metas[0]).not.toHaveProperty('regions');
  });

  it('skips corrupted records in list and reports them on get', async () => {
    const { kv, projects } = repos();
    const good = await projects.save(createProject({ garmentId: 'kurta' }));
    const corrupt = createProject({ garmentId: 'kurta' });
    await kv.projects.set('prj_garbage1', 'not a project');
    await kv.projects.set('prj_unknown1', { ...corrupt, id: 'prj_unknown1', garmentId: 'gone' });
    await kv.projects.set('prj_future01', {
      ...corrupt,
      id: 'prj_future01',
      schemaVersion: SCHEMA_VERSION + 1,
    });
    await kv.projects.set('prj_mismatch', { ...corrupt });
    await kv.projects.set('__proto__', { ...corrupt });
    expect((await projects.list()).map((m) => m.id)).toEqual([good.id]);
    await expect(projects.get('prj_garbage1')).rejects.toMatchObject({ code: 'storage/corrupt' });
    await expect(projects.get('prj_future01')).rejects.toMatchObject({ code: 'storage/corrupt' });
    expect((await projects.get('prj_mismatch')).id).toBe('prj_mismatch');
  });

  it('repairs a damaged but recoverable record on read', async () => {
    const { kv, projects } = repos();
    const project = createProject({ garmentId: 'kurta' });
    await kv.projects.set(project.id, {
      ...project,
      regions: { collar: { color: 'javascript:alert(1)', opacity: NaN } },
    });
    const read = await projects.get(project.id);
    expect(read.regions.collar.color).toBe('#211c1a');
    expect(Object.keys(read.regions)).toHaveLength(4);
  });

  it('returns null for missing or malformed ids', async () => {
    const { projects } = repos();
    expect(await projects.get('prj_missing1')).toBeNull();
    expect(await projects.get('../etc')).toBeNull();
    expect(await projects.get(undefined)).toBeNull();
  });

  it('duplicates with a new id, name and thumbnail; remove deletes the thumbnail', async () => {
    const { projects, thumbnails } = repos();
    const original = await projects.save(
      createProject({ garmentId: 'kurta', name: 'Indigo', collectionId: 'col_abcdef' }),
    );
    await thumbnails.save(original.id, PNG_URL);
    const copy = await projects.duplicate(original.id);
    expect(copy.id).not.toBe(original.id);
    expect(copy).toMatchObject({ name: 'Indigo copy', collectionId: 'col_abcdef' });
    expect(await thumbnails.get(copy.id)).toBe(PNG_URL);
    const moved = await projects.duplicate(original.id, { name: 'Moved', collectionId: null });
    expect(moved).toMatchObject({ name: 'Moved', collectionId: null });
    await expect(projects.duplicate('prj_missing1')).rejects.toMatchObject({
      code: 'storage/not-found',
    });
    await projects.remove(copy.id);
    expect(await projects.get(copy.id)).toBeNull();
    expect(await thumbnails.get(copy.id)).toBeNull();
  });
});

describe('thumbnailRepo', () => {
  it('stores only safe image data URLs', async () => {
    const { kv, thumbnails } = repos();
    await thumbnails.save('prj_abcdef', PNG_URL);
    expect(await thumbnails.get('prj_abcdef')).toBe(PNG_URL);
    await expect(thumbnails.save('prj_abcdef', 'https://evil.test/a.png')).rejects.toMatchObject({
      code: 'storage/invalid-thumbnail',
    });
    await expect(thumbnails.save('bad', PNG_URL)).rejects.toBeInstanceOf(AppError);
    await kv.thumbs.set('prj_tampered', 'data:text/html;base64,PHNjcmlwdD4=');
    expect(await thumbnails.get('prj_tampered')).toBeNull();
  });
});

describe('collectionRepo', () => {
  it('saves with an updatedAt stamp, lists newest first, skips corrupted records', async () => {
    const kv = createKvStore('t-collections');
    const repo = createCollectionRepo(kv);
    const a = await repo.save(createCollection({ name: 'Monsoon' }));
    await tick();
    const b = await repo.save(createCollection({ name: 'Festive' }));
    await kv.set('col_corrupt1', 42);
    await kv.set('col_wrongkey', { ...a });
    expect((await repo.list()).map((c) => c.name)).toEqual(['Festive', 'Monsoon']);
    expect(await repo.get(b.id)).toEqual(b);
    expect(await repo.get('col_corrupt1')).toBeNull();
    await expect(repo.save('x')).rejects.toMatchObject({ code: 'storage/invalid-collection' });
    await repo.remove(a.id);
    expect(await repo.get(a.id)).toBeNull();
  });
});

describe('assetRepo', () => {
  const raster = {
    id: 'ast_raster01',
    name: 'Block',
    kind: 'raster',
    mime: 'image/png',
    dataUrl: PNG_URL,
    width: 10,
    height: 10,
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  it('round-trips assets and re-sanitises vectors on read', async () => {
    const kv = createKvStore('t-assets');
    const repo = createAssetRepo(kv);
    await repo.save(raster);
    await kv.set('ast_vector01', {
      id: 'ast_vector01',
      name: 'Tampered',
      kind: 'vector',
      mime: 'image/svg+xml',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><image href="https://evil.test/t.png"/><path d="M0 0h1v1z" fill="#ABC"/></svg>',
      width: 10,
      height: 10,
      createdAt: '2026-02-01T00:00:00.000Z',
    });
    await kv.set('ast_badraster', {
      ...raster,
      id: 'ast_badraster',
      dataUrl: 'https://evil.test/x.png',
    });
    await kv.set('ast_handler1', {
      ...raster,
      id: 'ast_handler1',
      kind: 'vector',
      mime: 'image/svg+xml',
      svg: '<svg onload="alert(1)"></svg>',
    });
    const list = await repo.list();
    expect(list.map((a) => a.id)).toEqual(['ast_vector01', 'ast_raster01']);
    expect(list[0].svg).not.toContain('evil');
    expect(list[0].colors).toEqual(['#aabbcc']);
    expect(await repo.get('ast_badraster')).toBeNull();
    await expect(repo.save({ ...raster, dataUrl: 'javascript:alert(1)' })).rejects.toMatchObject({
      code: 'storage/invalid-asset',
    });
  });
});

describe('savedMotifRepo', () => {
  it('validates entries', async () => {
    const kv = createKvStore('t-saved');
    const repo = createSavedMotifRepo(kv);
    const saved = await repo.save({
      id: 'sav_abcdef',
      name: 'Star',
      source: { kind: 'motif', motifId: 'ajrakh-eight-point-star' },
      colors: {},
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    expect(await repo.list()).toEqual([saved]);
    await expect(
      repo.save({ id: 'sav_abcdef', source: { kind: 'motif', motifId: 'gone' } }),
    ).rejects.toBeInstanceOf(AppError);
    await kv.set('sav_corrupt1', { id: 'sav_corrupt1', source: { kind: 'url', url: 'x' } });
    expect(await repo.list()).toHaveLength(1);
  });
});
