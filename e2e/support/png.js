import { readFile } from 'node:fs/promises';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/**
 * Read a PNG's pixel dimensions from its IHDR chunk.
 * @param {Buffer} buffer
 * @returns {{ width: number, height: number }}
 */
export function readPngSize(buffer) {
  const isPng = PNG_SIGNATURE.every((byte, i) => buffer[i] === byte);
  if (!isPng) throw new Error('Not a PNG file');
  if (buffer.toString('ascii', 12, 16) !== 'IHDR') throw new Error('PNG is missing its IHDR chunk');
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

/**
 * Click `trigger`, wait for the resulting download and return its PNG size.
 * @param {import('@playwright/test').Page} page
 * @param {() => Promise<unknown>} trigger
 */
export async function downloadPng(page, trigger) {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 60_000 }),
    trigger(),
  ]);
  const path = await download.path();
  const size = readPngSize(await readFile(path));
  return { ...size, fileName: download.suggestedFilename() };
}
