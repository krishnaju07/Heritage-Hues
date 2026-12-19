/*
 * Canvas text only uses a web font once it has loaded; drawing earlier would
 * silently fall back to Georgia / system-ui. Keepsakes wait for both families.
 */
import { reportError } from '@/utils';

/** The faces keepsake templates draw with (family names match src/styles/index.css). */
export const KEEPSAKE_FONT_FACES = Object.freeze([
  '500 48px "Playfair Display Variable"',
  '600 48px "Playfair Display Variable"',
  'italic 400 48px "Playfair Display Variable"',
  '400 24px "Inter Variable"',
  '600 24px "Inter Variable"',
]);

let pending = null;

/**
 * Resolve once every keepsake face is loaded. Resolves false (and logs) when the
 * font API is missing or a face fails, so a keepsake still renders with the
 * fallback stack instead of failing the export.
 * @returns {Promise<boolean>}
 */
export function ensureKeepsakeFonts() {
  if (typeof document === 'undefined' || typeof document.fonts?.load !== 'function') return Promise.resolve(false);
  pending ??= Promise.all(KEEPSAKE_FONT_FACES.map((face) => document.fonts.load(face)))
    .then((results) => results.every((faces) => faces.length > 0))
    .catch((error) => {
      reportError(error, 'keepsake fonts');
      pending = null;
      return false;
    });
  return pending;
}
