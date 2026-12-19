/*
 * Sources (§4.1) → drawable definitions. Library motifs come from
 * '@/assets/motifs'; uploads come from the caller's getAsset (library store).
 * Raster assets are only accepted when their data URL passes the one
 * image-source guard (isSafeImageDataUrl), here and again at decode time.
 */
import { getMotif as getLibraryMotif } from '@/assets/motifs';
import { COLOR_SLOTS } from '@/constants';
import { isSafeImageDataUrl } from '@/utils';
import { toHex } from '../color/index.js';
import { isMotifDef } from './svg.js';

/**
 * @typedef {{ getMotif: (id: string) => object | null, getAsset: (id: string) => object | null }} Resolvers
 * @typedef {{ kind: 'motif', motif: object } | { kind: 'raster', asset: object } | { kind: 'vector', asset: object }} ResolvedSource
 */

/**
 * Resolvers for sources. `getMotif` defaults to the built-in library.
 * @param {{ getAsset?: (id: string) => object | null | undefined, getMotif?: (id: string) => object | null | undefined }} [options]
 * @returns {Resolvers}
 */
export function createResolvers({ getAsset, getMotif } = {}) {
  const motifLookup = typeof getMotif === 'function' ? getMotif : getLibraryMotif;
  const assetLookup = typeof getAsset === 'function' ? getAsset : null;
  return {
    getMotif: (id) => (typeof id === 'string' ? (motifLookup(id) ?? null) : null),
    getAsset: (id) => (assetLookup && typeof id === 'string' ? (assetLookup(id) ?? null) : null),
  };
}

/**
 * @param {{ kind: string, motifId?: string, assetId?: string } | null | undefined} source
 * @param {Resolvers} resolvers
 * @returns {ResolvedSource | null} null when the source is unknown, missing or unsafe
 */
export function resolveSource(source, resolvers) {
  if (!source || typeof source !== 'object' || !resolvers) return null;
  if (source.kind === 'motif') {
    const motif = resolvers.getMotif?.(source.motifId);
    return isMotifDef(motif) ? { kind: 'motif', motif } : null;
  }
  if (source.kind === 'asset') {
    const asset = resolvers.getAsset?.(source.assetId);
    if (!asset || typeof asset !== 'object') return null;
    if (asset.kind === 'raster') return isSafeImageDataUrl(asset.dataUrl) ? { kind: 'raster', asset } : null;
    if (asset.kind === 'vector' && typeof asset.svg === 'string' && asset.svg.includes('<svg')) {
      return { kind: 'vector', asset };
    }
  }
  return null;
}

/** Width / height of a resolved source; 1 when unknown. */
export function aspectOfResolved(resolved) {
  if (!resolved) return 1;
  const [w, h] =
    resolved.kind === 'motif' ? resolved.motif.size : [Number(resolved.asset.width), Number(resolved.asset.height)];
  return Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0 ? w / h : 1;
}

/**
 * Intrinsic aspect ratio (width / height) of a source.
 * @param {object} source
 * @param {Resolvers} resolvers
 */
export function getSourceAspect(source, resolvers) {
  return aspectOfResolved(resolveSource(source, resolvers));
}

/**
 * Stable cache key for a source and its recolour: 'm:<motifId>|p<hex>,s<hex>…'.
 * Invalid colours are ignored, so they cannot fragment the cache.
 * @param {object} source
 * @param {Partial<Record<string, string>>} [colors]
 */
export function sourceKey(source, colors) {
  let id = 'none';
  if (source?.kind === 'motif') id = `m:${String(source.motifId)}`;
  else if (source?.kind === 'asset') id = `a:${String(source.assetId)}`;
  const parts = [];
  if (colors && typeof colors === 'object') {
    for (const slot of COLOR_SLOTS) {
      const hex = toHex(colors[slot]);
      if (hex) parts.push(`${slot[0]}${hex.slice(1)}`);
    }
    const extra = Object.keys(colors)
      .filter((k) => k.startsWith('#') && toHex(k) && toHex(colors[k]))
      .map((k) => `${toHex(k).slice(1)}>${toHex(colors[k]).slice(1)}`)
      .sort();
    parts.push(...extra);
  }
  return `${id}|${parts.join(',')}`;
}
