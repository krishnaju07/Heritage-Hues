/*
 * Stamp a resolution (pHYs chunk) into a PNG so print shops and image editors
 * open a 300 dpi keepsake at its true physical size. Canvas encoders never
 * write this chunk themselves.
 */

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const IHDR_END = 33; // 8-byte signature + IHDR (4 length + 4 type + 13 data + 4 crc)

let crcTable = null;

function crc32(bytes) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

const isPng = (bytes) => bytes.length > IHDR_END && SIGNATURE.every((b, i) => bytes[i] === b);

/** Whether a chunk of `type` appears before the image data. */
function hasChunk(bytes, type) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 8;
  while (offset + 8 <= bytes.length) {
    const length = view.getUint32(offset);
    const name = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    if (name === type) return true;
    if (name === 'IDAT' || name === 'IEND') return false;
    offset += 12 + length;
  }
  return false;
}

/** The 21-byte pHYs chunk for a resolution in dots per inch. */
export function buildPhysChunk(dpi) {
  const ppm = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // 'pHYs'
  view.setUint32(8, ppm);
  view.setUint32(12, ppm);
  chunk[16] = 1; // unit: metre
  view.setUint32(17, crc32(chunk.subarray(4, 17)));
  return chunk;
}

/**
 * PNG bytes with a pHYs chunk after IHDR (unchanged when not a PNG or already stamped).
 * @param {Uint8Array} bytes
 * @param {number} dpi
 * @returns {Uint8Array}
 */
export function stampPngDpi(bytes, dpi) {
  if (!isPng(bytes) || !(dpi > 0) || hasChunk(bytes, 'pHYs')) return bytes;
  const phys = buildPhysChunk(dpi);
  const out = new Uint8Array(bytes.length + phys.length);
  out.set(bytes.subarray(0, IHDR_END), 0);
  out.set(phys, IHDR_END);
  out.set(bytes.subarray(IHDR_END), IHDR_END + phys.length);
  return out;
}

/**
 * Blob variant of stampPngDpi.
 * @param {Blob} blob image/png
 * @param {number} dpi
 * @returns {Promise<Blob>}
 */
export async function withPngDpi(blob, dpi) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const stamped = stampPngDpi(bytes, dpi);
  return stamped === bytes ? blob : new Blob([stamped], { type: 'image/png' });
}
