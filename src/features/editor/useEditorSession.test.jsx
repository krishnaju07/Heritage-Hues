import { StrictMode, act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createProject, renameProject } from '@/model';
import { projectRepo } from '@/services/storage';
import { useEditorStore, useProjectStore } from '@/stores';
import { studioSession } from './studioSession.js';
import { useEditorSession } from './useEditorSession.js';

vi.mock('@/assets/garments', () => import('@/model/__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('@/model/__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('@/model/__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('@/model/__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('@/model/__fixtures__/textures.js'));

const saving = vi.hoisted(() => ({ starts: 0, active: 0, flushes: 0 }));
vi.mock('@/services', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    startAutosave: vi.fn(() => {
      saving.starts += 1;
      saving.active += 1;
      return {
        flush: async () => {
          saving.flushes += 1;
        },
        stop: async () => {
          saving.active -= 1;
        },
        pending: () => false,
      };
    }),
    startThumbnails: vi.fn(() => ({ flush: async () => {}, stop: async () => {} })),
  };
});

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/** @type {Record<string, ReturnType<typeof useEditorSession>>} */
const latest = {};
function Session({ id, slot = 'main' }) {
  latest[slot] = useEditorSession(id);
  return null;
}

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function waitUntil(check) {
  for (let i = 0; i < 100; i += 1) {
    if (check()) return;
    await settle();
  }
  throw new Error('condition not reached');
}

const roots = [];
function mount(element) {
  const root = createRoot(document.createElement('div'));
  roots.push(root);
  act(() => root.render(<StrictMode>{element}</StrictMode>));
  return root;
}

let first;
let second;
beforeEach(async () => {
  saving.starts = 0;
  saving.active = 0;
  saving.flushes = 0;
  first = await projectRepo.save(createProject({ garmentId: 'kurta', name: 'First' }));
  second = await projectRepo.save(createProject({ garmentId: 'kurta', name: 'Second' }));
});

afterEach(async () => {
  for (const root of roots.splice(0)) act(() => root.unmount());
  await settle();
  expect(studioSession.isSaving()).toBe(false);
});

describe('useEditorSession', () => {
  it('starts autosave once under StrictMode and stops it after the studio closes', async () => {
    const root = mount(<Session id={first.id} />);
    await waitUntil(() => latest.main.state === 'ready');
    expect(saving.starts).toBe(1);
    expect(saving.active).toBe(1);

    act(() => root.unmount());
    roots.splice(roots.indexOf(root), 1);
    await settle();
    expect(saving.active).toBe(0);
    expect(useProjectStore.getState().project).toBeNull();
    expect(useProjectStore.getState().status).toBe('idle');
  });

  it('closes the first design and resets the editor when switching projects', async () => {
    const root = mount(<Session id={first.id} />);
    await waitUntil(() => latest.main.state === 'ready');
    act(() => {
      useEditorStore.getState().selectRegion('collar');
      useEditorStore.getState().setMode('preview');
    });

    act(() => root.render(<StrictMode><Session id={second.id} /></StrictMode>));
    await waitUntil(() => latest.main.state === 'ready');
    expect(useProjectStore.getState().project.id).toBe(second.id);
    expect(useEditorStore.getState().selection).toEqual({ type: 'none' });
    expect(useEditorStore.getState().mode).toBe('edit');
    expect(saving.starts).toBe(1);
  });

  it('leaves the next page’s design open when the previous page unmounts later', async () => {
    const leaving = mount(<Session id={first.id} slot="leaving" />);
    await waitUntil(() => latest.leaving.state === 'ready');
    mount(<Session id={second.id} slot="entering" />);
    await waitUntil(() => latest.entering.state === 'ready');

    act(() => leaving.unmount());
    roots.splice(roots.indexOf(leaving), 1);
    await settle();
    expect(useProjectStore.getState().project?.id).toBe(second.id);
    expect(useProjectStore.getState().status).toBe('ready');
    expect(saving.active).toBe(1);
  });

  it('saves now: flushes autosave, then stores the open design', async () => {
    mount(<Session id={first.id} />);
    await waitUntil(() => latest.main.state === 'ready');
    act(() => {
      useProjectStore.getState().apply(renameProject, 'Saved by shortcut');
    });
    await act(() => latest.main.saveNow());
    expect(saving.flushes).toBe(1);
    expect((await projectRepo.get(first.id)).name).toBe('Saved by shortcut');
    expect(useProjectStore.getState().save.status).toBe('saved');
  });

  it('reports an invalid id as not found without opening anything', async () => {
    mount(<Session id="../../etc" />);
    await settle();
    expect(latest.main.state).toBe('not-found');
    expect(useProjectStore.getState().status).toBe('idle');
  });
});
