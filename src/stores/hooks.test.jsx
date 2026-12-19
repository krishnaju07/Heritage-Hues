import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createProject } from '@/model';
import { useEditorStore } from './editorStore.js';
import {
  useSelectedMotifs,
  useSelectedRegion,
  useUnfiledProjects,
  useViewMotifs,
} from './hooks.js';
import { projectActions } from './projectActions.js';
import { useProjectStore } from './projectStore.js';

vi.mock('@/assets/garments', () => import('@/model/__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('@/model/__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('@/model/__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('@/model/__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('@/model/__fixtures__/textures.js'));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;
const renders = [];

function Probe() {
  const value = {
    motifs: useViewMotifs(),
    selected: useSelectedMotifs(),
    region: useSelectedRegion(),
    unfiled: useUnfiledProjects(),
  };
  renders.push(value);
  return null;
}

beforeEach(() => {
  renders.length = 0;
  useEditorStore.getState().reset();
  useProjectStore.getState().replace(createProject({ garmentId: 'kurta' }));
  container = document.createElement('div');
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  useProjectStore.getState().close();
});

const last = () => renders[renders.length - 1];

describe('selector hooks', () => {
  it('render once and ignore unrelated store changes', () => {
    act(() => root.render(<Probe />));
    expect(renders).toHaveLength(1);
    act(() => useEditorStore.getState().setZoom(2));
    act(() => projectActions.renameProject('Unrelated change'));
    expect(renders).toHaveLength(1);
  });

  it('return the same references until their inputs change', () => {
    let a;
    act(() => {
      a = projectActions.addMotif('front', { x: 100 });
      projectActions.addMotif('front', { x: 200 });
    });
    act(() => root.render(<Probe />));
    act(() => useEditorStore.getState().selectMotifs([a]));
    const first = last();
    expect(first.selected.map((m) => m.id)).toEqual([a]);
    act(() => projectActions.updateRegion('collar', { color: '#123456' }));
    expect(last().selected).toBe(first.selected);
    expect(last().motifs).toBe(first.motifs);
    act(() => projectActions.moveMotifsBy('front', [a], 5, 0));
    expect(last().selected).not.toBe(first.selected);
    expect(last().selected[0].x).toBe(105);
  });

  it('selected region tracks the style object', () => {
    act(() => root.render(<Probe />));
    expect(last().region).toBeNull();
    act(() => useEditorStore.getState().selectRegion('collar'));
    const selected = last().region;
    expect(selected).toEqual({
      id: 'collar',
      style: useProjectStore.getState().project.regions.collar,
    });
    act(() => useEditorStore.getState().setZoom(3));
    expect(last().region).toBe(selected);
    act(() => projectActions.updateRegion('collar', { opacity: 0.5 }));
    expect(last().region.style.opacity).toBe(0.5);
  });
});
