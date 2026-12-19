/**
 * @typedef {object} SelectOption
 * @property {string | number} value
 * @property {string} label
 * @property {string} [description]
 * @property {import('react').ElementType | import('react').ReactElement} [icon]
 * @property {boolean} [disabled]
 *
 * @typedef {{ label: string, options: SelectOption[] }} SelectGroup
 */

/**
 * Split a mixed list of options and groups into render groups plus a flat
 * list used for keyboard navigation and typeahead.
 * @param {Array<SelectOption | SelectGroup>} items
 * @returns {{ groups: Array<{ key: string, label: string | null, options: SelectOption[] }>, flat: SelectOption[] }}
 */
export function normalizeOptions(items) {
  const groups = [];
  const flat = [];
  let loose = null;
  (Array.isArray(items) ? items : []).forEach((item, index) => {
    if (item && Array.isArray(item.options)) {
      loose = null;
      const options = item.options.filter(isOption);
      groups.push({ key: `group-${index}`, label: String(item.label ?? ''), options });
      flat.push(...options);
      return;
    }
    if (!isOption(item)) return;
    if (!loose) {
      loose = { key: `loose-${index}`, label: null, options: [] };
      groups.push(loose);
    }
    loose.options.push(item);
    flat.push(item);
  });
  return { groups, flat };
}

function isOption(item) {
  return Boolean(item) && (typeof item.value === 'string' || typeof item.value === 'number') && typeof item.label === 'string';
}

/** Does an option match a search query (label or description, case-insensitive)? */
export function optionMatches(option, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return option.label.toLowerCase().includes(needle) || Boolean(option.description?.toLowerCase().includes(needle));
}

/**
 * Next active index while navigating.
 * @param {number[]} navigable  flat indices that are visible and enabled, in order
 * @param {number} active       current flat index (-1 for none)
 * @param {'next' | 'previous' | 'first' | 'last' | 'pageDown' | 'pageUp'} move
 * @param {number} [page=8]
 * @returns {number} flat index, or -1 when nothing is navigable
 */
export function moveActive(navigable, active, move, page = 8) {
  if (navigable.length === 0) return -1;
  const last = navigable.length - 1;
  const position = navigable.indexOf(active);
  switch (move) {
    case 'first':
      return navigable[0];
    case 'last':
      return navigable[last];
    case 'next':
      return navigable[position < 0 ? 0 : Math.min(last, position + 1)];
    case 'previous':
      return navigable[position < 0 ? last : Math.max(0, position - 1)];
    case 'pageDown':
      return navigable[Math.min(last, Math.max(position, 0) + page)];
    case 'pageUp':
      return navigable[Math.max(0, (position < 0 ? last : position) - page)];
    default:
      return active;
  }
}
