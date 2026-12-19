import { createId } from '@/utils';
import { isIdWithPrefix } from './fields.js';

const MAX_ISSUES = 100;

/**
 * Normalisation context shared by every normaliser in one pass.
 *
 * - `garment`  GarmentDef the document belongs to (region / slot / clip checks).
 * - `strict`   validation mode: items whose source is unknown are dropped instead
 *              of falling back to a default source.
 * - `hasAsset` optional `(assetId) => boolean`; when given, asset sources that
 *              point at unknown uploads are treated as invalid.
 * - `issues`   optional array that collects human-readable repair notes.
 *
 * @param {{ garment?: object|null, strict?: boolean, hasAsset?: ((id: string) => boolean)|null, issues?: string[]|null }} [options]
 */
export function createContext({
  garment = null,
  strict = false,
  hasAsset = null,
  issues = null,
} = {}) {
  const usedIds = new Set();
  return {
    garment,
    strict,
    hasAsset: typeof hasAsset === 'function' ? hasAsset : null,
    /** Record a repair. Capped so hostile input cannot grow the list without bound. */
    report(path, message) {
      if (issues && issues.length < MAX_ISSUES) issues.push(`${path}: ${message}`);
    },
    /**
     * Keep `candidate` when it is a well-formed, unused id with the prefix;
     * otherwise mint a new one. Ids are unique across one document.
     */
    claimId(candidate, prefix, path) {
      if (isIdWithPrefix(candidate, prefix) && !usedIds.has(candidate)) {
        usedIds.add(candidate);
        return candidate;
      }
      if (candidate !== undefined && strict)
        this.report(path, 'invalid or duplicate id regenerated');
      else if (candidate === undefined && strict) this.report(path, 'missing id generated');
      let id = createId(prefix);
      while (usedIds.has(id)) id = createId(prefix);
      usedIds.add(id);
      return id;
    },
  };
}
