import { describe, expect, it } from 'vitest';
import { readPngSize } from './png.js';

/** Signature + IHDR header for a width × height PNG (enough bytes for the reader). */
function pngHeader(width, height) {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

describe('readPngSize', () => {
  it('reads width and height from the IHDR chunk', async () => {
    expect(await readPngSize(new Blob([pngHeader(2400, 3000)]))).toEqual({ width: 2400, height: 3000 });
    expect(await readPngSize(pngHeader(1080, 1350))).toEqual({ width: 1080, height: 1350 });
  });

  it('returns null for anything that is not a PNG', async () => {
    expect(await readPngSize(new Blob(['%PDF-1.4 not a png at all.....']))).toBeNull();
    expect(await readPngSize(new Uint8Array(4))).toBeNull();
  });
});
