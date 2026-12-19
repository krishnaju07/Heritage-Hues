import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@/utils';

vi.mock('./rasterize.js', () => ({
  rasterizeSource: vi.fn(async (_resolved, _colors, bucket) => ({ width: bucket, height: bucket, bucket })),
}));

const { rasterizeSource } = await import('./rasterize.js');
const {
  bucketPixelSize,
  clearSourceImageCache,
  getSourceImageCacheSize,
  IMAGE_CACHE_LIMIT,
  loadSourceImage,
  peekSourceImage,
} = await import('./imageCache.js');
const { createResolvers } = await import('./resolve.js');

const MOTIF = { size: [10, 10], shapes: [], defaultColors: {} };
const resolvers = createResolvers({ getMotif: (id) => (id.startsWith('m') ? MOTIF : null), getAsset: () => null });
const source = (id = 'm1') => ({ kind: 'motif', motifId: id });

beforeEach(() => {
  clearSourceImageCache();
  rasterizeSource.mockClear();
});
afterEach(() => vi.restoreAllMocks());

describe('bucketPixelSize', () => {
  it('rounds up to the next bucket between 32 and 4096 px', () => {
    expect(bucketPixelSize(1)).toBe(32);
    expect(bucketPixelSize(33)).toBe(48);
    expect(bucketPixelSize(500)).toBe(512);
    expect(bucketPixelSize(513)).toBe(768);
    expect(bucketPixelSize(9000)).toBe(4096);
    expect(bucketPixelSize(Number.NaN)).toBe(256);
  });
});

describe('loadSourceImage', () => {
  it('decodes once per bucket and shares in-flight decodes', async () => {
    const [a, b] = await Promise.all([
      loadSourceImage(source(), {}, 300, resolvers),
      loadSourceImage(source(), {}, 380, resolvers),
    ]);
    expect(a).toBe(b);
    expect(a.bucket).toBe(384);
    expect(rasterizeSource).toHaveBeenCalledTimes(1);
    await loadSourceImage(source(), {}, 700, resolvers);
    expect(rasterizeSource).toHaveBeenCalledTimes(2);
  });

  it('keys by colourway', async () => {
    await loadSourceImage(source(), { primary: '#111' }, 64, resolvers);
    await loadSourceImage(source(), { primary: '#222' }, 64, resolvers);
    expect(rasterizeSource).toHaveBeenCalledTimes(2);
  });

  it('rejects unknown sources with an AppError', async () => {
    await expect(loadSourceImage(source('x-missing'), {}, 64, resolvers)).rejects.toMatchObject({
      code: 'engine/source-missing',
    });
  });

  it('wraps decode failures in an AppError and forgets the failed entry', async () => {
    rasterizeSource.mockRejectedValueOnce(new Error('boom'));
    const failure = loadSourceImage(source(), {}, 64, resolvers);
    await expect(failure).rejects.toBeInstanceOf(AppError);
    await expect(failure).rejects.toMatchObject({ code: 'engine/image-decode' });
    expect(getSourceImageCacheSize()).toBe(0);
    await expect(loadSourceImage(source(), {}, 64, resolvers)).resolves.toMatchObject({ bucket: 64 });
  });

  it('keeps at most 240 entries (LRU)', async () => {
    for (let i = 0; i < IMAGE_CACHE_LIMIT + 10; i += 1) await loadSourceImage(source(`m${i}`), {}, 64, resolvers);
    expect(getSourceImageCacheSize()).toBe(IMAGE_CACHE_LIMIT);
    expect(peekSourceImage(source('m0'), {}, 64)).toBeNull();
    expect(peekSourceImage(source(`m${IMAGE_CACHE_LIMIT + 9}`), {}, 64)).not.toBeNull();
  });
});

describe('peekSourceImage', () => {
  it('returns null before decode and the image after', async () => {
    const pending = loadSourceImage(source(), {}, 64, resolvers);
    expect(peekSourceImage(source(), {}, 64)).toBeNull();
    await pending;
    expect(peekSourceImage(source(), {}, 64)).toMatchObject({ bucket: 64 });
  });

  it('falls back to the nearest decoded bucket, preferring larger ones', async () => {
    await loadSourceImage(source(), {}, 32, resolvers);
    await loadSourceImage(source(), {}, 1024, resolvers);
    expect(peekSourceImage(source(), {}, 200).bucket).toBe(1024);
    expect(peekSourceImage(source(), {}, 4000).bucket).toBe(1024);
    expect(peekSourceImage(source(), { primary: '#123456' }, 200)).toBeNull();
  });
});
