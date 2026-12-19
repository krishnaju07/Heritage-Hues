import { CAPS } from '@/constants';
import { isValidId, sanitizeText } from '@/utils';

const GARMENT_ID = /^[a-z][a-z0-9-]{1,30}$/;
const LOOK_NUMBER = /^\d{2}$/;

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
  if (isValidId(collectionId)) params.set('collection', collectionId);
  const query = params.toString();
  return query ? `/studio/new?${query}` : '/studio/new';
}

/**
 * URL that opens a sample look from the lookbook as a new, editable design.
 * @param {string} lookNumber two digits, '01' … '10'
 */
export function buildRemixUrl(lookNumber) {
  return LOOK_NUMBER.test(String(lookNumber)) ? `/studio/new?remix=${lookNumber}` : '/studio/new';
}

/** URL of a saved design in the Atelier. */
export function buildProjectUrl(projectId) {
  return isValidId(projectId) ? `/studio/${projectId}` : '/projects';
}
