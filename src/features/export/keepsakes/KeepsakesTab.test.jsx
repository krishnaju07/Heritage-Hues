import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { getKeepsakeGroundChoices, getTemplateLayout, KEEPSAKE_FORMATS, KEEPSAKE_TEMPLATES } from '@/assets/keepsakes';
import { ToastProvider } from '@/components/common';
import { useExportJob } from '../hooks/useExportJob.js';
import { useKeepsakeOptions } from '../hooks/useKeepsakeOptions.js';
import { listBorderSlots, listPrintRegions } from '../lib/projectOptions.js';
import { describeSource, makeGarment, makeProject } from '../lib/testFixtures.js';
import { KeepsakesTab } from './KeepsakesTab.jsx';

const PNG = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 2, 0x58, 0, 0, 7, 8])], {
  type: 'image/png',
});

vi.mock('@/engine/keepsake', () => ({
  renderKeepsakePreview: vi.fn(async () => PNG),
  exportKeepsake: vi.fn(async () => ({ blob: PNG, fileName: 'heritage-hues-indigo-kurta-bookmark-plate.png', width: 600, height: 1800 })),
}));
vi.mock('@/engine/export', () => ({ downloadBlob: vi.fn(), canvasToBlob: vi.fn(async () => PNG) }));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function makeContext(features) {
  const project = makeProject();
  const garment = makeGarment();
  return {
    project,
    garment,
    editorView: 'front',
    regions: listPrintRegions(project, garment, describeSource),
    slots: listBorderSlots(project, garment),
    placedMotifs: [],
    libraryMotifs: [],
    collection: null,
    formats: KEEPSAKE_FORMATS,
    templates: KEEPSAKE_TEMPLATES,
    getGroundChoices: getKeepsakeGroundChoices,
    getTemplateLayout,
    features,
    resolvers: {},
  };
}

function Harness({ context }) {
  const state = useKeepsakeOptions(context);
  const job = useExportJob();
  return <KeepsakesTab context={context} state={state} job={job} />;
}

let root = null;
let container = null;

async function renderTab(features) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <ToastProvider>
        <Harness context={makeContext(features)} />
      </ToastProvider>,
    );
  });
  return container;
}

beforeAll(() => {
  URL.createObjectURL ??= () => 'blob:preview';
  URL.revokeObjectURL ??= () => {};
});

afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
  root = null;
});

const headings = (node) => [...node.querySelectorAll('h3')].map((h) => h.textContent);
const buttons = (node) => [...node.querySelectorAll('button')].map((b) => b.textContent.trim());

describe('KeepsakesTab print-ready gating', () => {
  it('shows no print-ready or payment controls while FEATURES.printReadyKeepsakes is false', async () => {
    const node = await renderTab({ printReadyKeepsakes: false, payments: false, emailGate: false });
    expect(headings(node)).toEqual(['Format', 'Design', 'Personalise']);
    expect(node.textContent).not.toMatch(/print-ready|300 dpi|bleed|PDF|price|buy|upgrade|email/i);
    // The pack button carries a short phone label and the full label for wider screens.
    expect(buttons(node)).toEqual(expect.arrayContaining(['All formatsDownload all formats', 'Download PNG']));
    expect(node.querySelectorAll('input[type="email"]')).toHaveLength(0);
  });

  it('offers the print-ready tier for paper formats when the flag is on', async () => {
    const node = await renderTab({ printReadyKeepsakes: true, payments: false, emailGate: false });
    expect(headings(node)).toContain('Quality');
    expect(node.textContent).toMatch(/Print-ready/);
  });

  it('lists every keepsake format as a radio with its size', async () => {
    const node = await renderTab({ printReadyKeepsakes: false });
    const radios = [...node.querySelectorAll('input[type="radio"]')].map((input) => input.closest('label').textContent);
    for (const format of KEEPSAKE_FORMATS) expect(radios.some((text) => text.includes(format.name))).toBe(true);
    expect(radios.find((text) => text.includes('Bookmark'))).toMatch(/2 × 6 in/);
  });
});
