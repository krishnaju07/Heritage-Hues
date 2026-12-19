import { describe, expect, it } from 'vitest';
import { crc32, createZip } from './zip.js';

const bytes = (text) => new TextEncoder().encode(text);

describe('crc32', () => {
  it('matches the standard check value', () => {
    expect(crc32(bytes('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
  });
});

describe('createZip', () => {
  it('writes a readable stored archive with every entry', async () => {
    const zip = await createZip(
      [
        { name: 'cover.png', blob: new Blob([bytes('cover')]) },
        { name: 'look-01.png', blob: new Blob([bytes('look one')]) },
      ],
      { date: new Date(2026, 11, 19, 10, 30, 0) },
    );
    expect(zip.type).toBe('application/zip');
    const view = new DataView(await zip.arrayBuffer());
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    const end = view.byteLength - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(2);
    const centralOffset = view.getUint32(end + 16, true);
    expect(view.getUint32(centralOffset, true)).toBe(0x02014b50);
    // First entry: stored, sizes and CRC match the data.
    expect(view.getUint16(8, true)).toBe(0);
    expect(view.getUint32(14, true)).toBe(crc32(bytes('cover')));
    expect(view.getUint32(18, true)).toBe(5);
    const nameLength = view.getUint16(26, true);
    const name = new TextDecoder().decode(new Uint8Array(view.buffer, 30, nameLength));
    expect(name).toBe('cover.png');
  });

  it('makes entry names flat and unique', async () => {
    const zip = await createZip([
      { name: '../a.png', blob: new Blob([bytes('1')]) },
      { name: '../a.png', blob: new Blob([bytes('2')]) },
    ]);
    const text = new TextDecoder().decode(new Uint8Array(await zip.arrayBuffer()));
    expect(text).toContain('-a.png');
    expect(text).toContain('-a-2.png');
    expect(text).not.toContain('../');
  });

  it('refuses an empty archive', async () => {
    await expect(createZip([])).rejects.toThrow(TypeError);
  });
});
