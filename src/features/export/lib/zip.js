/*
 * Minimal ZIP writer (method 0, "stored"). PNG and PDF data is already compressed, so
 * storing is as small as deflating and needs no dependency. Used to hand multi-file
 * exports (presentation sheets, the keepsake pack) over as a single download, which
 * avoids the browser's "download multiple files" prompt.
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

/** CRC-32 (IEEE) of a byte array. */
export function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** MS-DOS date/time fields used by ZIP headers. */
function dosDateTime(date) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

/** Path separators and characters Windows forbids in file names. */
const UNSAFE_NAME_CHARS = /[\\/:*?"<>|]+/g;

/** Drop control characters (code points below 0x20) without a control-character regex. */
const stripControlChars = (text) => Array.from(text, (char) => (char.charCodeAt(0) < 0x20 ? '-' : char)).join('');

/** File names inside the archive: no folders, no traversal, unique. */
function uniqueEntryNames(names) {
  const seen = new Map();
  return names.map((raw) => {
    const name = stripControlChars(String(raw)).replace(UNSAFE_NAME_CHARS, '-').replace(/^\.+/, '') || 'file';
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    if (count === 0) return name;
    const dot = name.lastIndexOf('.');
    return dot > 0 ? `${name.slice(0, dot)}-${count + 1}${name.slice(dot)}` : `${name}-${count + 1}`;
  });
}

/**
 * Build a ZIP archive.
 * @param {Array<{ name: string, blob: Blob }>} files
 * @param {{ date?: Date }} [options]
 * @returns {Promise<Blob>} application/zip
 */
export async function createZip(files, { date = new Date() } = {}) {
  if (!Array.isArray(files) || files.length === 0) throw new TypeError('createZip needs at least one file.');
  const encoder = new TextEncoder();
  const { time, day } = dosDateTime(date);
  const names = uniqueEntryNames(files.map((file) => file.name));
  const parts = [];
  const central = [];
  let offset = 0;

  for (let i = 0; i < files.length; i += 1) {
    const data = new Uint8Array(await files[i].blob.arrayBuffer());
    const name = encoder.encode(names[i]);
    const crc = crc32(data);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true); // version needed
    local.setUint16(6, 0x0800, true); // UTF-8 names
    local.setUint16(8, 0, true); // stored
    local.setUint16(10, time, true);
    local.setUint16(12, day, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    parts.push(local.buffer, name, data);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true); // version made by
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(10, 0, true);
    entry.setUint16(12, time, true);
    entry.setUint16(14, day, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, data.length, true);
    entry.setUint32(24, data.length, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offset, true);
    central.push(entry.buffer, name);

    offset += 30 + name.length + data.length;
  }

  const centralSize = central.reduce((sum, part) => sum + part.byteLength, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);

  return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
}
