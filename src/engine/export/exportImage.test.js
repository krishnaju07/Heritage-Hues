import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { fixtureGarment, fixtureProject, MOTIF_SOURCE, motifImage } from '@/engine/garment/garment.fixture.js';
import { createMockCanvas, installMockCanvas } from '@/engine/garment/mockCanvas.fixture.js';

vi.mock('@/engine/motif', async (importOriginal) => ({
  ...(await importOriginal()),
  getSourceAspect: () => 2,
  loadSourceImage: vi.fn(async (source) => {
    if (source.motifId === 'missing') throw Object.assign(new Error('gone'), { code: 'engine/source-missing' });
    return { ...motifImage, width: 200, height: 100 };
  }),
}));

const { exportImage } = await import('./exportImage.js');
const { resolveLookMeta } = await import('./presentation.js');
const { prepareGarmentAssets, collectImageRequests } = await import('@/engine/garment/assets.js');

let mock;
beforeAll(() => {
  mock = installMockCanvas();
});
afterAll(() => mock.restore());

const request = (overrides = {}) => ({ target: 'motif', project: fixtureProject(), garment: fixtureGarment, viewId: 'front', scale: 2, ...overrides });

describe('exportImage', () => {
  it('renders a placed motif at its size × scale, reports every step and names the file', async () => {
    const steps = [];
    const result = await exportImage(request({ instanceId: 'mtf_motif01' }), { resolvers: {}, onProgress: (p) => steps.push(p) });
    expect([result.width, result.height]).toEqual([200, 200]);
    expect(result.fileName).toBe('fixture-look-star.png');
    expect(result.blob.type).toBe('image/png');
    expect(steps.map((s) => s.step)).toEqual([1, 2, 3, 4]);
    expect(steps.every((s) => s.total === 4)).toBe(true);
    const drawn = mock.canvases.at(-1).context.calls.find((c) => c.name === 'drawImage');
    expect(drawn.args.slice(1)).toEqual([-100, -100, 200, 200]);
  });

  it('exports a library source at its long side with the source aspect', async () => {
    const result = await exportImage(request({ source: MOTIF_SOURCE, pixelSize: 800 }), { resolvers: {} });
    expect([result.width, result.height]).toEqual([800, 400]);
  });

  it('refuses outputs above the megapixel cap before allocating any canvas', async () => {
    const created = mock.canvases.length;
    await expect(exportImage(request({ target: 'canvas', viewId: 'both', scale: 4 }), { resolvers: {} })).rejects.toMatchObject({ code: 'export/too-large' });
    expect(mock.canvases.length).toBe(created);
  });

  it('stops with export/aborted when the signal fires', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(exportImage(request({ instanceId: 'mtf_motif01' }), { resolvers: {}, signal: controller.signal })).rejects.toMatchObject({ code: 'export/aborted' });
  });

  it('surfaces a missing source as an error instead of an empty file', async () => {
    await expect(exportImage(request({ source: { kind: 'motif', motifId: 'missing' } }), { resolvers: {} })).rejects.toThrow('gone');
  });

  it('renders a canvas export cooperatively: every step once, in order, up to a total known from the start', async () => {
    const steps = [];
    const result = await exportImage(request({ target: 'canvas', scale: 1 }), { resolvers: {}, onProgress: (p) => steps.push(p) });
    expect([result.width, result.height]).toEqual([1200, 1500]);
    expect(steps.map((s) => s.step)).toEqual(steps.map((_, i) => i + 1));
    expect(steps.every((s) => s.total === steps[0].total)).toBe(true);
    expect(steps.at(-1)).toMatchObject({ step: steps[0].total, label: 'Saving the PNG' });
    expect(steps.map((s) => s.label)).toContain('Front view: printing the body');
  });

  it('stops a canvas export with export/aborted mid-render and reports nothing after', async () => {
    const controller = new AbortController();
    const steps = [];
    const onProgress = (p) => {
      steps.push(p);
      if (p.label === 'Front view: printing the body') controller.abort();
    };
    await expect(exportImage(request({ target: 'canvas', scale: 1 }), { resolvers: {}, onProgress, signal: controller.signal })).rejects.toMatchObject({ code: 'export/aborted' });
    expect(steps.at(-1).label).toBe('Front view: printing the body');
    expect(steps.at(-1).step).toBeLessThan(steps[0].total);
  });

  it('validates the request first', async () => {
    await expect(exportImage({ target: 'canvas' }, { resolvers: {} })).rejects.toMatchObject({ code: 'export/invalid-request' });
  });
});

describe('prepareGarmentAssets', () => {
  it('collects one request per source and colours at the largest pixel size', () => {
    const project = fixtureProject();
    project.motifs.front.push({ ...project.motifs.front[0], id: 'mtf_motif02', width: 400, height: 400 });
    const requests = collectImageRequests(project, fixtureGarment, 'front', { scale: 1, resolvers: {} });
    expect(requests).toHaveLength(2);
    expect(requests.find((r) => r.source.motifId === 'fixture-motif').pixelSize).toBe(400);
    expect(collectImageRequests(project, fixtureGarment, 'front', { scale: 1, resolvers: {}, includeMotifs: false })).toHaveLength(1);
  });

  it('records failed images without aborting the render', async () => {
    const project = fixtureProject();
    project.regions.body.prints[0].source = { kind: 'motif', motifId: 'missing' };
    const assets = await prepareGarmentAssets(project, fixtureGarment, 'front', { scale: 1, resolvers: {} });
    expect(assets.failures).toHaveLength(1);
    expect(assets.failures[0].source.motifId).toBe('missing');
    expect(assets.images.size).toBe(1);
  });
});

describe('resolveLookMeta', () => {
  it('prefers look meta, falls back to the project look, and labels the season', () => {
    const look = { project: { name: 'My look', look: { description: 'Own words', fabric: 'Silk', details: '', season: 'festive' } }, meta: { number: '3', fabric: ['Silk', 'Wool'] } };
    expect(resolveLookMeta(look, 0)).toEqual({
      number: '3',
      title: 'My look',
      description: 'Own words',
      fabric: ['Silk', 'Wool'],
      details: '',
      season: 'Festive / Occasionwear',
    });
    expect(resolveLookMeta({ project: { name: 'X' } }, 6).number).toBe('07');
  });
});

describe('fixture canvases', () => {
  it('encode PNG blobs', async () => {
    const blob = await new Promise((resolve) => createMockCanvas(2, 2).toBlob(resolve));
    expect(blob.size).toBeGreaterThan(0);
  });
});
