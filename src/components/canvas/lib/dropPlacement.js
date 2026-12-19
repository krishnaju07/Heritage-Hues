/*
 * Drag-and-drop payloads from the library and where a dropped motif lands.
 * The payload (MIME SOURCE_MIME) is a JSON Source (docs/ARCHITECTURE.md §4.1);
 * it crosses a boundary, so its shape is checked before use.
 */
import { ARTBOARD, LIMITS } from '@/constants';
import { clamp, isValidId } from '@/utils';

export const SOURCE_MIME = 'application/x-hues-source';

const MOTIF_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Parses a dropped Source. Returns null for anything that is not a well-formed
 * `{ kind: 'motif', motifId }` or `{ kind: 'asset', assetId }`.
 * @param {string} raw
 * @returns {{ kind: 'motif', motifId: string } | { kind: 'asset', assetId: string } | null}
 */
export function parseSourcePayload(raw) {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 2000) return null;
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  if (data.kind === 'motif' && typeof data.motifId === 'string' && data.motifId.length <= 80 && MOTIF_ID.test(data.motifId)) {
    return { kind: 'motif', motifId: data.motifId };
  }
  if (data.kind === 'asset' && isValidId(data.assetId)) return { kind: 'asset', assetId: data.assetId };
  return null;
}

/** True when a drag carries a library source or files we can place. */
export function hasDroppableData(types) {
  const list = Array.from(types ?? []);
  return list.includes(SOURCE_MIME) || list.includes('Files');
}

/**
 * Size and centre for a motif dropped at `point` (garment units). The long side
 * is `size` (LIMITS.motifSize default) and the source's aspect is kept; the
 * centre is kept on the artboard.
 * @param {{ point: {x:number,y:number}, aspect?: number, size?: number }} input
 * @returns {{ x: number, y: number, width: number, height: number }}
 */
export function placeDroppedSource({ point, aspect = 1, size = LIMITS.motifSize.default }) {
  const ratio = Number.isFinite(aspect) && aspect > 0 ? clamp(aspect, 0.05, 20) : 1;
  const long = clamp(size, LIMITS.motifSize.min, LIMITS.motifSize.max);
  const width = ratio >= 1 ? long : long * ratio;
  const height = ratio >= 1 ? long / ratio : long;
  return {
    x: clamp(point.x, 0, ARTBOARD.width),
    y: clamp(point.y, 0, ARTBOARD.height),
    width: Math.max(LIMITS.motifSize.min, width),
    height: Math.max(LIMITS.motifSize.min, height),
  };
}
