import { getKeepsakeFormat } from '../formats.js';
import { ARCHIVE } from './archive.js';
import { HEIRLOOM } from './heirloom.js';
import { PAIR } from './pair.js';
import { PLATE } from './plate.js';

/**
 * @typedef {object} KeepsakeTemplate
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {readonly string[]} grounds   ground choices; the first is the default
 * @property {Readonly<Record<'strip'|'tall'|'portrait'|'square'|'landscape', readonly import('./_build/slots.js').TemplateSlot[]>>} layouts
 */

/** Every template has a layout for every format shape, so every format offers all four. */
export const KEEPSAKE_TEMPLATES = Object.freeze([HEIRLOOM, PLATE, ARCHIVE, PAIR]);

export const KEEPSAKE_TEMPLATE_IDS = Object.freeze(KEEPSAKE_TEMPLATES.map((t) => t.id));

const byId = new Map(KEEPSAKE_TEMPLATES.map((t) => [t.id, t]));

/** @param {string} id @returns {KeepsakeTemplate | null} */
export function getKeepsakeTemplate(id) {
  return byId.get(id) ?? null;
}

/**
 * Templates that have a layout for a format, in display order.
 * @param {string} formatId
 * @returns {KeepsakeTemplate[]}
 */
export function getKeepsakeTemplates(formatId) {
  const format = getKeepsakeFormat(formatId);
  if (!format) return [];
  return KEEPSAKE_TEMPLATES.filter((t) => Array.isArray(t.layouts[format.shape]));
}

/**
 * The layout a template uses for a format, or null when it has none.
 * @param {KeepsakeTemplate} template
 * @param {{ shape: string }} format
 */
export function getTemplateLayout(template, format) {
  return template?.layouts?.[format?.shape] ?? null;
}

/**
 * Ground choices worth offering for a template on a format: only when the
 * layout has a slot that follows the choice (otherwise a picker would do nothing).
 * @param {KeepsakeTemplate} template
 * @param {{ shape: string }} format
 * @returns {string[]}
 */
export function getKeepsakeGroundChoices(template, format) {
  const layout = getTemplateLayout(template, format);
  if (!layout) return [];
  const follows = layout.some((slot) => slot.ground === 'choice');
  return follows ? [...template.grounds] : [];
}

/**
 * Which choices change this template on this format, so a picker only shows
 * controls that do something.
 * @param {KeepsakeTemplate} template
 * @param {{ shape: string, features?: { tasselHole?: boolean } }} format
 * @returns {{ region: boolean, border: boolean, view: boolean, ground: boolean, tasselHole: boolean }}
 */
export function getTemplateNeeds(template, format) {
  const layout = getTemplateLayout(template, format) ?? [];
  const has = (predicate) => layout.some(predicate);
  return {
    region: has((s) => s.type === 'printField' || s.type === 'motifAccent'),
    border: has((s) => s.type === 'borderBand' || s.type === 'frame'),
    view: has((s) => s.type === 'garmentPlate' && s.view === 'option'),
    ground: getKeepsakeGroundChoices(template, format).length > 1,
    tasselHole: Boolean(format?.features?.tasselHole) && has((s) => s.type === 'tasselHole'),
  };
}
