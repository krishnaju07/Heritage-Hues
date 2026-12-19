import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStore } from 'zustand/vanilla';
import { addMotif, addPrintLayer, createProject, listUsedAssetIds } from '@/model';
import { createThumbnailer, renderThumbnail, startThumbnails } from './thumbnails.js';

vi.mock('@/assets/garments', () => import('@/model/__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('@/model/__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('@/model/__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('@/model/__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('@/model/__fixtures__/textures.js'));

const URL_OK = 'data:image/webp;base64,UklGRg==';

/** Engine stub recording the calls the thumbnail makes. */
function fakeEngine(dataUrl = URL_OK) {
  const ctx = {};
  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => ctx),
    toDataURL: vi.fn(() => dataUrl),
  };
  return {
    ctx,
    canvas,
    prepareGarmentAssets: vi.fn(async () => ({ prepared: true })),
    renderGarment: vi.fn(),
    createResolvers: vi.fn(({ getAsset }) => ({ getAsset })),
    createCanvas: vi.fn((w, h) => Object.assign(canvas, { width: w, height: h })),
  };
}

describe('renderThumbnail', () => {
  it('renders the front view at scale 0.25 through the engine', async () => {
    const engine = fakeEngine();
    const project = createProject({ garmentId: 'kurta' });
    const getAsset = vi.fn();
    expect(await renderThumbnail(project, { engine, getAsset })).toBe(URL_OK);
    expect(engine.createCanvas).toHaveBeenCalledWith(300, 375);
    expect(engine.createResolvers).toHaveBeenCalledWith({ getAsset });
    expect(engine.prepareGarmentAssets.mock.calls[0][2]).toBe('front');
    expect(engine.prepareGarmentAssets.mock.calls[0][3]).toMatchObject({ scale: 0.25 });
    expect(engine.renderGarment).toHaveBeenCalledWith(
      engine.ctx,
      expect.objectContaining({
        project,
        viewId: 'front',
        scale: 0.25,
        assets: { prepared: true },
      }),
    );
    expect(engine.canvas.toDataURL).toHaveBeenCalledWith('image/webp', 0.85);
  });

  it('leaves out uploads that no longer exist and renders the rest of the design', async () => {
    const engine = fakeEngine();
    const upload = (assetId) => ({ kind: 'asset', assetId });
    let project = createProject({ garmentId: 'kurta' });
    project = addPrintLayer(project, 'collar', { source: upload('ast_deleted001') });
    project = addPrintLayer(project, 'collar', { source: upload('ast_present01') });
    project = addMotif(project, 'front', { source: upload('ast_deleted001') });
    const getAsset = (id) => (id === 'ast_present01' ? { id } : null);
    expect(await renderThumbnail(project, { engine, getAsset })).toBe(URL_OK);
    const drawn = engine.prepareGarmentAssets.mock.calls[0][0];
    expect(listUsedAssetIds(drawn)).toEqual(['ast_present01']);
    expect(drawn.regions['front-body']).toBe(project.regions['front-body']);
    expect(engine.renderGarment.mock.calls[0][1].project).toBe(drawn);
  });

  it('rejects unknown garments and unsafe output', async () => {
    await expect(
      renderThumbnail({ garmentId: 'nope' }, { engine: fakeEngine() }),
    ).rejects.toMatchObject({ code: 'thumbnail/unknown-garment' });
    await expect(
      renderThumbnail(createProject({ garmentId: 'kurta' }), {
        engine: fakeEngine('data:text/html,x'),
      }),
    ).rejects.toMatchObject({
      code: 'thumbnail/render-failed',
    });
  });
});

describe('createThumbnailer / startThumbnails', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('debounces 4 s per project and stores the result', async () => {
    const render = vi.fn(async () => URL_OK);
    const repo = { save: vi.fn(async () => {}) };
    const thumbs = createThumbnailer({ render, repo });
    thumbs.schedule({ id: 'prj_aaaaaa', n: 1 });
    await vi.advanceTimersByTimeAsync(3000);
    thumbs.schedule({ id: 'prj_aaaaaa', n: 2 });
    await vi.advanceTimersByTimeAsync(3999);
    expect(render).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(render).toHaveBeenCalledTimes(1);
    expect(render.mock.calls[0][0]).toEqual({ id: 'prj_aaaaaa', n: 2 });
    expect(repo.save).toHaveBeenCalledWith('prj_aaaaaa', URL_OK);
  });

  it('reports failures without throwing and keeps working', async () => {
    const onError = vi.fn();
    const render = vi
      .fn()
      .mockRejectedValueOnce(new Error('canvas lost'))
      .mockResolvedValue(URL_OK);
    const repo = { save: vi.fn(async () => {}) };
    const thumbs = createThumbnailer({ render, repo, onError });
    thumbs.schedule({ id: 'prj_aaaaaa' });
    await thumbs.flush();
    expect(onError).toHaveBeenCalledOnce();
    thumbs.schedule({ id: 'prj_aaaaaa' });
    await thumbs.flush();
    expect(repo.save).toHaveBeenCalledOnce();
    thumbs.schedule({ id: 'prj_bbbbbb' });
    thumbs.cancel();
    await vi.advanceTimersByTimeAsync(5000);
    expect(render).toHaveBeenCalledTimes(2);
  });

  it('schedules after each successful save of the store, and renders queued work on stop', async () => {
    const store = createStore(() => ({
      project: null,
      persisted: null,
      save: { status: 'idle', savedAt: null },
    }));
    const render = vi.fn(async () => URL_OK);
    const repo = { save: vi.fn(async () => {}) };
    const watcher = startThumbnails(store, { render, repo });
    const project = { id: 'prj_aaaaaa' };
    store.setState({ project, persisted: project, save: { status: 'saving', savedAt: null } });
    store.setState({ save: { status: 'saved', savedAt: 't1' } });
    await vi.advanceTimersByTimeAsync(4000);
    expect(render).toHaveBeenCalledTimes(1);
    store.setState({ save: { status: 'saved', savedAt: 't2' } });
    await watcher.stop();
    expect(render).toHaveBeenCalledTimes(2);
    store.setState({ save: { status: 'saved', savedAt: 't3' } });
    await vi.advanceTimersByTimeAsync(5000);
    expect(render).toHaveBeenCalledTimes(2);
  });
});
