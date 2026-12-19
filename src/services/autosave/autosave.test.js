import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStore } from 'zustand/vanilla';
import { AppError } from '@/utils';
import { startAutosave } from './autosave.js';

vi.mock('@/assets/garments', () => import('@/model/__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('@/model/__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('@/model/__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('@/model/__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('@/model/__fixtures__/textures.js'));

/** Minimal store honouring the autosave contract of useProjectStore. */
function makeStore(project = null) {
  return createStore((set, get) => ({
    project,
    persisted: project,
    save: { status: project ? 'saved' : 'idle', savedAt: project ? 'then' : null, error: null },
    reportSave: (patch) => set({ save: { ...get().save, ...patch } }),
    markPersisted: (p) => {
      if (get().project?.id === p.id) set({ persisted: p });
    },
  }));
}

const doc = (id, n = 0) => ({ id, n });

function makeRepo() {
  const saves = [];
  return {
    saves,
    save: vi.fn(async (project) => {
      saves.push(project);
      return { ...project, updatedAt: `t${saves.length}` };
    }),
  };
}

let target;
let fakeDoc;
beforeEach(() => {
  vi.useFakeTimers();
  target = new EventTarget();
  fakeDoc = Object.assign(new EventTarget(), { visibilityState: 'visible' });
});
afterEach(() => vi.useRealTimers());

const start = (store, repo, extra = {}) =>
  startAutosave(store, { repo, target, doc: fakeDoc, ...extra });

describe('startAutosave', () => {
  it('debounces: saves once 800 ms after the last change', async () => {
    const store = makeStore(doc('prj_a'));
    const repo = makeRepo();
    start(store, repo);
    store.setState({ project: doc('prj_a', 1) });
    expect(store.getState().save.status).toBe('idle');
    await vi.advanceTimersByTimeAsync(500);
    store.setState({ project: doc('prj_a', 2) });
    await vi.advanceTimersByTimeAsync(799);
    expect(repo.save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(repo.saves).toEqual([doc('prj_a', 2)]);
    expect(store.getState().save).toEqual({ status: 'saved', savedAt: 't1', error: null });
    expect(store.getState().persisted).toEqual(doc('prj_a', 2));
  });

  it('does not save loads (project === persisted) and cancels when back on the stored version', async () => {
    const stored = doc('prj_a');
    const store = makeStore(stored);
    const repo = makeRepo();
    start(store, repo);
    const loaded = doc('prj_b');
    store.setState({ project: loaded, persisted: loaded });
    store.setState({ project: doc('prj_b', 1) });
    store.setState({ project: loaded });
    await vi.advanceTimersByTimeAsync(2000);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('flushes immediately on pagehide and when the page becomes hidden', async () => {
    const store = makeStore(doc('prj_a'));
    const repo = makeRepo();
    start(store, repo);
    store.setState({ project: doc('prj_a', 1) });
    target.dispatchEvent(new Event('pagehide'));
    await vi.advanceTimersByTimeAsync(0);
    expect(repo.saves).toHaveLength(1);
    store.setState({ project: doc('prj_a', 2) });
    fakeDoc.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(repo.saves).toHaveLength(1);
    fakeDoc.visibilityState = 'hidden';
    fakeDoc.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(repo.saves).toHaveLength(2);
  });

  it('retries once after a failure, then reports success', async () => {
    const store = makeStore(doc('prj_a'));
    const repo = makeRepo();
    const real = repo.save;
    repo.save = vi.fn().mockRejectedValueOnce(new Error('blip')).mockImplementation(real);
    start(store, repo);
    store.setState({ project: doc('prj_a', 1) });
    await vi.advanceTimersByTimeAsync(800);
    expect(store.getState().save.status).toBe('saving');
    await vi.advanceTimersByTimeAsync(1000);
    expect(repo.save).toHaveBeenCalledTimes(2);
    expect(store.getState().save.status).toBe('saved');
  });

  it('reports error after the retry fails, and recovers on the next change', async () => {
    const store = makeStore(doc('prj_a'));
    const repo = makeRepo();
    const real = repo.save;
    repo.save = vi
      .fn()
      .mockRejectedValueOnce(new Error('one'))
      .mockRejectedValueOnce(new AppError('storage/full', 'Full'))
      .mockImplementation(real);
    start(store, repo);
    store.setState({ project: doc('prj_a', 1) });
    await vi.advanceTimersByTimeAsync(800 + 1000);
    expect(store.getState().save.status).toBe('error');
    expect(store.getState().save.error.code).toBe('storage/full');
    store.setState({ project: doc('prj_a', 2) });
    await vi.advanceTimersByTimeAsync(800);
    expect(store.getState().save.status).toBe('saved');
  });

  it('wraps unknown errors in a friendly AppError', async () => {
    const store = makeStore(doc('prj_a'));
    const repo = { save: vi.fn().mockRejectedValue(new TypeError('internal')) };
    start(store, repo, { retryDelay: 10 });
    store.setState({ project: doc('prj_a', 1) });
    await vi.advanceTimersByTimeAsync(900);
    expect(store.getState().save.error).toBeInstanceOf(AppError);
    expect(store.getState().save.error.userMessage).not.toContain('internal');
  });

  it('hands the stored record (new updatedAt) to markPersisted for every saved project', async () => {
    const store = makeStore(doc('prj_a'));
    const calls = [];
    const markPersisted = store.getState().markPersisted;
    store.setState({
      markPersisted: (project, stored) => {
        calls.push([project, stored]);
        markPersisted(project, stored);
      },
    });
    const repo = makeRepo();
    start(store, repo);
    const edited = doc('prj_a', 1);
    store.setState({ project: edited });
    await vi.advanceTimersByTimeAsync(800);
    store.setState({ project: doc('prj_a', 2) });
    store.setState({ project: doc('prj_b', 1), persisted: null });
    await vi.advanceTimersByTimeAsync(800);
    expect(calls).toEqual([
      [edited, { ...edited, updatedAt: 't1' }],
      [doc('prj_a', 2), { ...doc('prj_a', 2), updatedAt: 't2' }],
      [doc('prj_b', 1), { ...doc('prj_b', 1), updatedAt: 't3' }],
    ]);
    expect(calls[0][0]).toBe(edited);
  });

  it('saves the previous project when switching, even with a save in flight', async () => {
    const store = makeStore(doc('prj_a'));
    let release;
    const saves = [];
    const repo = {
      save: vi.fn(async (p) => {
        saves.push(p);
        if (saves.length === 1) await new Promise((resolve) => (release = resolve));
        return { ...p, updatedAt: 'x' };
      }),
    };
    start(store, repo);
    store.setState({ project: doc('prj_a', 1) });
    await vi.advanceTimersByTimeAsync(800);
    store.setState({ project: doc('prj_a', 2) });
    store.setState({ project: doc('prj_b', 1), persisted: null });
    release();
    await vi.advanceTimersByTimeAsync(800);
    expect(saves).toEqual([doc('prj_a', 1), doc('prj_a', 2), doc('prj_b', 1)]);
  });

  it('flushes the pending project when the store closes', async () => {
    const store = makeStore(doc('prj_a'));
    const repo = makeRepo();
    start(store, repo);
    store.setState({ project: doc('prj_a', 1) });
    store.setState({ project: null, persisted: null });
    await vi.advanceTimersByTimeAsync(0);
    expect(repo.saves).toEqual([doc('prj_a', 1)]);
  });

  it('flush() saves now; stop() saves pending work and stops listening', async () => {
    const store = makeStore(doc('prj_a'));
    const repo = makeRepo();
    const autosave = start(store, repo);
    store.setState({ project: doc('prj_a', 1) });
    expect(autosave.pending()).toBe(true);
    await autosave.flush();
    expect(repo.saves).toHaveLength(1);
    expect(autosave.pending()).toBe(false);
    store.setState({ project: doc('prj_a', 2) });
    await autosave.stop();
    expect(repo.saves).toHaveLength(2);
    store.setState({ project: doc('prj_a', 3) });
    target.dispatchEvent(new Event('pagehide'));
    await vi.advanceTimersByTimeAsync(2000);
    expect(repo.saves).toHaveLength(2);
  });
});
