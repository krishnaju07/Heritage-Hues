import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { sourceKey } from '@/engine/motif';
import { fixtureGarment, fixtureProject, MOTIF_SOURCE, motifImage, PRINT_SOURCE, printImage } from './garment.fixture.js';
import { installMockCanvas } from './mockCanvas.fixture.js';

const painted = vi.hoisted(() => []);

vi.mock('@/engine/pattern', async (importOriginal) => ({
  ...(await importOriginal()),
  paintPrintLayer: (ctx, { layer, bounds }) => {
    painted.push({ kind: 'print', id: layer.id, bounds });
    ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  },
}));

vi.mock('@/engine/border', async (importOriginal) => ({
  ...(await importOriginal()),
  paintBorder: (ctx, { viewBorder }) => {
    painted.push({ kind: 'border', id: viewBorder.id });
    ctx.fillRect(100, 655, 400, 30);
  },
}));

vi.mock('@/assets/textures', () => ({
  getTexture: (id) => ({
    id,
    params: { weave: id === 'silk' ? 'satin' : 'plain', pitch: 3, slub: 0.2, noise: 0.3, contrast: 0.5, sheen: { strength: id === 'silk' ? 0.8 : 0, angle: 0, width: 0.4 }, sheer: false },
  }),
}));

const { renderGarment, renderEditorLayers } = await import('./render.js');
const { clearPieceCache } = await import('./pieceCache.js');

let mock;
beforeAll(() => {
  mock = installMockCanvas();
});
afterAll(() => mock.restore());
beforeEach(() => {
  painted.length = 0;
  clearPieceCache();
});

const assets = {
  viewId: 'front',
  scale: 0.5,
  images: new Map([
    [sourceKey(PRINT_SOURCE, {}), printImage],
    [sourceKey(MOTIF_SOURCE, {}), motifImage],
  ]),
  failures: [],
};

function render(options = {}) {
  const canvas = { width: 600, height: 750 };
  const calls = [];
  const stack = [];
  const ctx = {
    canvas,
    calls,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    shadowBlur: 0,
    save() {
      stack.push([this.globalAlpha, this.globalCompositeOperation, this.shadowBlur]);
    },
    restore() {
      [this.globalAlpha, this.globalCompositeOperation, this.shadowBlur] = stack.pop() ?? [1, 'source-over', 0];
    },
    setTransform() {},
    translate() {},
    rotate() {},
    scale() {},
    clip() {
      calls.push({ name: 'clip', op: this.globalCompositeOperation });
    },
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
  };
  for (const name of ['fill', 'fillRect', 'drawImage', 'stroke']) {
    ctx[name] = function record(...args) {
      calls.push({ name, args, op: this.globalCompositeOperation, alpha: this.globalAlpha, shadow: this.shadowBlur ?? 0 });
    };
  }
  renderGarment(ctx, { project: fixtureProject(options.project), garment: fixtureGarment, viewId: 'front', scale: 0.5, assets, ...options.render });
  return calls;
}

const drawsOf = (calls, op) => calls.filter((c) => c.name === 'drawImage' && c.op === op);
/** The cast shadow is a cached quarter-resolution canvas stretched over the artboard. */
const isShadowDraw = (c) => c.name === 'drawImage' && c.args[0]?.width === 150 && c.args[3] === 600;
const indexOf = (calls, predicate) => calls.findIndex(predicate);

describe('renderGarment composite order', () => {
  it('draws stage → shadow → regions → borders → motifs → shade → light → texture → details', () => {
    const calls = render();
    const stage = indexOf(calls, (c) => c.name === 'fillRect');
    const shadow = indexOf(calls, isShadowDraw);
    const printedBody = indexOf(calls, (c, i) => i > shadow && c.name === 'drawImage' && c.args.length === 9);
    const sleeve = indexOf(calls, (c) => c.name === 'fill');
    const border = indexOf(calls, (c, i) => i > sleeve && c.name === 'drawImage' && c.args.length === 9);
    const motif = indexOf(calls, (c) => c.name === 'drawImage' && c.args[0] === motifImage);
    const shade = indexOf(calls, (c) => c.name === 'drawImage' && c.op === 'multiply' && c.args[0] !== motifImage);
    const light = indexOf(calls, (c) => c.name === 'drawImage' && c.op === 'screen');
    const texture = indexOf(calls, (c) => c.name === 'drawImage' && c.op === 'soft-light');
    const details = calls.length - 1;
    const order = [stage, shadow, printedBody, sleeve, border, motif, shade, light, texture, details];
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(calls[details].name).toBe('drawImage');
    expect(painted.map((p) => p.kind)).toEqual(['print', 'border']);
  });

  it('draws the placed motif with its blend, opacity and the garment clip', () => {
    const calls = render();
    const motif = calls.find((c) => c.name === 'drawImage' && c.args[0] === motifImage);
    expect(motif.op).toBe('multiply');
    expect(motif.alpha).toBeCloseTo(0.8, 6);
    expect(motif.args.slice(1)).toEqual([-50, -50, 100, 100]);
    expect(calls[calls.indexOf(motif) - 1].name).toBe('clip');
  });

  it('grows tiling print bounds by the displacement margin, centred on the region', () => {
    render();
    const { bounds } = painted.find((p) => p.kind === 'print');
    expect(bounds.x + bounds.width / 2).toBeCloseTo(300, 6);
    expect(bounds.width).toBeGreaterThan(400);
  });
});

describe('renderGarment layer flags', () => {
  it('skips each layer when its flag is false', () => {
    expect(drawsOf(render({ render: { layers: { motifs: false } } }), 'multiply').some((c) => c.args[0] === motifImage)).toBe(false);
    const unshaded = render({ render: { layers: { shading: false } } });
    expect(drawsOf(unshaded, 'screen')).toHaveLength(0);
    expect(drawsOf(unshaded, 'multiply').every((c) => c.args[0] === motifImage)).toBe(true);
    expect(drawsOf(render({ render: { layers: { texture: false } } }), 'soft-light')).toHaveLength(0);
    painted.length = 0;
    render({ render: { layers: { borders: false, prints: false } } });
    expect(painted).toHaveLength(0);
    const noStage = render({ render: { layers: { stage: false, shadow: false } } });
    expect(noStage.some((c) => c.name === 'fillRect')).toBe(false);
    expect(noStage.some(isShadowDraw)).toBe(false);
  });

  it('renders a transparent stage without the backdrop', () => {
    const calls = render({ render: { transparent: true, layers: { shadow: false } } });
    expect(calls.some((c) => c.name === 'fillRect')).toBe(false);
  });

  it('is a clean flat when every realism slider and the texture are at 0', () => {
    const calls = render({ project: { realism: { folds: 0, shadows: 0, sheen: 0 }, fabric: { textureId: 'cotton', intensity: 0 } } });
    expect(drawsOf(calls, 'screen')).toHaveLength(0);
    expect(drawsOf(calls, 'soft-light')).toHaveLength(0);
    expect(drawsOf(calls, 'multiply').every((c) => c.args[0] === motifImage)).toBe(true);
  });

  it('only reads back pixels for displacement when folds are on', () => {
    const readbacks = () => mock.canvases.reduce((n, c) => n + (c.context?.calls.filter((call) => call.name === 'getImageData').length ?? 0), 0);
    const before = readbacks();
    render({ project: { realism: { folds: 0, shadows: 0.5, sheen: 0 } } });
    expect(readbacks()).toBe(before);
    render();
    expect(readbacks()).toBeGreaterThan(before);
  });

  it('hides regions that are not visible', () => {
    const project = fixtureProject();
    project.regions.sleeve = { ...project.regions.sleeve, visible: false };
    const calls = render({ project: { regions: project.regions } });
    expect(calls.filter((c) => c.name === 'fill')).toHaveLength(0);
  });
});

describe('renderEditorLayers', () => {
  it('returns base without motifs, the three overlays with their operations, and details', () => {
    const stack = renderEditorLayers(fixtureProject(), fixtureGarment, 'front', { scale: 0.5, assets });
    expect([stack.width, stack.height]).toEqual([600, 750]);
    expect(stack.base.context.calls.some((c) => c.name === 'drawImage' && c.args[0] === motifImage)).toBe(false);
    expect(stack.overlay.shade).toBeTruthy();
    expect(stack.overlay.light).toBeTruthy();
    expect(stack.overlay.texture).toBeTruthy();
    expect(stack.details).toBeTruthy();
    expect(stack.composites.map((c) => [c.name, c.operation])).toEqual([
      ['shade', 'multiply'],
      ['light', 'screen'],
      ['texture', 'soft-light'],
    ]);
  });

  it('shares the overlay canvases with renderGarment (same pixels in both paths)', () => {
    const stack = renderEditorLayers(fixtureProject(), fixtureGarment, 'front', { scale: 0.5, assets });
    const calls = render();
    expect(drawsOf(calls, 'screen')[0].args[0]).toBe(stack.overlay.light);
    expect(drawsOf(calls, 'soft-light')[0].args[0]).toBe(stack.overlay.texture);
    expect(calls.at(-1).args[0]).toBe(stack.details);
  });

  it('rejects unknown views and scales with AppErrors', () => {
    expect(() => renderEditorLayers(fixtureProject(), fixtureGarment, 'side', { scale: 1, assets })).toThrow(expect.objectContaining({ code: 'render/unknown-view' }));
    expect(() => renderEditorLayers(fixtureProject(), fixtureGarment, 'front', { scale: 0, assets })).toThrow(expect.objectContaining({ code: 'render/invalid-scale' }));
  });
});
