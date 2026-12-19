import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ARCHIVE_IMAGE_FILES, LOOK_IMAGE_FILES } from './images.js';

const IMAGE_DIR = join(dirname(fileURLToPath(import.meta.url)), 'images');

/**
 * Pixel size from a WebP header (RIFF … WEBP + VP8 / VP8L / VP8X chunk).
 * @param {Buffer} bytes
 * @returns {{ width: number, height: number }}
 */
function readWebpSize(bytes) {
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('not a WebP file');
  }
  const chunk = bytes.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') {
    if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a)
      throw new Error('bad VP8 start code');
    return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L') {
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8X') {
    return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
  }
  throw new Error(`unknown WebP chunk ${chunk}`);
}

const fileNameOf = (src) => src.match(/([a-z0-9-]+\.webp)/)?.[1];

const entries = [
  ...Object.entries(LOOK_IMAGE_FILES).flatMap(([number, kinds]) =>
    Object.entries(kinds).map(([kind, image]) => [`look ${number} ${kind}`, image]),
  ),
  ...Object.entries(ARCHIVE_IMAGE_FILES).map(([number, image]) => [`archive ${number}`, image]),
];

describe('lookbook images', () => {
  it('has 40 look photographs and 10 archive swatches', () => {
    expect(Object.keys(LOOK_IMAGE_FILES)).toHaveLength(10);
    Object.values(LOOK_IMAGE_FILES).forEach((kinds) =>
      expect(Object.keys(kinds).sort()).toEqual(['detail', 'hero', 'portrait', 'walk']),
    );
    expect(Object.keys(ARCHIVE_IMAGE_FILES)).toHaveLength(10);
    expect(entries).toHaveLength(50);
  });

  it.each(entries)('%s resolves to a WebP file whose real size is recorded', (_, image) => {
    expect(typeof image.src).toBe('string');
    const fileName = fileNameOf(image.src);
    expect(fileName).toBeTruthy();
    const bytes = readFileSync(join(IMAGE_DIR, fileName));
    expect(bytes.length).toBeGreaterThan(4000);
    expect(bytes.length).toBeLessThan(160_000);
    expect(readWebpSize(bytes)).toEqual({ width: image.width, height: image.height });
  });

  it('ships no stray files in images/', () => {
    const referenced = new Set(entries.map(([, image]) => fileNameOf(image.src)));
    const onDisk = readdirSync(IMAGE_DIR);
    expect(onDisk.sort()).toEqual([...referenced].sort());
  });
});
