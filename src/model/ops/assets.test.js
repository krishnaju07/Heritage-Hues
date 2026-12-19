import { describe, expect, it, vi } from 'vitest';
import { createProject } from '../factories.js';
import * as ops from '../operations.js';
import { listUsedAssetIds } from '../selectors.js';
import { removeMissingAssets } from './assets.js';

vi.mock('@/assets/garments', () => import('../__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('../__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('../__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('../__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('../__fixtures__/textures.js'));

const GONE = 'ast_gone000001';
const KEPT = 'ast_kept000001';
const asset = (assetId) => ({ kind: 'asset', assetId });

/** Kurta using GONE in a print, a border layer and a motif on each view, plus KEPT once. */
function projectUsingUploads() {
  let project = createProject({ garmentId: 'kurta' });
  project = ops.addPrintLayer(project, 'collar', { id: 'lyr_gone000001', source: asset(GONE) });
  project = ops.addPrintLayer(project, 'collar', { id: 'lyr_kept000001', source: asset(KEPT) });
  project = ops.addBorderLayer(project, 'sleeve-border', {
    id: 'lyr_gone000002',
    source: asset(GONE),
  });
  project = ops.addMotif(project, 'front', { id: 'mtf_gone000001', source: asset(GONE) });
  project = ops.addMotif(project, 'front', { id: 'mtf_star000001' });
  project = ops.addMotif(project, 'back', { id: 'mtf_gone000002', source: asset(GONE) });
  return project;
}

describe('removeAssetUsage', () => {
  it('drops every print layer, border layer and placed motif drawing the upload', () => {
    const project = projectUsingUploads();
    const next = ops.removeAssetUsage(project, GONE);
    expect(listUsedAssetIds(next)).toEqual([KEPT]);
    expect(next.regions.collar.prints.map((l) => l.id)).toEqual(['lyr_kept000001']);
    expect(next.borders['sleeve-border'].layers).toEqual([]);
    expect(next.motifs.front.map((m) => m.id)).toEqual(['mtf_star000001']);
    expect(next.motifs.back).toEqual([]);
  });

  it('shares untouched structure and returns the same project when the upload is unused', () => {
    const project = projectUsingUploads();
    const next = ops.removeAssetUsage(project, GONE);
    expect(next.regions['front-body']).toBe(project.regions['front-body']);
    expect(next.borders['bottom-border']).toBe(project.borders['bottom-border']);
    expect(ops.removeAssetUsage(next, GONE)).toBe(next);
    expect(ops.removeAssetUsage(project, 'ast_unused0001')).toBe(project);
    expect(ops.removeAssetUsage(project, null)).toBe(project);
    expect(ops.removeAssetUsage(project, '')).toBe(project);
  });
});

describe('removeMissingAssets', () => {
  it('keeps only uploads the check accepts', () => {
    const project = projectUsingUploads();
    const check = vi.fn((id) => id === KEPT);
    expect(listUsedAssetIds(removeMissingAssets(project, check))).toEqual([KEPT]);
    expect(check).toHaveBeenCalledWith(GONE);
    expect(listUsedAssetIds(removeMissingAssets(project, () => false))).toEqual([]);
    expect(removeMissingAssets(project, () => true)).toBe(project);
    expect(removeMissingAssets(project, null)).toBe(project);
  });
});
