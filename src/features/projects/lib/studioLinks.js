import { getStudioExtra, normalizeLookNumber } from '@/assets/lookbook';
import { getPrintPreset } from '@/assets/prints';
import { CAPS } from '@/constants';
import { isValidId, sanitizeText } from '@/utils';

const GARMENT_ID = /^[a-z][a-z0-9-]{1,30}$/;

/** `?…` suffix for /studio/new, or '' when there is nothing valid to pass. */
function studioNewUrl(params) {
  const query = params.toString();
  return query ? `/studio/new?${query}` : '/studio/new';
}

/** Adds `collection=<id>` when the id is well formed; anything else is dropped. */
function withCollection(params, collectionId) {
  if (isValidId(collectionId)) params.set('collection', collectionId);
  return params;
}

/**
 * URL that opens the Atelier on a new design (docs/ARCHITECTURE.md §13).
 * Invalid parts are dropped rather than passed on, so the route never sees junk.
 *
 * @param {{ garmentId?: string, name?: string, collectionId?: string|null }} options
 * @returns {string} e.g. "/studio/new?garment=kurta&name=Indigo+kurta"
 */
export function buildNewDesignUrl({ garmentId, name, collectionId } = {}) {
  const params = new URLSearchParams();
  if (typeof garmentId === 'string' && GARMENT_ID.test(garmentId)) params.set('garment', garmentId);
  const cleanName = sanitizeText(name, CAPS.projectNameLength);
  if (cleanName) params.set('name', cleanName);
  return studioNewUrl(withCollection(params, collectionId));
}

/**
 * URL that opens a sample look from the lookbook as a new, editable design: `?remix=01` … `10`,
 * plus `&collection=<id>` when the remix should land in one of the visitor's collections.
 * A number with no look in the lookbook gives the plain new-design URL.
 *
 * @param {string|number} lookNumber   '01' … '10' (1 … 10 is normalised)
 * @param {{ collectionId?: string|null }} [options]
 */
export function buildRemixUrl(lookNumber, { collectionId } = {}) {
  const number = normalizeLookNumber(lookNumber);
  if (!number) return '/studio/new';
  return studioNewUrl(withCollection(new URLSearchParams({ remix: number }), collectionId));
}

/**
 * URL that opens a studio extra (a lookbook design beyond the ten looks) as a new design:
 * `?extra=<id>`, plus `&collection=<id>` when it should land in a collection.
 *
 * @param {string} extraId   e.g. 'archive-09-saree'
 * @param {{ collectionId?: string|null }} [options]
 */
export function buildExtraUrl(extraId, { collectionId } = {}) {
  const extra = typeof extraId === 'string' ? getStudioExtra(extraId) : null;
  if (!extra) return '/studio/new';
  return studioNewUrl(withCollection(new URLSearchParams({ extra: extra.id }), collectionId));
}

/** URL of a saved design in the Atelier. */
export function buildProjectUrl(projectId) {
  return isValidId(projectId) ? `/studio/${projectId}` : '/projects';
}

/**
 * URL of the visitor flow's question and frame chooser (docs/EXPERIENCE.md §0): `/create`,
 * `/create?look=03` to preselect a look's print and colour story, or `?print=<id>` for one print.
 * Anything that is not a known look or print is dropped.
 *
 * @param {{ lookNumber?: string|number|null, printId?: string|null }} [options]
 * @returns {string}
 */
export function buildCreateUrl({ lookNumber, printId } = {}) {
  const params = new URLSearchParams();
  const number = lookNumber == null ? null : normalizeLookNumber(lookNumber);
  if (number) params.set('look', number);
  else if (typeof printId === 'string' && getPrintPreset(printId)) params.set('print', printId);
  const query = params.toString();
  return query ? `/create?${query}` : '/create';
}
