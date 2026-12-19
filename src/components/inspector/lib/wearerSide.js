/*
 * Garment definitions name sides the way a tech pack does: from the wearer's
 * point of view. In the front view the wearer's left sleeve is drawn on the
 * right of the screen, which surprises people who are not designers, so the
 * inspector adds a short hint next to those labels. In the back view the
 * wearer's left is on the screen's left and the label speaks for itself.
 */

const HINTS = Object.freeze({
  left: 'wearer’s left',
  right: 'wearer’s right',
});

/**
 * Which side of the wearer a region or border id names ('left-sleeve',
 * 'front-right' …), or null when it names none or both.
 * @param {string} id
 * @returns {'left'|'right'|null}
 */
export function wearerSideOf(id) {
  if (typeof id !== 'string') return null;
  const sides = id.split('-').filter((part) => part === 'left' || part === 'right');
  return sides.length === 1 ? sides[0] : null;
}

/**
 * Hint to show beside a piece label, e.g. "wearer’s left", or null.
 * @param {string} id      region or border slot id
 * @param {string} view    'front' | 'back'
 * @returns {string|null}
 */
export function wearerSideHint(id, view) {
  if (view !== 'front') return null;
  const side = wearerSideOf(id);
  return side ? HINTS[side] : null;
}
