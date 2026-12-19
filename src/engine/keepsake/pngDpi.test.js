import { describe, expect, it } from 'vitest';
import { buildPhysChunk, stampPngDpi } from './pngDpi.js';

/** Smallest valid PNG: 1 × 1 transparent pixel. */
const PNG_1PX = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='),
  (c) => c.charCodeAt(0),
);

const chunkTypes = (bytes) => {
  const view = new DataView(bytes.buffer);
  const types = [];
  for (let offset = 8; offset < bytes.length; ) {
    const length = view.getUint32(offset);
    types.push(String.fromCharCode(...bytes.subarray(offset + 4, offset + 8)));
    offset += 12 + length;
  }
  return types;
};

describe('stampPngDpi', () => {
  it('writes 300 dpi as 11811 pixels per metre with a valid CRC', () => {
    const chunk = buildPhysChunk(300);
    const view = new DataView(chunk.buffer);
    expect(view.getUint32(0)).toBe(9);
    expect(String.fromCharCode(...chunk.subarray(4, 8))).toBe('pHYs');
    expect(view.getUint32(8)).toBe(11811);
    expect(view.getUint32(12)).toBe(11811);
    expect(chunk[16]).toBe(1);
    // Reference CRC from zlib.crc32(b'pHYs' + pack('>IIB', 11811, 11811, 1)).
    expect(view.getUint32(17)).toBe(0x78a53f76);
  });

  it('inserts the chunk straight after IHDR, once', () => {
    const stamped = stampPngDpi(PNG_1PX, 300);
    expect(chunkTypes(stamped)).toEqual(['IHDR', 'pHYs', 'IDAT', 'IEND']);
    expect(stamped.length).toBe(PNG_1PX.length + 21);
    expect(stampPngDpi(stamped, 300)).toBe(stamped);
  });

  it('leaves non-PNG bytes alone', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...new Array(40).fill(0)]);
    expect(stampPngDpi(jpeg, 300)).toBe(jpeg);
  });
});
