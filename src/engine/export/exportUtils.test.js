import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CAPS } from '@/constants';
import { createMockCanvas, installMockCanvas } from '@/engine/garment/mockCanvas.fixture.js';
import { canvasToBlob, downloadBlob, safeFileName } from './blob.js';
import { createProgress } from './progress.js';
import { findContentBounds, trimToContent } from './trim.js';
import { assertExportSize, validateExportRequest } from './validate.js';

const garment = { id: 'kurta', name: 'Kurta', views: { front: { regions: [] }, back: { regions: [] } } };
const project = {
  name: 'Mehfil Bloom',
  regions: { 'front-body': { color: '#111111', prints: [{ id: 'lyr_1', source: { kind: 'motif', motifId: 'ajrakh-rosette' }, repeat: 'grid' }] } },
  borders: { 'bottom-border': { width: 40, layers: [] } },
  motifs: { front: [{ id: 'mtf_star01', name: 'Star', source: { kind: 'motif', motifId: 'ajrakh-eight-point-star' }, width: 200, height: 100 }], back: [] },
};

function alphaData(width, height, filled) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [x, y] of filled) data[(y * width + x) * 4 + 3] = 255;
  return data;
}

describe('validateExportRequest', () => {
  it('rejects unknown targets and unreadable documents', () => {
    expect(() => validateExportRequest({ target: 'video', project, garment })).toThrow(expect.objectContaining({ code: 'export/invalid-request' }));
    expect(() => validateExportRequest({ target: 'canvas', project: null, garment })).toThrow(expect.objectContaining({ code: 'export/invalid-request' }));
    expect(() => validateExportRequest({ target: 'canvas', project, garment, scale: 'big' })).toThrow(expect.objectContaining({ code: 'export/invalid-request' }));
  });

  it('rounds and clamps the scale to 1…4 and resolves views', () => {
    expect(validateExportRequest({ target: 'canvas', project, garment, scale: 9 }).scale).toBe(4);
    expect(validateExportRequest({ target: 'canvas', project, garment, scale: 0.2 }).scale).toBe(1);
    expect(validateExportRequest({ target: 'canvas', project, garment, scale: 2.4, viewId: 'both' }).viewIds).toEqual(['front', 'back']);
    expect(() => validateExportRequest({ target: 'garment', project, garment, viewId: 'side' })).toThrow();
  });

  it('resolves target-specific fields', () => {
    const tile = validateExportRequest({ target: 'pattern-tile', project, garment, regionId: 'front-body', layerIndex: 0, tilePixels: 99999 });
    expect(tile.layer.id).toBe('lyr_1');
    expect(tile.tilePixels).toBe(4096);
    expect(tile.background).toBe('#111111');
    expect(() => validateExportRequest({ target: 'pattern-tile', project, garment, regionId: 'missing' })).toThrow();
    expect(validateExportRequest({ target: 'border', project, garment, slotId: 'bottom-border' }).borderLength).toBe(1200);
    expect(() => validateExportRequest({ target: 'border', project, garment, slotId: 'nope' })).toThrow();
    expect(validateExportRequest({ target: 'motif', project, garment, instanceId: 'mtf_star01' }).instance.name).toBe('Star');
    expect(validateExportRequest({ target: 'motif', project, garment, source: { kind: 'motif', motifId: 'x' }, pixelSize: 5 }).pixelSize).toBe(32);
    expect(() => validateExportRequest({ target: 'motif', project, garment, instanceId: 'mtf_missing' })).toThrow();
  });
});

describe('assertExportSize', () => {
  it('allows exactly the cap and refuses one pixel more with export/too-large', () => {
    expect(() => assertExportSize(CAPS.maxExportPixels / 1000, 1000)).not.toThrow();
    expect(() => assertExportSize(CAPS.maxExportPixels / 1000 + 1, 1000)).toThrow(expect.objectContaining({ code: 'export/too-large' }));
    expect(() => assertExportSize(9600, 6000)).toThrow(/megapixel/);
    expect(() => assertExportSize(0, 10)).toThrow(expect.objectContaining({ code: 'export/invalid-request' }));
  });
});

describe('findContentBounds / trimToContent', () => {
  it('finds the tight box of non-transparent pixels', () => {
    const data = alphaData(10, 8, [[2, 3], [7, 5], [4, 1]]);
    expect(findContentBounds(data, 10, 8)).toEqual({ x: 2, y: 1, width: 6, height: 5 });
    expect(findContentBounds(alphaData(4, 4, []), 4, 4)).toBeNull();
    expect(findContentBounds(alphaData(3, 3, [[0, 0], [2, 2]]), 3, 3)).toEqual({ x: 0, y: 0, width: 3, height: 3 });
  });

  describe('with a mock canvas', () => {
    let mock;
    beforeEach(() => {
      mock = installMockCanvas();
    });
    afterEach(() => mock.restore());

    it('crops to the content plus padding', () => {
      const canvas = createMockCanvas(20, 20);
      const pixels = canvas.getContext().buffer();
      for (const [x, y] of [[5, 6], [12, 15]]) pixels[(y * 20 + x) * 4 + 3] = 255;
      const out = trimToContent(canvas, 3);
      expect([out.width, out.height]).toEqual([8 + 6, 10 + 6]);
      expect(out.getContext().calls.find((c) => c.name === 'drawImage').args).toEqual([canvas, 5, 6, 8, 10, 3, 3, 8, 10]);
    });

    it('refuses an empty canvas', () => {
      expect(() => trimToContent(createMockCanvas(5, 5), 2)).toThrow(expect.objectContaining({ code: 'export/empty' }));
    });
  });
});

describe('blob helpers', () => {
  it('makes file names safe', () => {
    expect(safeFileName('../Look 01: The/Pink Cape?.png')).toBe('Look 01- The-Pink Cape-.png');
    expect(safeFileName('   ')).toBe('hues-design.png');
    expect(safeFileName(`a${'b'.repeat(300)}.png`).length).toBe(120);
  });

  it('wraps toBlob and convertToBlob, and reports a failed encode', async () => {
    const png = await canvasToBlob(createMockCanvas(2, 2));
    expect(png.type).toBe('image/png');
    const offscreen = { convertToBlob: vi.fn(async ({ type }) => new Blob(['x'], { type })) };
    expect((await canvasToBlob(offscreen, 'image/webp', 0.8)).type).toBe('image/webp');
    expect(offscreen.convertToBlob).toHaveBeenCalledWith({ type: 'image/webp', quality: 0.8 });
    await expect(canvasToBlob({ toBlob: (cb) => cb(null) })).rejects.toMatchObject({ code: 'export/encode-failed' });
  });

  it('downloads through an anchor and revokes the URL later', () => {
    vi.useFakeTimers();
    const create = vi.fn(() => 'blob:hues/1');
    const revoke = vi.fn();
    const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
    URL.createObjectURL = create;
    URL.revokeObjectURL = revoke;
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      downloadBlob(new Blob(['x']), 'look/01.png');
      expect(click).toHaveBeenCalledTimes(1);
      expect(document.querySelector('a[download]')).toBeNull();
      expect(revoke).not.toHaveBeenCalled();
      vi.runAllTimers();
      expect(revoke).toHaveBeenCalledWith('blob:hues/1');
      expect(() => downloadBlob('not a blob', 'x.png')).toThrow(expect.objectContaining({ code: 'export/download-failed' }));
    } finally {
      click.mockRestore();
      URL.createObjectURL = original.create;
      URL.revokeObjectURL = original.revoke;
      vi.useRealTimers();
    }
  });
});

describe('createProgress', () => {
  it('reports steps and stops when the signal aborts', () => {
    const controller = new AbortController();
    const seen = [];
    const progress = createProgress((p) => seen.push(p), controller.signal, 3);
    progress.advance('one');
    controller.abort();
    expect(() => progress.advance('two')).toThrow(expect.objectContaining({ code: 'export/aborted' }));
    expect(seen).toEqual([{ step: 1, total: 3, label: 'one' }]);
  });
});
