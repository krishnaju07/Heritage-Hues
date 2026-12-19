import { slugify } from '@/utils';

/** Extensions the Export Studio can produce. */
export const FILE_EXTENSIONS = Object.freeze(['png', 'pdf', 'zip']);

const KNOWN_EXTENSION = /\.(png|pdf|zip|jpe?g|webp|svg)$/i;

/**
 * Sanitise a file name someone typed (or a generated one) into a safe, portable base name:
 * no extension, no path characters, lowercase kebab-case, at most 60 characters.
 * @param {unknown} input
 * @param {string} [fallback]
 * @returns {string}
 */
export function sanitizeFileBase(input, fallback = 'design') {
  const raw = String(input ?? '')
    .trim()
    .replace(KNOWN_EXTENSION, '');
  return slugify(raw, slugify(fallback, 'design'));
}

/**
 * Join a base name and an extension, sanitising the base.
 * @param {string} base
 * @param {'png'|'pdf'|'zip'} extension
 * @param {string} [fallback]
 */
export function toFileName(base, extension, fallback) {
  if (!FILE_EXTENSIONS.includes(extension)) throw new TypeError(`Unsupported extension: ${extension}`);
  return `${sanitizeFileBase(base, fallback)}.${extension}`;
}

/** Join name parts into one slug, skipping empty parts. */
function joinParts(...parts) {
  return parts
    .filter((part) => part !== null && part !== undefined && part !== '')
    .map((part) => slugify(String(part), ''))
    .filter(Boolean)
    .join('-');
}

const VIEW_SUFFIX = { front: 'front', back: 'back', both: 'front-back' };

/**
 * Default base name for a design-file export, so downloads sort and read well:
 * "indigo-kurta-front-2x", "indigo-kurta-pallu-tile-1024px", "where-ajrakh-meets-kalamkari-presentation".
 * @param {object} input
 * @param {string} input.projectName
 * @param {string} input.target            EXPORT_TARGETS id
 * @param {'front'|'back'|'both'} [input.viewId]
 * @param {number} [input.scale]
 * @param {string} [input.regionLabel]
 * @param {string} [input.slotLabel]
 * @param {string} [input.motifName]
 * @param {number} [input.pixels]
 * @param {string} [input.collectionName]
 * @returns {string}
 */
export function defaultDesignFileBase(input) {
  const { projectName, target, viewId = 'front', scale = 1, regionLabel, slotLabel } = input;
  const name = slugify(projectName, 'design');
  const view = VIEW_SUFFIX[viewId] ?? 'front';
  switch (target) {
    case 'canvas':
      return joinParts(name, view, `${scale}x`);
    case 'garment':
      return joinParts(name, 'garment', view, `${scale}x`);
    case 'pattern-tile':
      return joinParts(name, regionLabel, 'tile', input.pixels ? `${input.pixels}px` : '');
    case 'border':
      // Slot labels usually end in "border" already ("Bottom border"); do not say it twice.
      return joinParts(name, /border$/i.test(slotLabel ?? '') ? slotLabel : joinParts(slotLabel, 'border'), `${scale}x`);
    case 'motif':
      return joinParts(input.motifName || name, 'motif', input.pixels ? `${input.pixels}px` : `${scale}x`);
    case 'presentation':
      return joinParts(input.collectionName || name, 'presentation');
    default:
      return name;
  }
}

/**
 * Default base name for a keepsake: "indigo-kurta-bookmark", print tier "indigo-kurta-bookmark-print".
 * @param {{ projectName: string, formatId: string, tier?: 'digital'|'print' }} input
 */
export function defaultKeepsakeFileBase({ projectName, formatId, tier = 'digital' }) {
  return joinParts(slugify(projectName, 'design'), formatId, tier === 'print' ? 'print' : '');
}

/** Base name for the "all formats" keepsake pack. */
export function keepsakePackFileBase(projectName) {
  return joinParts(slugify(projectName, 'design'), 'keepsakes');
}
