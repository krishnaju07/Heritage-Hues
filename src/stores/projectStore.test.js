import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CAPS } from '@/constants';
import { createProject, renameProject, updateRegion } from '@/model';
import { clearAllStorage, projectRepo } from '@/services/storage';
import { AppError } from '@/utils';
import { MERGE_WINDOW_MS } from './history.js';
import { projectActions } from './projectActions.js';
import { useProjectStore } from './projectStore.js';

vi.mock('@/assets/garments', () => import('@/model/__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('@/model/__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('@/model/__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('@/model/__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('@/model/__fixtures__/textures.js'));

const store = () => useProjectStore.getState();
const color = () => store().project.regions.collar.color;
const open = () => store().replace(createProject({ garmentId: 'kurta' }));

beforeEach(async () => {
  store().close();
  await clearAllStorage();
});
afterEach(() => vi.useRealTimers());

describe('apply and history', () => {
  it('records one entry per change and none for no-ops', () => {
    open();
    expect(store().apply(updateRegion, 'collar', { color: '#111111' })).toBe(true);
    expect(store().apply(updateRegion, 'collar', { color: '#111111' })).toBe(false);
    expect(store().apply(updateRegion, 'nope', { color: '#222222' })).toBe(false);
    expect(store().past).toHaveLength(1);
    expect(store().canUndo()).toBe(true);
    expect(store().canRedo()).toBe(false);
  });

  it('does nothing without a project and rejects non-operations', () => {
    expect(store().apply(updateRegion, 'collar', { color: '#111111' })).toBe(false);
    open();
    expect(() => store().apply('updateRegion')).toThrow(TypeError);
    expect(() => store().apply(() => ({ id: 'prj_other0' }))).toThrow(TypeError);
  });

  it('undo / redo walk the stack and stop at the boundaries', () => {
    open();
    const original = store().project;
    store().apply(updateRegion, 'collar', { color: '#111111' });
    store().apply(updateRegion, 'collar', { color: '#222222' });
    expect(store().undo()).toBe(true);
    expect(color()).toBe('#111111');
    expect(store().undo()).toBe(true);
    expect(store().project).toBe(original);
    expect(store().undo()).toBe(false);
    expect(store().redo()).toBe(true);
    expect(store().redo()).toBe(true);
    expect(color()).toBe('#222222');
    expect(store().redo()).toBe(false);
  });

  it('a new change after undo clears the redo stack', () => {
    open();
    store().apply(updateRegion, 'collar', { color: '#111111' });
    store().undo();
    store().apply(updateRegion, 'collar', { color: '#333333' });
    expect(store().canRedo()).toBe(false);
    expect(store().past).toHaveLength(1);
  });

  it('merges same-key changes within the window (fake timers)', () => {
    vi.useFakeTimers();
    open();
    const original = store().project;
    const merge = { mergeKey: 'collar.color' };
    store().apply(updateRegion, 'collar', { color: '#111111' }, merge);
    vi.advanceTimersByTime(MERGE_WINDOW_MS - 1);
    store().apply(updateRegion, 'collar', { color: '#222222' }, merge);
    vi.advanceTimersByTime(MERGE_WINDOW_MS);
    store().apply(updateRegion, 'collar', { color: '#333333' }, merge);
    expect(store().past).toHaveLength(1);
    vi.advanceTimersByTime(MERGE_WINDOW_MS + 1);
    store().apply(updateRegion, 'collar', { color: '#444444' }, merge);
    expect(store().past).toHaveLength(2);
    store().undo();
    expect(color()).toBe('#333333');
    store().undo();
    expect(store().project).toBe(original);
  });

  it('does not merge different keys, unkeyed changes, or across an undo', () => {
    vi.useFakeTimers();
    open();
    store().apply(updateRegion, 'collar', { color: '#111111' }, { mergeKey: 'a' });
    store().apply(updateRegion, 'collar', { color: '#222222' }, { mergeKey: 'b' });
    store().apply(updateRegion, 'collar', { color: '#333333' });
    store().apply(updateRegion, 'collar', { color: '#444444' });
    expect(store().past).toHaveLength(4);
    store().apply(updateRegion, 'collar', { color: '#555555' }, { mergeKey: 'c' });
    store().undo();
    store().apply(updateRegion, 'collar', { color: '#666666' }, { mergeKey: 'c' });
    expect(store().past).toHaveLength(5);
  });

  it('a patch object is never mistaken for apply options', () => {
    open();
    store().apply(renameProject, 'Hello');
    expect(store().project.name).toBe('Hello');
    store().apply(updateRegion, 'collar', { color: '#abcdef', opacity: 0.5 });
    expect(store().project.regions.collar).toMatchObject({ color: '#abcdef', opacity: 0.5 });
  });

  it('gestures collapse into one step, nest, and end cleanly', () => {
    open();
    const original = store().project;
    store().beginGesture();
    store().apply(updateRegion, 'collar', { color: '#111111' });
    store().beginGesture();
    store().apply(updateRegion, 'collar', { color: '#222222' }, { mergeKey: 'x' });
    store().endGesture();
    store().apply(updateRegion, 'collar', { color: '#333333' });
    store().endGesture();
    expect(store().past).toHaveLength(1);
    expect(store().gesture.depth).toBe(0);
    store().apply(updateRegion, 'collar', { color: '#444444' });
    expect(store().past).toHaveLength(2);
    store().undo();
    store().undo();
    expect(store().project).toBe(original);
    store().endGesture();
    expect(store().gesture.depth).toBe(0);
  });

  it('an empty gesture records nothing; undo ends an open gesture', () => {
    open();
    store().beginGesture();
    store().endGesture();
    expect(store().past).toHaveLength(0);
    store().apply(updateRegion, 'collar', { color: '#111111' });
    store().beginGesture();
    store().apply(updateRegion, 'collar', { color: '#222222' });
    store().undo();
    expect(store().gesture.depth).toBe(0);
    store().apply(updateRegion, 'collar', { color: '#333333' });
    expect(store().past).toHaveLength(2);
  });

  it('caps history depth at CAPS.historyDepth', () => {
    open();
    for (let i = 0; i < CAPS.historyDepth + 30; i += 1) {
      store().apply(updateRegion, 'collar', { color: `#${(i + 1).toString(16).padStart(6, '0')}` });
    }
    expect(store().past).toHaveLength(CAPS.historyDepth);
    let steps = 0;
    while (store().undo()) steps += 1;
    expect(steps).toBe(CAPS.historyDepth);
    // 150 changes, 120 kept: the oldest snapshot is the state before change 31 (colour 30 = 0x1e).
    expect(color()).toBe('#00001e');
  });

  it('snapshots share structure', () => {
    open();
    const before = store().project;
    store().apply(updateRegion, 'collar', { color: '#111111' });
    expect(store().project.borders).toBe(before.borders);
    expect(store().project.regions['front-body']).toBe(before.regions['front-body']);
    expect(store().past[0]).toBe(before);
  });
});

describe('load / create / replace / close / saveNow', () => {
  it('create stores and opens a project', async () => {
    const id = await store().create({ garmentId: 'kurta', name: 'Rose' });
    expect(store()).toMatchObject({ status: 'ready', error: null });
    expect(store().project.id).toBe(id);
    expect(store().persisted).toBe(store().project);
    expect(store().save.status).toBe('saved');
    expect(await projectRepo.get(id)).toEqual(store().project);
    await expect(store().create({ garmentId: 'nope' })).rejects.toBeInstanceOf(AppError);
  });

  it('load opens a stored project, reuses an open one, and reports missing ones', async () => {
    const saved = await projectRepo.save(createProject({ garmentId: 'kurta' }));
    const loading = store().load(saved.id);
    expect(store().status).toBe('loading');
    expect(await loading).toEqual(saved);
    expect(store()).toMatchObject({ status: 'ready', past: [] });
    expect(await store().load(saved.id)).toBe(store().project);
    expect(await store().load('prj_missing1')).toBeNull();
    expect(store().status).toBe('error');
    expect(store().error.code).toBe('project/not-found');
  });

  it('a newer load wins over an older one', async () => {
    const a = await projectRepo.save(createProject({ garmentId: 'kurta', name: 'A' }));
    const b = await projectRepo.save(createProject({ garmentId: 'kurta', name: 'B' }));
    const first = store().load(a.id);
    const second = store().load(b.id);
    expect(await first).toBeNull();
    expect((await second).name).toBe('B');
    expect(store().project.name).toBe('B');
  });

  it('load reports corrupted records', async () => {
    const { databases } = await import('@/services/storage');
    await databases.projects.set('prj_corrupt1', { garmentId: 'gone' });
    expect(await store().load('prj_corrupt1')).toBeNull();
    expect(store().error.code).toBe('storage/corrupt');
  });

  it('replace validates and clears history; close resets', () => {
    open();
    store().apply(updateRegion, 'collar', { color: '#111111' });
    const project = store().replace({
      ...createProject({ garmentId: 'shirt' }),
      name: '\u0000Imported',
    });
    expect(project.name).toBe('Imported');
    expect(store().past).toHaveLength(0);
    expect(store().persisted).toBeNull();
    expect(() => store().replace({ garmentId: 'nope' })).toThrow(AppError);
    store().close();
    expect(store()).toMatchObject({ project: null, status: 'idle', past: [], future: [] });
  });

  it('saveNow stores the open project and reports status', async () => {
    await store().create({ garmentId: 'kurta' });
    store().apply(updateRegion, 'collar', { color: '#123456' });
    expect(store().project).not.toBe(store().persisted);
    const saved = await store().saveNow();
    expect(saved.regions.collar.color).toBe('#123456');
    expect(store().persisted).toBe(store().project);
    expect(store().save).toMatchObject({ status: 'saved', savedAt: saved.updatedAt });
    expect(await store().saveNow()).toBe(store().project);
  });

  it('reportSave merges and skips identical patches; markPersisted ignores other projects', () => {
    open();
    const before = store().save;
    store().reportSave({ status: 'idle' });
    expect(store().save).toBe(before);
    store().reportSave({ status: 'saving' });
    expect(store().save).toMatchObject({ status: 'saving', savedAt: null });
    store().markPersisted({ id: 'prj_other01' });
    expect(store().persisted).toBeNull();
  });
});

describe('projectActions', () => {
  it('wraps every operation and returns change flags', () => {
    open();
    expect(projectActions.updateRegion('collar', { color: '#101010' }, { mergeKey: 'c' })).toBe(
      true,
    );
    expect(projectActions.updateRegion('collar', { color: '#101010' })).toBe(false);
    expect(projectActions.renameProject('Dusk')).toBe(true);
    expect(store().past).toHaveLength(2);
  });

  it('returns ids from add / duplicate / paste / group, and data from copy readers', () => {
    open();
    const layerId = projectActions.addPrintLayer('collar', { size: 30 });
    expect(layerId).toMatch(/^lyr_/);
    expect(projectActions.duplicatePrintLayer('collar', layerId)).toMatch(/^lyr_/);
    expect(projectActions.addPrintLayer('missing-region')).toBeNull();
    expect(projectActions.addBorderLayer('sleeve-border')).toMatch(/^lyr_/);
    const borderLayer = store().project.borders['bottom-border'].layers[0].id;
    expect(projectActions.duplicateBorderLayer('bottom-border', borderLayer)).toMatch(/^lyr_/);
    const a = projectActions.addMotif('front', { x: 100 });
    const b = projectActions.addMotif('front', { x: 200 });
    expect(
      projectActions.addMotif('front', { source: { kind: 'motif', motifId: 'gone' } }),
    ).toBeNull();
    const copies = projectActions.duplicateMotifs('front', [a, b]);
    expect(copies).toHaveLength(2);
    const clip = projectActions.copyMotifs('front', [a]);
    expect(clip[0].id).toBe(a);
    expect(projectActions.pasteMotifs('back', clip)).toHaveLength(1);
    expect(projectActions.pasteMotifs('back', [])).toEqual([]);
    const group = projectActions.groupMotifs('front', [a, b]);
    expect(group).toMatch(/^grp_/);
    expect(projectActions.groupMotifs('front', [a, b])).toBe(group);
    expect(projectActions.groupMotifs('front', [a])).toBeNull();
    expect(projectActions.copyRegionStyle('collar').color).toBe('#211c1a');
    store().close();
    expect(projectActions.copyRegionStyle('collar')).toBeNull();
    expect(projectActions.addMotif('front', {})).toBeNull();
  });
});
