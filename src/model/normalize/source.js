import { COLOR_SLOTS } from '@/constants';
import { lookupMotif } from '../catalog.js';
import { isIdWithPrefix, isPlainObject, normalizeHexColor, readOwn } from '../internal/fields.js';

/**
 * A valid Source, rebuilt from scratch, or null.
 * Motif sources must name a library motif; asset sources must carry a
 * well-formed 'ast_…' id (and exist, when the context knows the library).
 * @param {unknown} input
 * @param {{ hasAsset?: ((id: string) => boolean)|null }} [ctx]
 * @returns {{ kind: 'motif', motifId: string } | { kind: 'asset', assetId: string } | null}
 */
export function normalizeSource(input, ctx) {
  if (!isPlainObject(input)) return null;
  const kind = readOwn(input, 'kind');
  if (kind === 'motif') {
    const motifId = readOwn(input, 'motifId');
    return lookupMotif(motifId) ? { kind: 'motif', motifId } : null;
  }
  if (kind === 'asset') {
    const assetId = readOwn(input, 'assetId');
    if (!isIdWithPrefix(assetId, 'ast')) return null;
    if (ctx?.hasAsset && !ctx.hasAsset(assetId)) return null;
    return { kind: 'asset', assetId };
  }
  return null;
}

/**
 * Recolour map: only the four known slots, only valid hex colours (normalised).
 * `null` / `undefined` values are dropped, which resets a slot to the motif default.
 * @param {unknown} input
 * @returns {Partial<Record<'primary'|'secondary'|'accent'|'ink', string>>}
 */
export function normalizeSlotColors(input) {
  const colors = {};
  if (!isPlainObject(input)) return colors;
  for (const slot of COLOR_SLOTS) {
    const color = normalizeHexColor(readOwn(input, slot));
    if (color) colors[slot] = color;
  }
  return colors;
}

/** Stable string key for a source (dedupe, caches). */
export function sourceId(source) {
  if (!source) return '';
  return source.kind === 'motif' ? `motif:${source.motifId}` : `asset:${source.assetId}`;
}
