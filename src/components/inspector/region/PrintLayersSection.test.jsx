import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { getMotif } from '@/assets/motifs';
import { UIProviders } from '@/components/common';
import { createPrintLayer } from '@/model';
import { LAYER_NAME_LENGTH } from '../lib/layerName.js';
import { PrintLayersSection } from './PrintLayersSection.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const LOTUS = { kind: 'motif', motifId: 'kalamkari-lotus' };
const ARTWORK = getMotif('kalamkari-lotus').name;

let root = null;
let container = null;

beforeAll(() => {
  window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
});

function makeActions() {
  return {
    addPrintLayer: vi.fn(() => null),
    updatePrintLayer: vi.fn(() => true),
    removePrintLayer: vi.fn(),
    duplicatePrintLayer: vi.fn(() => null),
    movePrintLayer: vi.fn(),
  };
}

function renderSection(layer, actions = makeActions()) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  const region = { visible: true, color: '#efe7da', opacity: 1, prints: [layer] };
  act(() => {
    root.render(
      <UIProviders theme="light">
        <PrintLayersSection
          regionId="front-body"
          region={region}
          activeLayerId={layer.id}
          onActivate={() => {}}
          lookups={{ getMotif, getAsset: () => null }}
          actions={actions}
        />
      </UIProviders>,
    );
  });
  return actions;
}

const layerOf = (partial = {}) => ({ ...createPrintLayer({ source: LOTUS, repeat: 'half-drop', size: 72 }), id: 'lyr_test1', ...partial });
const rowButton = () => container.querySelector('ul[aria-label^="Print layers"] li button[aria-current]');
const renameInput = () => container.querySelector('input[aria-label="Print layer name"]');

function dispatch(target, event) {
  act(() => {
    target.dispatchEvent(event);
  });
}
const doubleClick = (target) => dispatch(target, new MouseEvent('dblclick', { bubbles: true, cancelable: true, detail: 2 }));
const press = (target, key) => dispatch(target, new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
function typeInto(input, value) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('PrintLayersSection rename', () => {
  it('shows the artwork name until the layer is renamed', () => {
    renderSection(layerOf());
    expect(rowButton().textContent).toContain(ARTWORK);
    expect(rowButton().textContent).toContain('Half-drop · 72 px');
  });

  it('shows a custom name, with the artwork kept on the second line', () => {
    renderSection(layerOf({ name: 'Hem vines' }));
    expect(rowButton().textContent).toContain('Hem vines');
    expect(rowButton().textContent).toContain(`${ARTWORK} · Half-drop · 72 px`);
  });

  it('double-click opens a focused field; Enter commits once and returns focus to the row', () => {
    const actions = renderSection(layerOf());
    doubleClick(rowButton());
    const input = renameInput();
    expect(input).toBeTruthy();
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe(ARTWORK);
    expect(input.placeholder).toBe(ARTWORK);
    expect(input.maxLength).toBe(LAYER_NAME_LENGTH);
    // The row cannot be picked up while its text is being edited.
    expect(input.closest('li').getAttribute('draggable')).toBe('false');

    typeInto(input, '  Hem   vines ');
    press(input, 'Enter');
    expect(actions.updatePrintLayer).toHaveBeenCalledTimes(1);
    expect(actions.updatePrintLayer).toHaveBeenCalledWith('front-body', 'lyr_test1', { name: 'Hem vines' });
    expect(renameInput()).toBeNull();
    expect(document.activeElement).toBe(rowButton());
    expect(rowButton().closest('li').getAttribute('draggable')).toBe('true');
  });

  it('F2 opens the field and Escape cancels without an edit', () => {
    const actions = renderSection(layerOf());
    rowButton().focus();
    press(rowButton(), 'F2');
    typeInto(renameInput(), 'Not kept');
    press(renameInput(), 'Escape');
    expect(renameInput()).toBeNull();
    expect(actions.updatePrintLayer).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(rowButton());
  });

  it('the row menu offers Rename and the field keeps focus after the menu closes', async () => {
    const actions = renderSection(layerOf());
    const trigger = container.querySelector(`button[aria-label="${ARTWORK} options"]`);
    trigger.focus();
    press(trigger, 'ArrowDown');
    await settle();
    const item = [...document.querySelectorAll('[role="menuitem"]')].find((el) => el.textContent.trim() === 'Rename');
    expect(item).toBeTruthy();
    press(item, 'Enter');
    await settle();
    const input = renameInput();
    expect(input).toBeTruthy();
    expect(document.activeElement).toBe(input);
    typeInto(input, 'Yoke lotus');
    press(input, 'Enter');
    expect(actions.updatePrintLayer).toHaveBeenCalledWith('front-body', 'lyr_test1', { name: 'Yoke lotus' });
  });

  it('sanitises and caps the name; clearing a custom name returns to the artwork name', () => {
    const actions = renderSection(layerOf({ name: 'Hem vines' }));
    doubleClick(rowButton());
    typeInto(renameInput(), `Border\u0007 ${'x'.repeat(60)}`);
    press(renameInput(), 'Enter');
    const { name } = actions.updatePrintLayer.mock.calls[0][2];
    expect(name.startsWith('Border x')).toBe(true);
    expect(name).toHaveLength(LAYER_NAME_LENGTH);

    doubleClick(rowButton());
    typeInto(renameInput(), '   ');
    press(renameInput(), 'Enter');
    expect(actions.updatePrintLayer).toHaveBeenLastCalledWith('front-body', 'lyr_test1', { name: '' });
  });

  it('commits on blur, and an unchanged name makes no edit', () => {
    const actions = renderSection(layerOf());
    doubleClick(rowButton());
    act(() => renameInput().blur());
    expect(renameInput()).toBeNull();
    expect(actions.updatePrintLayer).not.toHaveBeenCalled();
  });
});
