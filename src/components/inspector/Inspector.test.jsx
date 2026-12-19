import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { UIProviders } from '@/components/common';
import { createProject } from '@/model';
import { projectActions, useEditorStore, useProjectStore } from '@/stores';
import { Inspector } from './Inspector.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root = null;
let container = null;

beforeAll(() => {
  // jsdom has no layout APIs; the kit's overlays and media queries only need them to exist.
  window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  // Preset swatches render on canvas; jsdom has none, so the preview queue simply yields nothing.
  HTMLCanvasElement.prototype.getContext = () => null;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

beforeEach(() => {
  useEditorStore.getState().reset();
  useProjectStore.getState().replace(createProject({ garmentId: 'kurta', name: 'Test look' }));
});

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
});

async function render() {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <UIProviders theme="light">
        <Inspector />
      </UIProviders>,
    );
  });
}

const select = (selection) => act(() => useEditorStore.getState().select(selection));
const heading = () => container.querySelector('header h2')?.textContent;
const button = (name) =>
  [...container.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent).trim() === name);
const click = async (element) => {
  await act(async () => element.click());
};
const project = () => useProjectStore.getState().project;

describe('Inspector', () => {
  it('shows the garment panel when nothing is selected', async () => {
    await render();
    expect(heading()).toBe('Kurta');
    expect(button('Change garment')).toBeTruthy();
    expect(container.textContent).toContain('Colour story');
  });

  it('opens the library on the Garments tab from "Change garment"', async () => {
    await render();
    await click(button('Change garment'));
    expect(useEditorStore.getState().libraryTab).toBe('garments');
    expect(useEditorStore.getState().panels.library).toBe(true);
  });

  it('edits a region: add a print in one undo step', async () => {
    await render();
    select({ type: 'region', id: 'front-body' });
    expect(heading()).toBe('Front body');
    const before = project().regions['front-body'].prints.length;
    const past = useProjectStore.getState().past.length;
    await click(button('Add print'));
    expect(project().regions['front-body'].prints).toHaveLength(before + 1);
    expect(useProjectStore.getState().past.length).toBe(past + 1);
    expect(container.textContent).toContain('Repeat style');
  });

  it('renames a print layer in the real document as one undo step', async () => {
    await render();
    select({ type: 'region', id: 'front-body' });
    await click(button('Add print'));
    const layer = project().regions['front-body'].prints.at(-1);
    const row = container.querySelector('ul[aria-label^="Print layers"] li button[aria-current]');
    act(() => row.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, detail: 2 })));
    const input = container.querySelector('input[aria-label="Print layer name"]');
    const past = useProjectStore.getState().past.length;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Hem vines');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })));
    const renamed = project().regions['front-body'].prints.find((l) => l.id === layer.id);
    expect(renamed.name).toBe('Hem vines');
    expect(useProjectStore.getState().past.length).toBe(past + 1);
    expect(container.querySelector('ul[aria-label^="Print layers"]').textContent).toContain('Hem vines');
    act(() => useProjectStore.getState().undo());
    expect(project().regions['front-body'].prints.find((l) => l.id === layer.id).name).toBe('');
  });

  it('toggles a border on', async () => {
    await render();
    select({ type: 'border', id: 'bottom-border' });
    const visible = project().borders['bottom-border'].visible;
    const toggle = container.querySelector('[role="switch"]');
    await click(toggle);
    expect(project().borders['bottom-border'].visible).toBe(!visible);
  });

  it('groups two selected motifs', async () => {
    await render();
    let ids = [];
    act(() => {
      ids = [
        projectActions.addMotif('front', { source: { kind: 'motif', motifId: 'kalamkari-lotus' }, x: 400, y: 500 }),
        projectActions.addMotif('front', { source: { kind: 'motif', motifId: 'paisley-buta' }, x: 700, y: 600 }),
      ];
    });
    select({ type: 'motifs', ids });
    expect(heading()).toBe('2 motifs');
    await click(button('Group'));
    const groupIds = project().motifs.front.map((m) => m.groupId);
    expect(groupIds[0]).toBeTruthy();
    expect(groupIds[1]).toBe(groupIds[0]);
  });

  it('hints the wearer’s side beside sided pieces in the front view only', async () => {
    await render();
    act(() => useEditorStore.getState().setView('front'));
    select({ type: 'region', id: 'left-sleeve' });
    expect(heading()).toBe('Left sleeve');
    expect(container.querySelector('header').textContent).toContain('wearer’s left');
    select({ type: 'region', id: 'front-body' });
    expect(container.querySelector('header').textContent).not.toContain('wearer’s');
    select({ type: 'region', id: 'left-sleeve' });
    act(() => useEditorStore.getState().setView('back'));
    expect(heading()).toBe('Left sleeve');
    expect(container.querySelector('header').textContent).not.toContain('wearer’s');
  });

  it('hints the wearer’s side on piece rows in the Layers tab', async () => {
    await render();
    act(() => {
      useEditorStore.getState().setView('front');
      useEditorStore.getState().setInspectorTab('layers');
    });
    const pieceText = (label) =>
      [...container.querySelectorAll('ul[aria-label^="Garment pieces"] li')].find((li) => li.textContent.startsWith(label))
        ?.textContent;
    expect(pieceText('Left sleeve')).toContain('wearer’s left');
    expect(pieceText('Right sleeve')).toContain('wearer’s right');
    expect(pieceText('Front body')).not.toContain('wearer’s');
  });

  it('lists placed motifs top first in the Layers tab', async () => {
    await render();
    act(() => {
      projectActions.addMotif('front', { name: 'Bottom lotus', source: { kind: 'motif', motifId: 'kalamkari-lotus' } });
      projectActions.addMotif('front', { name: 'Top buta', source: { kind: 'motif', motifId: 'paisley-buta' } });
      useEditorStore.getState().setInspectorTab('layers');
    });
    const rows = [...container.querySelectorAll('ul[aria-label^="Placed motifs"] li')].map((li) => li.textContent);
    expect(rows[0]).toContain('Top buta');
    expect(rows[1]).toContain('Bottom lotus');
  });
});
