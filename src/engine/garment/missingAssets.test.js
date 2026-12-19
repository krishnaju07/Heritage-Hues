import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixtureGarment, fixtureProject, MOTIF_SOURCE, motifImage, PRINT_SOURCE } from './garment.fixture.js';
import { createMockCanvas, installMockCanvas } from './mockCanvas.fixture.js';

const reported = vi.hoisted(() => []);
vi.mock('@/utils/errors.js', async (importOriginal) => ({
  ...(await importOriginal()),
  reportError: (error, context) => reported.push({ error, context }),
}));

// Library motifs decode; every upload ('asset') is gone, as when a design outlives its uploads.
vi.mock('@/engine/motif', async (importOriginal) => {
  const actual = await importOriginal();
  const { AppError } = await import('@/utils/errors.js');
  return {
    ...actual,
    getSourceAspect: () => 1,
    resolveSource: (source) => (source?.kind === 'asset' ? null : { kind: 'motif', motif: {} }),
    loadSourceImage: vi.fn(async (source) => {
      if (source?.kind === 'asset') throw new AppError('engine/source-missing', 'This motif or upload is not available.');
      return { ...motifImage, width: 64, height: 64 };
    }),
    peekSourceImage: () => null,
  };
});

const { prepareGarmentAssets, renderGarment, renderEditorLayers } = await import('./index.js');
const { exportImage, exportPresentation } = await import('@/engine/export');
const { clearPieceCache } = await import('./pieceCache.js');

const GONE = Object.freeze({ kind: 'asset', assetId: 'ast_deleted01' });

/** The fixture with its print, a border layer and a placed motif all pointing at a deleted upload. */
function projectWithMissingUploads() {
  const project = fixtureProject();
  project.regions.body = { ...project.regions.body, prints: [{ ...project.regions.body.prints[0], source: GONE }, { ...project.regions.body.prints[0], id: 'lyr_print02', source: PRINT_SOURCE }] };
  project.borders.hem = { ...project.borders.hem, layers: [{ id: 'bl_1', visible: true, source: GONE, colors: {}, mode: 'motif', size: 0.7, spacing: 10, opacity: 1 }] };
  project.motifs.front = [{ ...project.motifs.front[0], source: GONE }, { ...project.motifs.front[0], id: 'mtf_motif02', source: MOTIF_SOURCE }];
  return project;
}

let mock;
beforeAll(() => {
  mock = installMockCanvas();
});
afterAll(() => mock.restore());
beforeEach(() => {
  reported.length = 0;
  clearPieceCache();
});

describe('missing uploads', () => {
  it('prepareGarmentAssets records them as missing without reporting an error', async () => {
    const assets = await prepareGarmentAssets(projectWithMissingUploads(), fixtureGarment, 'front', { scale: 0.5, resolvers: {} });
    expect(assets.failures.length).toBeGreaterThan(0);
    expect(assets.failures.every((f) => f.missing)).toBe(true);
    expect(reported).toEqual([]);
  });

  it('renderGarment and the editor layers draw everything else and never throw', async () => {
    const project = projectWithMissingUploads();
    const assets = await prepareGarmentAssets(project, fixtureGarment, 'front', { scale: 0.5, resolvers: {} });
    const canvas = createMockCanvas(600, 750);
    expect(() => renderGarment(canvas.getContext('2d'), { project, garment: fixtureGarment, viewId: 'front', scale: 0.5, assets })).not.toThrow();
    const calls = canvas.context.calls;
    // The surviving placed motif is drawn; the missing one is skipped.
    expect(calls.filter((c) => c.name === 'drawImage' && c.args[0]?.label === 'motif-image')).toHaveLength(1);
    // Stage, pieces, overlays and details are all still there.
    expect(calls.some((c) => c.op === 'soft-light')).toBe(true);
    expect(() => renderEditorLayers(project, fixtureGarment, 'front', { scale: 0.5, assets })).not.toThrow();
    expect(reported).toEqual([]);
  });

  it('exports (canvas, border, presentation) complete with the missing layers left out', async () => {
    const project = projectWithMissingUploads();
    const canvas = await exportImage({ target: 'canvas', project, garment: fixtureGarment, viewId: 'front', scale: 1 }, { resolvers: {} });
    expect([canvas.width, canvas.height]).toEqual([1200, 1500]);
    const border = await exportImage({ target: 'border', project, garment: fixtureGarment, slotId: 'hem', scale: 1, borderLength: 400 }, { resolvers: {} });
    expect(border.width).toBe(400);
    const sheets = await exportPresentation({ collection: { name: 'Gone' }, looks: [{ project, garment: fixtureGarment }], scale: 1, resolvers: { getMotif: () => ({}), getAsset: () => null } });
    expect(sheets).toHaveLength(2);
    expect(reported.filter((r) => !String(r.context).includes('font'))).toEqual([]);
  });
});

describe('punched holes', () => {
  const holeGarment = (kind, detail) => ({
    ...fixtureGarment,
    kind,
    views: { ...fixtureGarment.views, front: { ...fixtureGarment.views.front, details: [detail] } },
  });
  const arcs = (garment) => {
    const project = fixtureProject();
    const canvas = createMockCanvas(600, 750);
    renderGarment(canvas.getContext('2d'), { project, garment, viewId: 'front', scale: 0.5, assets: { images: new Map(), failures: [] }, layers: { shading: false, texture: false } });
    const details = canvas.context.calls.at(-1).args[0];
    return details.context.calls.filter((c) => c.name === 'arc');
  };

  it("draws kind 'hole' as one clean circle with no thread holes", () => {
    expect(arcs(holeGarment(undefined, { kind: 'hole', x: 300, y: 200, r: 10 }))).toHaveLength(2); // the hole + its glint
    expect(arcs(holeGarment(undefined, { kind: 'button', x: 300, y: 200, r: 10 }))).toHaveLength(6); // face, rim, 4 thread holes
  });

  it("treats a 'button' on a keepsake frame as a punched hole", () => {
    expect(arcs(holeGarment('frame', { kind: 'button', x: 300, y: 200, r: 10 }))).toHaveLength(2);
  });
});
