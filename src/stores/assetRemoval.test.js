/*
 * Deleting an upload takes it off the open design (one undo step), off every
 * stored design, and out of undo / redo: history cannot restore a reference
 * to an upload that no longer exists.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addMotif,
  addPrintLayer,
  createProject,
  listUsedAssetIds,
  toProjectMeta,
  updateRegion,
} from '@/model';
import { clearAllStorage, projectRepo } from '@/services/storage';
import { removeAssetFromStoredProjects } from './assetCleanup.js';
import { useCollectionStore } from './collectionStore.js';
import { useLibraryStore } from './libraryStore.js';
import { useProjectStore } from './projectStore.js';

vi.mock('@/assets/garments', () => import('@/model/__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('@/model/__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('@/model/__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('@/model/__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('@/model/__fixtures__/textures.js'));

const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0h10v10z" fill="#123456"/></svg>';
const svgFile = (name) => new File([SVG], name, { type: 'image/svg+xml' });
const library = () => useLibraryStore.getState();
const studio = () => useProjectStore.getState();
const asset = (assetId) => ({ kind: 'asset', assetId });
const collarColor = () => studio().project.regions.collar.color;

/** Upload two vector files and return their ids. */
async function uploadTwo() {
  const [a, b] = await library().upload([svgFile('Vine.svg'), svgFile('Bud.svg')]);
  return [a.id, b.id];
}

beforeEach(async () => {
  studio().close();
  await clearAllStorage();
  useLibraryStore.setState({ assets: [], savedMotifs: [], status: 'idle', error: null });
  useCollectionStore.setState({ collections: [], projects: [], status: 'idle', error: null });
});

describe('useLibraryStore.removeAsset', () => {
  it('takes the upload off the open design in one undo step and off stored designs', async () => {
    const [gone, kept] = await uploadTwo();
    let other = createProject({ garmentId: 'shirt' });
    other = addPrintLayer(other, 'front-body', { source: asset(gone) });
    other = addMotif(other, 'back', { source: asset(gone) });
    other = await projectRepo.save(other);
    await useCollectionStore.getState().load();

    await studio().create({ garmentId: 'kurta' });
    studio().apply(addPrintLayer, 'collar', { source: asset(gone) });
    studio().apply(addMotif, 'front', { source: asset(kept) });
    studio().apply(addMotif, 'front', { source: asset(gone) });
    const steps = studio().past.length;

    await library().removeAsset(gone);

    expect(listUsedAssetIds(studio().project)).toEqual([kept]);
    expect(studio().past).toHaveLength(steps + 1);
    const cleaned = await projectRepo.get(other.id);
    expect(listUsedAssetIds(cleaned)).toEqual([]);
    expect(cleaned.regions['front-body'].prints).toHaveLength(0);
    expect(useCollectionStore.getState().projects.find((m) => m.id === other.id)).toEqual(
      toProjectMeta(cleaned),
    );
    expect(library().assets.map((a) => a.id)).toEqual([kept]);
  });

  it('deleting an unused upload leaves the open design and its history alone', async () => {
    const [unused] = await uploadTwo();
    await studio().create({ garmentId: 'kurta' });
    studio().apply(updateRegion, 'collar', { color: '#123456' });
    const project = studio().project;
    await library().removeAsset(unused);
    expect(studio().project).toBe(project);
    expect(studio().past).toHaveLength(1);
  });
});

describe('undo / redo after deleting an upload', () => {
  it('never restore the deleted upload and skip the step that only removed it', async () => {
    const [gone] = await uploadTwo();
    await studio().create({ garmentId: 'kurta' });
    const original = studio().project;
    studio().apply(addPrintLayer, 'collar', { source: asset(gone) });
    studio().apply(updateRegion, 'collar', { color: '#123456' });
    await library().removeAsset(gone);
    const afterDelete = studio().project;

    expect(studio().undo()).toBe(true);
    expect(listUsedAssetIds(studio().project)).toEqual([]);
    expect(collarColor()).toBe(original.regions.collar.color);

    expect(studio().redo()).toBe(true);
    expect(studio().project).toBe(afterDelete);
    expect(collarColor()).toBe('#123456');
    expect(studio().redo()).toBe(false);

    while (studio().undo());
    expect(listUsedAssetIds(studio().project)).toEqual([]);
    while (studio().redo());
    expect(listUsedAssetIds(studio().project)).toEqual([]);
  });

  it('check sources against the loaded library; before it loads, unknown uploads stay', async () => {
    const stray = 'ast_elsewhere01';
    await studio().create({ garmentId: 'kurta' });
    studio().apply(addPrintLayer, 'collar', { source: asset(stray) });
    studio().apply(updateRegion, 'collar', { color: '#123456' });
    studio().undo();
    expect(listUsedAssetIds(studio().project)).toEqual([stray]);

    studio().redo();
    await library().load();
    expect(library().status).toBe('ready');
    studio().undo();
    expect(listUsedAssetIds(studio().project)).toEqual([]);
  });
});

describe('removeAssetFromStoredProjects', () => {
  const gone = 'ast_gone000001';
  const using = (id) => ({
    ...addPrintLayer(createProject({ garmentId: 'kurta' }), 'collar', {
      source: asset(gone),
    }),
    id,
  });

  it('cleans each design that uses the upload, skips the open one and survives failures', async () => {
    const designs = {
      prj_open000001: using('prj_open000001'),
      prj_broken0001: null,
      prj_clean00001: createProject({ garmentId: 'kurta' }),
      prj_using00001: using('prj_using00001'),
    };
    const repo = {
      list: vi.fn(async () => Object.keys(designs).map((id) => ({ id }))),
      get: vi.fn(async (id) => {
        if (!designs[id]) throw new Error('corrupt');
        return designs[id];
      }),
      save: vi.fn(async (project) => project),
    };
    const changed = await removeAssetFromStoredProjects(gone, { skipId: 'prj_open000001', repo });
    expect(changed).toEqual(['prj_using00001']);
    expect(repo.get).not.toHaveBeenCalledWith('prj_open000001');
    expect(repo.save).toHaveBeenCalledOnce();
    expect(listUsedAssetIds(repo.save.mock.calls[0][0])).toEqual([]);
  });

  it('gives up quietly when the list cannot be read', async () => {
    const repo = { list: vi.fn(async () => Promise.reject(new Error('blocked'))) };
    await expect(removeAssetFromStoredProjects(gone, { repo })).resolves.toEqual([]);
  });
});
