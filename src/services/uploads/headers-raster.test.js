import { describe, expect, it, vi } from 'vitest';
import { CAPS } from '@/constants';
import { AppError } from '@/utils';
import {
  readJpegHeader,
  readPngHeader,
  readRasterHeader,
  readWebpHeader,
  sniffImageType,
} from './headers.js';
import { assertRasterSize, fitWithin, processRaster } from './raster.js';
import {
  gifBytes,
  jpegBytes,
  pngBytes,
  utf8,
  webpExtendedBytes,
  webpLosslessBytes,
  webpLossyBytes,
} from './__fixtures__/bytes.js';

const code = (fn) => {
  try {
    fn();
  } catch (error) {
    return error instanceof AppError ? error.code : `non-app:${error?.message}`;
  }
  return null;
};

describe('sniffImageType', () => {
  it('identifies each accepted format by magic bytes', () => {
    expect(sniffImageType(pngBytes(10, 10))).toBe('image/png');
    expect(sniffImageType(jpegBytes(10, 10))).toBe('image/jpeg');
    expect(sniffImageType(webpLossyBytes(10, 10))).toBe('image/webp');
    expect(sniffImageType(utf8('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBe('image/svg+xml');
    expect(
      sniffImageType(
        utf8('\uFEFF  <?xml version="1.0"?>\n<!-- x -->\n<svg viewBox="0 0 1 1"></svg>'),
      ),
    ).toBe('image/svg+xml');
  });

  it('rejects everything else', () => {
    expect(sniffImageType(gifBytes())).toBeNull();
    expect(sniffImageType(utf8('<html><svg></svg></html>'))).toBeNull();
    expect(sniffImageType(utf8('<?xml version="1.0"?><html/>'))).toBeNull();
    expect(sniffImageType(utf8('GIF89a <svg'))).toBeNull();
    expect(sniffImageType(new Uint8Array([0x89, 0x50]))).toBeNull();
    expect(sniffImageType('not bytes')).toBeNull();
  });
});

describe('header parsing (before decode)', () => {
  it('PNG IHDR with alpha detection', () => {
    expect(readPngHeader(pngBytes(640, 480))).toEqual({ width: 640, height: 480, hasAlpha: true });
    expect(readPngHeader(pngBytes(8, 8, { colorType: 2 }))).toEqual({
      width: 8,
      height: 8,
      hasAlpha: false,
    });
    expect(
      readPngHeader(
        pngBytes(8, 8, {
          colorType: 3,
          chunks: [
            ['PLTE', [0, 0, 0]],
            ['tRNS', [0]],
          ],
        }),
      ).hasAlpha,
    ).toBe(true);
    expect(readPngHeader(pngBytes(100_000, 100_000)).width).toBe(100_000);
  });

  it('PNG corruption', () => {
    const bytes = pngBytes(10, 10);
    bytes[12] = 0x58;
    expect(code(() => readPngHeader(bytes))).toBe('upload/corrupt');
    expect(code(() => readPngHeader(pngBytes(0, 10)))).toBe('upload/corrupt');
    expect(code(() => readPngHeader(pngBytes(10, 10, { colorType: 9 })))).toBe('upload/corrupt');
    expect(code(() => readPngHeader(pngBytes(10, 10).subarray(0, 20)))).toBe('upload/corrupt');
  });

  it('JPEG SOF0 / SOF1 / SOF2 behind APP segments and fill bytes', () => {
    expect(readJpegHeader(jpegBytes(1920, 1080))).toEqual({
      width: 1920,
      height: 1080,
      hasAlpha: false,
    });
    expect(readJpegHeader(jpegBytes(300, 200, { sof: 0xc1 })).width).toBe(300);
    expect(readJpegHeader(jpegBytes(300, 200, { sof: 0xc2, exif: false, fill: true })).height).toBe(
      200,
    );
  });

  it('JPEG unsupported and corrupt variants', () => {
    expect(code(() => readJpegHeader(jpegBytes(10, 10, { sof: 0xc3 })))).toBe(
      'upload/unsupported-jpeg',
    );
    expect(code(() => readJpegHeader(jpegBytes(10, 0)))).toBe('upload/corrupt');
    expect(code(() => readJpegHeader(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2])))).toBe(
      'upload/corrupt',
    );
    expect(code(() => readJpegHeader(new Uint8Array([0xff, 0xd8, 0x00, 0x00, 0, 0])))).toBe(
      'upload/corrupt',
    );
    expect(
      code(() => readJpegHeader(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x01, 0, 0]))),
    ).toBe('upload/corrupt');
  });

  it('WebP VP8, VP8L and VP8X', () => {
    expect(readWebpHeader(webpLossyBytes(800, 600))).toEqual({
      width: 800,
      height: 600,
      hasAlpha: false,
    });
    expect(readWebpHeader(webpLosslessBytes(16384, 3))).toEqual({
      width: 16384,
      height: 3,
      hasAlpha: true,
    });
    expect(readWebpHeader(webpLosslessBytes(5, 5, { alpha: false })).hasAlpha).toBe(false);
    expect(readWebpHeader(webpExtendedBytes(20_000, 9, { alpha: true }))).toEqual({
      width: 20_000,
      height: 9,
      hasAlpha: true,
    });
    const broken = webpLossyBytes(10, 10);
    broken[23] = 0;
    expect(code(() => readWebpHeader(broken))).toBe('upload/corrupt');
    expect(code(() => readRasterHeader(pngBytes(1, 1), 'image/gif'))).toBe(
      'upload/unsupported-type',
    );
  });
});

describe('raster limits and processing', () => {
  it('assertRasterSize and fitWithin', () => {
    expect(() => assertRasterSize(CAPS.uploadMaxSide, CAPS.uploadMaxSide)).not.toThrow();
    expect(code(() => assertRasterSize(CAPS.uploadMaxSide + 1, 10))).toBe('upload/too-many-pixels');
    expect(code(() => assertRasterSize(NaN, 10))).toBe('upload/corrupt');
    expect(fitWithin(4000, 2000, 2400)).toEqual({ width: 2400, height: 1200 });
    expect(fitWithin(100, 50, 2400)).toEqual({ width: 100, height: 50 });
  });

  const decoded = (width, height) => ({ width, height, close: vi.fn() });
  const encoder = (url = 'data:image/png;base64,AAAA') => vi.fn(() => url);

  it('refuses pixel bombs without decoding', async () => {
    const decode = vi.fn();
    await expect(
      processRaster(pngBytes(50_000, 50_000), 'image/png', { decode }),
    ).rejects.toMatchObject({ code: 'upload/too-many-pixels' });
    await expect(
      processRaster(webpExtendedBytes(16_000, 16_000), 'image/webp', { decode }),
    ).rejects.toMatchObject({ code: 'upload/too-many-pixels' });
    expect(decode).not.toHaveBeenCalled();
  });

  it('downscales, picks PNG for alpha and WebP for opaque, closes the bitmap', async () => {
    const bitmap = decoded(4000, 3000);
    const encode = encoder();
    const result = await processRaster(pngBytes(4000, 3000), 'image/png', {
      decode: async () => bitmap,
      encode,
    });
    expect(result).toEqual({ dataUrl: 'data:image/png;base64,AAAA', width: 2400, height: 1800 });
    expect(encode).toHaveBeenCalledWith(
      bitmap,
      { width: 2400, height: 1800 },
      { type: 'image/png', quality: 0.92 },
    );
    expect(bitmap.close).toHaveBeenCalled();
    const webpEncode = encoder('data:image/webp;base64,UklGRg==');
    await processRaster(jpegBytes(800, 600), 'image/jpeg', {
      decode: async () => decoded(800, 600),
      encode: webpEncode,
    });
    expect(webpEncode.mock.calls[0][2].type).toBe('image/webp');
  });

  it('re-encodes: the stored data URL is the encoder output, never the original bytes (EXIF dropped)', async () => {
    const bytes = jpegBytes(64, 64);
    const decode = vi.fn(async (blob) => {
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toBe('image/jpeg');
      return decoded(64, 64);
    });
    const result = await processRaster(bytes, 'image/jpeg', {
      decode,
      encode: encoder('data:image/webp;base64,UklGRg=='),
    });
    expect(atob(result.dataUrl.split(',')[1])).not.toContain('GPS');
  });

  it('wraps decoder failures and rejects unsafe encoder output', async () => {
    const failing = async () => {
      throw new DOMException('bad image', 'InvalidStateError');
    };
    await expect(
      processRaster(pngBytes(10, 10), 'image/png', { decode: failing }),
    ).rejects.toMatchObject({ code: 'upload/decode-failed' });
    const bitmap = decoded(10, 10);
    await expect(
      processRaster(pngBytes(10, 10), 'image/png', {
        decode: async () => bitmap,
        encode: encoder('data:text/html;base64,PHNjcmlwdD4='),
      }),
    ).rejects.toMatchObject({ code: 'upload/encode-failed' });
    expect(bitmap.close).toHaveBeenCalled();
    await expect(
      processRaster(pngBytes(10, 10), 'image/png', {
        decode: async () => decoded(9000, 9000),
        encode: encoder(),
      }),
    ).rejects.toMatchObject({ code: 'upload/too-many-pixels' });
  });

  it('reports a missing createImageBitmap / canvas as an unsupported browser', async () => {
    await expect(processRaster(pngBytes(10, 10), 'image/png')).rejects.toMatchObject({
      code: 'upload/unsupported-browser',
    });
  });
});
