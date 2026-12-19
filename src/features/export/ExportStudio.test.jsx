import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/common';
import { createProject } from '@/model';
import { useProjectStore } from '@/stores';
import { ExportStudio } from './index.js';

const PNG = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 4, 0xb0, 0, 0, 5, 0xdc])], {
  type: 'image/png',
});

vi.mock('@/engine/keepsake', () => ({
  renderKeepsakePreview: vi.fn(async () => PNG),
  exportKeepsake: vi.fn(async () => ({ blob: PNG, fileName: 'keepsake.png', width: 600, height: 1800 })),
}));
vi.mock('@/engine/export', () => ({
  exportImage: vi.fn(async () => ({ blob: PNG, width: 1200, height: 1500, fileName: 'design.png' })),
  exportPresentation: vi.fn(async () => [{ blob: PNG, fileName: 'sheet.png' }]),
  downloadBlob: vi.fn(),
  canvasToBlob: vi.fn(async () => PNG),
}));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root = null;
let container = null;

async function render(element) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(<ToastProvider>{element}</ToastProvider>));
}

const dialog = () => document.querySelector('[role="dialog"]');
const selectedTab = () => document.querySelector('[role="tab"][aria-selected="true"]')?.textContent;

beforeAll(() => {
  URL.createObjectURL ??= () => 'blob:preview';
  URL.revokeObjectURL ??= () => {};
});

afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
  root = null;
  useProjectStore.getState().close();
});

describe('ExportStudio', () => {
  it('renders nothing while closed', async () => {
    await render(<ExportStudio open={false} onClose={() => {}} />);
    expect(dialog()).toBeNull();
  });

  it('explains what to do when no design is open', async () => {
    await render(<ExportStudio open onClose={() => {}} />);
    expect(dialog().textContent).toContain('Open a design to export it');
    expect(document.querySelectorAll('[role="tab"]')).toHaveLength(0);
  });

  it('opens on Keepsakes by default, titled with the design name', async () => {
    useProjectStore.getState().replace(createProject({ garmentId: 'kurta', name: 'Indigo kurta' }));
    await render(<ExportStudio open onClose={() => {}} />);
    expect(dialog().querySelector('h2').textContent).toBe('Indigo kurta');
    expect([...document.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent)).toEqual(['Keepsakes', 'Design files']);
    expect(selectedTab()).toBe('Keepsakes');
    expect(dialog().textContent).toContain('Download PNG');
  });

  it('honours initialTab="files" and closes through onClose', async () => {
    useProjectStore.getState().replace(createProject({ garmentId: 'saree', name: 'Pallu study' }));
    const onClose = vi.fn();
    await render(<ExportStudio open onClose={onClose} initialTab="files" />);
    expect(selectedTab()).toBe('Design files');
    expect(dialog().textContent).toContain('Export PNG');
    await act(async () => dialog().querySelector('button[aria-label="Close"]').click());
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
