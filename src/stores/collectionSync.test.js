/*
 * The collection store's lists follow project saves made elsewhere (autosave,
 * ⌘S, the studio's create) without a reload; load() is shared by concurrent
 * callers; updateLookMeta edits look details through the project edit path.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createProject, renameProject, toProjectMeta } from '@/model';
import { startAutosave } from '@/services/autosave';
import { clearAllStorage, collectionRepo, projectRepo } from '@/services/storage';
import { useCollectionStore } from './collectionStore.js';
import { notifyProjectSaved } from './projectSaves.js';
import { useProjectStore } from './projectStore.js';

vi.mock('@/assets/garments', () => import('@/model/__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('@/model/__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('@/model/__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('@/model/__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('@/model/__fixtures__/textures.js'));

const collections = () => useCollectionStore.getState();
const studio = () => useProjectStore.getState();
const metaOf = (id) => collections().projects.find((m) => m.id === id) ?? null;

beforeEach(async () => {
  studio().close();
  await clearAllStorage();
  useCollectionStore.setState({ collections: [], projects: [], status: 'idle', error: null });
});
afterEach(() => vi.restoreAllMocks());

describe('lists follow project saves', () => {
  it('an autosaved rename in the studio updates the meta, newest first', async () => {
    const older = await projectRepo.save(createProject({ garmentId: 'shirt', name: 'Older' }));
    const id = await collections().createLook(null, { garmentId: 'kurta', name: 'Draft' });
    await collections().load();
    await studio().load(id);
    const autosave = startAutosave(useProjectStore, { target: null, doc: null });
    try {
      studio().apply(renameProject, 'Night bloom');
      await autosave.flush();
    } finally {
      await autosave.stop();
    }
    const stored = await projectRepo.get(id);
    expect(metaOf(id)).toEqual(toProjectMeta(stored));
    expect(collections().projects.map((m) => m.id)).toEqual([id, older.id]);
  });

  it('a design created in the studio and a ⌘S save show up without a reload', async () => {
    await collections().load();
    const id = await studio().create({ garmentId: 'kurta', name: 'Fresh' });
    expect(metaOf(id)).toMatchObject({ name: 'Fresh', garmentId: 'kurta' });
    studio().apply(renameProject, 'Fresh, saved');
    const stored = await studio().saveNow();
    expect(metaOf(id)).toEqual(toProjectMeta(stored));
  });

  it('a project saved into a collection joins its order (and the repair is stored)', async () => {
    const col = await collections().createCollection({ name: 'Monsoon' });
    await collections().load();
    const project = await projectRepo.save(
      createProject({ garmentId: 'kurta', collectionId: col.id }),
    );
    notifyProjectSaved(project);
    expect(collections().collections[0].projectIds).toEqual([project.id]);
    await vi.waitFor(async () =>
      expect((await collectionRepo.get(col.id)).projectIds).toEqual([project.id]),
    );
  });

  it('ignores saves before the first load, stale and invalid records, and deleted looks', async () => {
    const id = await studio().create({ garmentId: 'kurta', name: 'Early' });
    expect(collections().projects).toEqual([]);
    await collections().load();
    expect(metaOf(id).name).toBe('Early');

    const current = metaOf(id);
    notifyProjectSaved({
      ...studio().project,
      name: 'Stale',
      updatedAt: '2000-01-01T00:00:00.000Z',
    });
    notifyProjectSaved({ id: 'prj_bogus00001', garmentId: 'unknown' });
    expect(metaOf(id)).toBe(current);
    expect(collections().projects).toHaveLength(1);

    const snapshot = studio().project;
    await collections().removeLook(id);
    notifyProjectSaved({ ...snapshot, updatedAt: new Date(Date.now() + 1000).toISOString() });
    expect(metaOf(id)).toBeNull();
  });
});

describe('load()', () => {
  it('concurrent calls share one storage read', async () => {
    const list = vi.spyOn(projectRepo, 'list');
    const first = collections().load();
    const second = collections().load();
    expect(second).toBe(first);
    await Promise.all([first, second]);
    expect(list).toHaveBeenCalledTimes(1);
    expect(collections().status).toBe('ready');
    await collections().load();
    expect(list).toHaveBeenCalledTimes(2);
  });

  it('a save that lands while the read is in flight is not lost', async () => {
    const project = await projectRepo.save(createProject({ garmentId: 'kurta', name: 'Before' }));
    const staleList = await projectRepo.list();
    let release;
    vi.spyOn(projectRepo, 'list').mockImplementation(
      () => new Promise((resolve) => (release = () => resolve(staleList))),
    );
    const loading = collections().load();
    const renamed = await projectRepo.save(renameProject(project, 'After'));
    notifyProjectSaved(renamed);
    await vi.waitFor(() => expect(release).toBeTypeOf('function'));
    release();
    await loading;
    expect(metaOf(project.id)).toEqual(toProjectMeta(renamed));
  });
});

describe('updateLookMeta', () => {
  it('saves sanitised look details of a stored look and refreshes its meta', async () => {
    const id = await collections().createLook(null, { garmentId: 'kurta', name: 'Look' });
    await collections().load();
    const stored = await collections().updateLookMeta(id, {
      season: 'festive',
      fabric: '  Silk\u0000 ',
      notes: 'n'.repeat(5000),
      unknown: 'dropped',
    });
    expect(stored.look).toMatchObject({ season: 'festive', fabric: 'Silk' });
    expect(stored.look.notes.length).toBeLessThan(5000);
    expect(stored.look).not.toHaveProperty('unknown');
    expect((await projectRepo.get(id)).look).toEqual(stored.look);
    expect(metaOf(id)).toEqual(toProjectMeta(stored));
  });

  it('goes through the studio when the look is open (one undo step, saved now)', async () => {
    const id = await collections().createLook(null, { garmentId: 'kurta' });
    await collections().load();
    await studio().load(id);
    const stored = await collections().updateLookMeta(id, { season: 'festive' });
    expect(studio().project.look.season).toBe('festive');
    expect(studio().past).toHaveLength(1);
    expect(studio().persisted).toBe(studio().project);
    expect((await projectRepo.get(id)).look.season).toBe('festive');
    expect(metaOf(id)).toEqual(toProjectMeta(stored));
  });

  it('rejects a look that no longer exists', async () => {
    await expect(
      collections().updateLookMeta('prj_missing001', { season: 'festive' }),
    ).rejects.toMatchObject({ code: 'collection/look-missing' });
  });
});
