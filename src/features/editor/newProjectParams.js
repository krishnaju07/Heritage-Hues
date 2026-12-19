import { normalizeLookNumber } from '@/assets/lookbook';
import { CAPS } from '@/constants';
import { isValidId, sanitizeText } from '@/utils';

/*
 * /studio/new?garment=&collection=&name=&remix=<look number>&extra=<id>
 * Everything in the query string is untrusted: it arrives from links people
 * share. This parser turns it into one validated intent (or a friendly error)
 * before anything touches the stores.
 */

const MAX_ECHO_LENGTH = 40;
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;

/**
 * @typedef {object} NewProjectIntentGarment
 * @property {'garment'} kind
 * @property {string} garmentId
 * @property {string|null} collectionId
 * @property {string} name   sanitised; '' means "use the garment's name"
 */
/**
 * @typedef {object} NewProjectIntentRemix
 * @property {'remix'} kind
 * @property {string} lookNumber   two digits, e.g. '01'
 * @property {string|null} collectionId
 * @property {string} name   sanitised; '' means "use the look's remix name"
 */
/**
 * @typedef {object} NewProjectIntentExtra
 * @property {'extra'} kind
 * @property {string} extraId
 * @property {string|null} collectionId
 * @property {string} name   sanitised; '' means "use the extra's name"
 */
/** @typedef {NewProjectIntentGarment | NewProjectIntentRemix | NewProjectIntentExtra} NewProjectIntent */
/** @typedef {{ code: string, title: string, message: string }} NewProjectError */

/** Short, display-safe echo of a rejected value for the error message. */
function echo(raw) {
  const clean = sanitizeText(String(raw ?? ''), MAX_ECHO_LENGTH);
  return clean || 'that value';
}

function fail(code, title, message) {
  return { ok: false, error: { code, title, message } };
}

/**
 * Parse and validate the query string of /studio/new.
 * Precedence: remix → extra → garment. Missing garment falls back to `fallbackGarmentId`.
 *
 * @param {URLSearchParams} params
 * @param {object} context
 * @param {readonly string[]} context.garmentIds    ids of the garments that exist
 * @param {readonly string[]} [context.lookNumbers] sample look numbers that can be remixed ('01'…)
 * @param {readonly string[]} [context.extraIds]    studio extras that can be opened
 * @param {string} [context.fallbackGarmentId]      used when ?garment is absent
 * @returns {{ ok: true, intent: NewProjectIntent } | { ok: false, error: NewProjectError }}
 */
export function parseNewProjectParams(params, context) {
  const { garmentIds = [], lookNumbers = [], extraIds = [], fallbackGarmentId } = context ?? {};
  const get = (key) => {
    const value = params?.get?.(key);
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
  };

  const rawCollection = get('collection');
  if (rawCollection && !isValidId(rawCollection)) {
    return fail(
      'new/bad-collection',
      'That collection link looks broken',
      'The link points to a collection we could not recognise. You can start a new design from the home page.',
    );
  }
  const collectionId = rawCollection ?? null;
  const name = sanitizeText(get('name') ?? '', CAPS.projectNameLength);

  const rawRemix = get('remix');
  if (rawRemix) {
    const lookNumber = normalizeLookNumber(rawRemix);
    if (!lookNumber || !lookNumbers.includes(lookNumber)) {
      return fail(
        'new/unknown-look',
        'We could not find that look',
        `There is no look “${echo(rawRemix)}” in the sample collection to remix. Pick one from the collection instead.`,
      );
    }
    return { ok: true, intent: { kind: 'remix', lookNumber, collectionId, name } };
  }

  const rawExtra = get('extra');
  if (rawExtra) {
    const extraId = rawExtra.toLowerCase();
    if (!SLUG_PATTERN.test(extraId) || !extraIds.includes(extraId)) {
      return fail(
        'new/unknown-extra',
        'We could not find that design',
        `“${echo(rawExtra)}” is not one of the studio's starting designs. Start from a garment instead.`,
      );
    }
    return { ok: true, intent: { kind: 'extra', extraId, collectionId, name } };
  }

  const rawGarment = get('garment');
  const garmentId = rawGarment ? rawGarment.toLowerCase() : fallbackGarmentId;
  if (!garmentId || !garmentIds.includes(garmentId)) {
    return fail(
      'new/unknown-garment',
      'That garment is not in the Atelier yet',
      `We do not have a garment called “${echo(rawGarment ?? garmentId)}”. Choose one of the garments on the home page.`,
    );
  }

  return { ok: true, intent: { kind: 'garment', garmentId, collectionId, name } };
}
