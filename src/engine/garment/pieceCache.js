/*
 * Cache of composited garment pieces (a region's dyed + printed + displaced
 * artwork, a border band's displaced artwork) so a re-render only redoes the
 * pieces whose inputs changed. Keys combine object identities of frozen
 * garment data and decoded images with the JSON of the piece's style.
 */
import { createLru } from '@/engine/fabric/lru.js';
import { context2d, newCanvas } from '@/engine/fabric/canvasKit.js';

/** Pieces above this many pixels (large exports) are not worth caching. */
export const MAX_CACHED_PIECE = 4_000_000;
const pieces = createLru({ max: 96, maxCost: 20_000_000, costOf: (entry) => entry.canvas.width * entry.canvas.height });

const ids = new WeakMap();
let nextId = 1;

/** Stable small integer for an object (garment regions, view borders, images). */
export function objectId(value) {
  if (!value || (typeof value !== 'object' && typeof value !== 'function')) return 0;
  let id = ids.get(value);
  if (!id) {
    id = nextId++;
    ids.set(value, id);
  }
  return id;
}

/** @returns {{ canvas: object, rect: object } | undefined} */
export function getPiece(key) {
  return key ? pieces.get(key) : undefined;
}

/**
 * Keep a copy of the first rect.width × rect.height pixels of a scratch canvas.
 * @returns {{ canvas: object, rect: object }}
 */
export function storePiece(key, scratch, rect) {
  const canvas = newCanvas(rect.width, rect.height);
  context2d(canvas).drawImage(scratch, 0, 0, rect.width, rect.height, 0, 0, rect.width, rect.height);
  const entry = { canvas, rect };
  if (key && rect.width * rect.height <= MAX_CACHED_PIECE) pieces.set(key, entry);
  return entry;
}

/** Drop every cached piece (memory pressure, tests). */
export function clearPieceCache() {
  pieces.clear();
}
