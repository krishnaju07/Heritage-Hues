/*
 * Motif library (docs/ARCHITECTURE.md §6): original vector artwork in five craft families,
 * recolourable through four slots. Pure data, built once at module load by assets/motifs/_build.
 */
import { MOTIF_CATEGORIES } from '@/constants';
import { AJRAKH_MOTIFS } from './ajrakh/index.js';
import { FLORAL_MOTIFS } from './floral/index.js';
import { GEOMETRIC_MOTIFS } from './geometric/index.js';
import { KALAMKARI_MOTIFS } from './kalamkari/index.js';
import { PAISLEY_MOTIFS } from './paisley/index.js';

/**
 * @typedef {object} MotifShape
 * @property {string} d                path data in viewBox units (M, L, C, Z)
 * @property {'primary'|'secondary'|'accent'|'ink'|'none'} fill
 * @property {'primary'|'secondary'|'accent'|'ink'|'none'} [stroke]
 * @property {number} [strokeWidth]    viewBox units
 * @property {number} [opacity]
 * @property {'nonzero'|'evenodd'} [fillRule]
 */
/**
 * @typedef {object} MotifDef
 * @property {string} id
 * @property {string} name
 * @property {'ajrakh'|'kalamkari'|'floral'|'paisley'|'geometric'} category
 * @property {string[]} tags
 * @property {[number, number]} size   viewBox width/height
 * @property {MotifShape[]} shapes     drawn in order
 * @property {Record<'primary'|'secondary'|'accent'|'ink', string>} defaultColors
 * @property {boolean} tileable        true if designed to butt seamlessly at spacing 0 (square tiles)
 * @property {boolean} continuous      true if it butts seamlessly along x at spacing 0 (running
 *                                     borders); always true for tileable motifs. Addition to §6.
 * @property {string} origin           one line of craft context
 */

/** Every library motif, grouped by category in display order. @type {ReadonlyArray<MotifDef>} */
export const MOTIFS = Object.freeze([
  ...AJRAKH_MOTIFS,
  ...KALAMKARI_MOTIFS,
  ...FLORAL_MOTIFS,
  ...PAISLEY_MOTIFS,
  ...GEOMETRIC_MOTIFS,
]);

export const MOTIF_IDS = Object.freeze(MOTIFS.map((m) => m.id));

const BY_ID = new Map(MOTIFS.map((m) => [m.id, m]));
const CATEGORY_IDS = new Set(MOTIF_CATEGORIES.map((c) => c.id));

/** @param {string} id  @returns {MotifDef | null} */
export function getMotif(id) {
  return (typeof id === 'string' && BY_ID.get(id)) || null;
}

/** Motifs of one category in display order (empty for an unknown category). */
export function motifsByCategory(categoryId) {
  if (!CATEGORY_IDS.has(categoryId)) return [];
  return MOTIFS.filter((m) => m.category === categoryId);
}

const normalise = (text) =>
  String(text ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim();

const SEARCH_INDEX = MOTIFS.map((m) => ({
  motif: m,
  name: normalise(m.name),
  words: new Set([...normalise(m.name).split(/[\s-]+/), ...m.tags.flatMap((t) => normalise(t).split(/[\s-]+/)), m.category]),
  text: normalise(`${m.name} ${m.tags.join(' ')} ${m.category} ${m.origin}`),
}));

/**
 * Search names, tags, category and origin. Every word of the query must match (prefix match on
 * words, substring on the full text); results are ranked name hits first. Empty query → all motifs.
 * @param {string} query
 * @returns {MotifDef[]}
 */
export function searchMotifs(query) {
  const terms = normalise(query).split(/\s+/).filter(Boolean).slice(0, 8);
  if (terms.length === 0) return [...MOTIFS];
  const scored = [];
  for (const entry of SEARCH_INDEX) {
    let score = 0;
    let matchedAll = true;
    for (const term of terms) {
      const wordHit = [...entry.words].some((w) => w.startsWith(term));
      if (entry.name.includes(term)) score += 3;
      else if (wordHit) score += 2;
      else if (entry.text.includes(term)) score += 1;
      else {
        matchedAll = false;
        break;
      }
    }
    if (matchedAll) scored.push({ motif: entry.motif, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.motif);
}
