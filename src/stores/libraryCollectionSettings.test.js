import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CAPS, STORAGE_KEYS } from '@/constants';
import { createProject } from '@/model';
import { clearAllStorage, collectionRepo, projectRepo } from '@/services/storage';
import { AppError } from '@/utils';
import { reconcileCollections, reorderIds, unfiledProjects } from './collectionMembership.js';
import { useCollectionStore } from './collectionStore.js';
import { getLibraryAsset, useLibraryStore } from './libraryStore.js';
import { useProjectStore } from './projectStore.js';
import { readStoredTheme, useSettingsStore } from './settingsStore.js';

vi.mock('@/assets/garments', () => import('@/model/__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('@/model/__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('@/model/__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('@/model/__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('@/model/__fixtures__/textures.js'));

const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0h10v10z" fill="#123456"/></svg>';
const svgFile = (name = 'Vine.svg') => new File([SVG], name, { type: 'image/svg+xml' });
const library = () => useLibraryStore.getState();
const collections = () => useCollectionStore.getState();

beforeEach(async () => {
  useProjectStore.getState().close();
  await clearAllStorage();
  useLibraryStore.setState({
    assets: [],
    savedMotifs: [],
    status: 'idle',
    error: null,
    uploadErrors: [],
  });
  useCollectionStore.setState({ collections: [], projects: [], status: 'idle', error: null });
});

describe('useLibraryStore', () => {
  it('uploads, renames, saves motifs, removes (with dependent saved motifs)', async () => {
    const [asset] = await library().upload([svgFile()]);
    expect(asset).toMatchObject({ kind: 'vector', name: 'Vine', colors: ['#123456'] });
    expect(library().assets).toEqual([asset]);
    expect(getLibraryAsset(asset.id)).toBe(asset);
    expect(getLibraryAsset('ast_missing1')).toBeNull();
    const renamed = await library().renameAsset(asset.id, '  Lotus\u0000 vine ');
    expect(renamed.name).toBe('Lotus vine');
    expect(await library().renameAsset(asset.id, '   ')).toBe(renamed);
    await expect(library().renameAsset('ast_missing1', 'x')).rejects.toMatchObject({
      code: 'library/not-found',
    });
    const saved = await library().saveMotif({
      name: 'Mine',
      source: { kind: 'asset', assetId: asset.id },
      colors: { primary: '#fff' },
    });
    await library().saveMotif({ source: { kind: 'motif', motifId: 'kalamkari-peacock' } });
    expect(library().savedMotifs).toHaveLength(2);
    await expect(
      library().saveMotif({ source: { kind: 'asset', assetId: 'ast_missing1' } }),
    ).rejects.toBeInstanceOf(AppError);
    await library().removeAsset(asset.id);
    expect(library().assets).toEqual([]);
    expect(library().savedMotifs.map((m) => m.id)).not.toContain(saved.id);
    useLibraryStore.setState({ assets: [], savedMotifs: [] });
    await library().load();
    expect(library()).toMatchObject({ status: 'ready', assets: [] });
    expect(library().savedMotifs).toHaveLength(1);
  });

  it('keeps going after a failed file and reports it; throws when nothing was added', async () => {
    const onError = vi.fn();
    const png = new File(
      [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
      'broken.png',
      { type: 'image/png' },
    );
    const added = await library().upload([png, svgFile('Ok.svg')], { onError });
    expect(added).toHaveLength(1);
    expect(onError).toHaveBeenCalledWith(expect.any(AppError), png);
    expect(library().uploadErrors).toEqual([
      { fileName: 'broken.png', error: expect.objectContaining({ code: 'upload/corrupt' }) },
    ]);
    expect(library().uploading.active).toBe(false);
    await expect(library().upload([png])).rejects.toMatchObject({ code: 'upload/corrupt' });
    await expect(
      library().upload(Array.from({ length: 21 }, () => svgFile())),
    ).rejects.toMatchObject({ code: 'upload/too-many-files' });
  });
});

describe('collection membership helpers', () => {
  const meta = (id, collectionId, updatedAt = '2026-01-01') => ({
    id,
    collectionId,
    updatedAt,
    name: id,
  });
  it('reconcile keeps order, drops strays, appends members, clears stale covers', () => {
    const col = {
      id: 'col_aaaaaa',
      projectIds: ['prj_b', 'prj_gone', 'prj_a'],
      coverProjectId: 'prj_gone',
    };
    const metas = [
      meta('prj_a', 'col_aaaaaa'),
      meta('prj_b', 'col_aaaaaa'),
      meta('prj_c', 'col_aaaaaa', '2025-01-01'),
      meta('prj_d', null),
    ];
    const {
      collections: [fixed],
      changed,
    } = reconcileCollections([col], metas);
    expect(fixed.projectIds).toEqual(['prj_b', 'prj_a', 'prj_c']);
    expect(fixed.coverProjectId).toBeNull();
    expect(changed).toHaveLength(1);
    expect(reconcileCollections([fixed], metas).changed).toHaveLength(0);
    expect(
      unfiledProjects([fixed], [...metas, meta('prj_e', 'col_deleted')]).map((m) => m.id),
    ).toEqual(['prj_d', 'prj_e']);
    expect(reorderIds(['a', 'b', 'c'], ['c', 'x', 'c', 'a'])).toEqual(['c', 'a', 'b']);
  });
});

describe('useCollectionStore', () => {
  it('creates collections and looks, duplicates, renames, reorders, moves and removes', async () => {
    const monsoon = await collections().createCollection({ name: 'Monsoon', season: 'festive' });
    const winter = await collections().createCollection({ name: 'Winter' });
    const a = await collections().createLook(monsoon.id, { garmentId: 'kurta', name: 'A' });
    const b = await collections().createLook(monsoon.id, { garmentId: 'shirt', name: 'B' });
    expect(collections().collections.find((c) => c.id === monsoon.id).projectIds).toEqual([a, b]);
    const copy = await collections().duplicateLook(a);
    expect(collections().collections.find((c) => c.id === monsoon.id).projectIds).toEqual([
      a,
      copy,
      b,
    ]);
    await collections().renameLook(copy, 'A, again');
    expect((await projectRepo.get(copy)).name).toBe('A, again');
    expect(collections().projects.find((m) => m.id === copy).name).toBe('A, again');
    await collections().reorderLooks(monsoon.id, [b, a]);
    expect(collections().collections.find((c) => c.id === monsoon.id).projectIds).toEqual([
      b,
      a,
      copy,
    ]);
    await collections().updateCollection(monsoon.id, {
      coverProjectId: b,
      name: ' Monsoon 26 ',
      projectIds: [],
    });
    expect(collections().collections.find((c) => c.id === monsoon.id)).toMatchObject({
      name: 'Monsoon 26',
      coverProjectId: b,
      projectIds: [b, a, copy],
    });
    await collections().moveLook(b, winter.id);
    expect((await projectRepo.get(b)).collectionId).toBe(winter.id);
    expect(collections().collections.find((c) => c.id === monsoon.id)).toMatchObject({
      projectIds: [a, copy],
      coverProjectId: null,
    });
    expect(collections().collections.find((c) => c.id === winter.id).projectIds).toEqual([b]);
    await collections().removeLook(copy);
    expect(await projectRepo.get(copy)).toBeNull();
    expect(collections().collections.find((c) => c.id === monsoon.id).projectIds).toEqual([a]);
    await collections().removeCollection(monsoon.id);
    expect((await projectRepo.get(a)).collectionId).toBeNull();
    expect(await collectionRepo.get(monsoon.id)).toBeNull();
    expect(collections().projects.find((m) => m.id === a).collectionId).toBeNull();
  });

  it('routes edits of the open project through the project store', async () => {
    const col = await collections().createCollection({ name: 'Open' });
    const id = await collections().createLook(col.id, { garmentId: 'kurta' });
    await useProjectStore.getState().load(id);
    await collections().renameLook(id, 'Renamed while open');
    expect(useProjectStore.getState().project.name).toBe('Renamed while open');
    expect(useProjectStore.getState().past).toHaveLength(1);
    expect((await projectRepo.get(id)).name).toBe('Renamed while open');
    await collections().removeLook(id);
    expect(useProjectStore.getState().project).toBeNull();
  });

  it('load reconciles membership and saves repairs', async () => {
    const col = await collectionRepo.save({
      id: 'col_stored1',
      name: 'Stored',
      projectIds: ['prj_gone00'],
    });
    const project = await projectRepo.save(
      createProject({ garmentId: 'kurta', collectionId: col.id }),
    );
    await collections().load();
    expect(collections().status).toBe('ready');
    expect(collections().collections[0].projectIds).toEqual([project.id]);
    expect((await collectionRepo.get(col.id)).projectIds).toEqual([project.id]);
  });

  it('enforces errors: missing collections and looks, full collections', async () => {
    await expect(
      collections().createLook('col_missing1', { garmentId: 'kurta' }),
    ).rejects.toMatchObject({ code: 'collection/not-found' });
    await expect(collections().renameLook('prj_missing1', 'x')).rejects.toMatchObject({
      code: 'collection/look-missing',
    });
    await expect(collections().updateCollection('col_missing1', {})).rejects.toMatchObject({
      code: 'collection/not-found',
    });
    const col = await collections().createCollection({ name: 'Full' });
    useCollectionStore.setState({
      collections: [
        {
          ...col,
          projectIds: Array.from(
            { length: CAPS.collectionLooks },
            (_, i) => `prj_${String(i).padStart(6, '0')}`,
          ),
        },
      ],
    });
    await expect(collections().createLook(col.id, { garmentId: 'kurta' })).rejects.toMatchObject({
      code: 'collection/full',
    });
    const unfiled = await collections().createLook(null, { garmentId: 'shirt' });
    expect(collections().projects[0].id).toBe(unfiled);
  });

  it('remixSampleLook creates an unfiled project from the look', async () => {
    const look = {
      number: '03',
      title: 'Indigo Dusk',
      description: 'Deep indigo with madder borders.',
      fabric: ['Ajrakh cotton'],
      details: ['Mandarin collar'],
      season: 'autumn-winter',
      remix: {
        garmentId: 'kurta',
        name: 'Indigo Dusk',
        design: { regions: { 'front-body': { color: '#1f2a44' } } },
      },
    };
    const id = await collections().remixSampleLook(look);
    const project = await projectRepo.get(id);
    expect(project).toMatchObject({
      name: 'Indigo Dusk',
      collectionId: null,
      look: { season: 'autumn-winter', fabric: 'Ajrakh cotton' },
    });
    expect(project.regions['front-body'].color).toBe('#1f2a44');
    expect(collections().projects[0].id).toBe(id);
    await expect(collections().remixSampleLook({ title: 'Broken' })).rejects.toMatchObject({
      code: 'lookbook/invalid-look',
    });
  });
});

describe('useSettingsStore', () => {
  it('reads, validates and persists the theme', () => {
    localStorage.setItem(STORAGE_KEYS.theme, 'neon');
    expect(readStoredTheme()).toBe('light');
    localStorage.setItem(STORAGE_KEYS.theme, 'dark');
    expect(readStoredTheme()).toBe('dark');
    expect(
      readStoredTheme({
        getItem: () => {
          throw new DOMException('blocked', 'SecurityError');
        },
      }),
    ).toBe('light');
    // light is the default now, so change away from it first to prove persistence.
    useSettingsStore.getState().setTheme('dark');
    expect(localStorage.getItem(STORAGE_KEYS.theme)).toBe('dark');
    useSettingsStore.getState().setTheme('light');
    expect(useSettingsStore.getState().theme).toBe('light');
    expect(localStorage.getItem(STORAGE_KEYS.theme)).toBe('light');
    useSettingsStore.getState().setTheme('sepia');
    expect(useSettingsStore.getState().theme).toBe('light');
  });

  it('follows other tabs through the storage event', () => {
    useSettingsStore.getState().setTheme('light');
    window.dispatchEvent(
      new StorageEvent('storage', { key: STORAGE_KEYS.theme, newValue: 'dark' }),
    );
    expect(useSettingsStore.getState().theme).toBe('dark');
    window.dispatchEvent(
      new StorageEvent('storage', { key: STORAGE_KEYS.theme, newValue: '<script>' }),
    );
    expect(useSettingsStore.getState().theme).toBe('light');
  });
});
