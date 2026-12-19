import { customAlphabet } from 'nanoid';

const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz';
const nano = customAlphabet(alphabet, 12);

/**
 * Prefixed, URL-safe id, e.g. createId('prj') → "prj_k3f9x0a1b2c3".
 * @param {string} prefix
 */
export function createId(prefix) {
  return `${prefix}_${nano()}`;
}

/** Ids accepted from URLs and storage: prefix_ + 6..40 safe chars. */
export const ID_PATTERN = /^[a-z]{2,8}_[a-z0-9-]{6,40}$/;

export function isValidId(value) {
  return typeof value === 'string' && ID_PATTERN.test(value);
}

/** "Kalamkari Lotus Vine" → "kalamkari-lotus-vine" (file names, slugs). */
export function slugify(text, fallback = 'design') {
  const slug = String(text ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || fallback;
}
