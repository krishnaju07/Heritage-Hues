const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/**
 * Pixel size of a PNG from its IHDR chunk, without decoding the image.
 * @param {Blob | ArrayBuffer | Uint8Array} input
 * @returns {Promise<{ width: number, height: number } | null>} null when it is not a PNG
 */
export async function readPngSize(input) {
  const buffer =
    input instanceof Uint8Array
      ? input
      : new Uint8Array(input instanceof ArrayBuffer ? input : await input.slice(0, 32).arrayBuffer());
  if (buffer.length < 24 || PNG_SIGNATURE.some((byte, i) => buffer[i] !== byte)) return null;
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const chunkType = String.fromCharCode(buffer[12], buffer[13], buffer[14], buffer[15]);
  if (chunkType !== 'IHDR') return null;
  return { width: view.getUint32(16), height: view.getUint32(20) };
}
