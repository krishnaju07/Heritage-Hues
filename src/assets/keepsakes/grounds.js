/*
 * Keepsake grounds: the paper, concrete and charcoal surfaces a keepsake is
 * printed on, with the ink colours that read on each. These are artwork
 * colours for printed objects, so they stay the same in the app's dark theme.
 * Small text uses `goldText` (>= 4.5:1 on its ground); `gold` is for display
 * type and ornaments only.
 */

/**
 * @typedef {object} KeepsakeGround
 * @property {string} id
 * @property {string} name
 * @property {string} base       fill colour
 * @property {string} ink        main text
 * @property {string} muted      secondary text
 * @property {string} gold       display gold (large type, rules, ornaments)
 * @property {string} goldText   gold for small text
 * @property {string} accent     burgundy accent
 * @property {string} rule       hairlines
 * @property {string} chipEdge   outline drawn around colour chips
 */

/** @type {Readonly<Record<'paper'|'stone'|'charcoal', KeepsakeGround>>} */
export const KEEPSAKE_GROUNDS = Object.freeze({
  paper: Object.freeze({
    id: 'paper',
    name: 'Ivory paper',
    base: '#f4efe6',
    ink: '#211c1a',
    muted: '#5b524b',
    gold: '#b08d4a',
    goldText: '#7a5c26',
    accent: '#6b1e2e',
    rule: '#c2a46a',
    chipEdge: 'rgba(33, 28, 26, 0.16)',
  }),
  stone: Object.freeze({
    id: 'stone',
    name: 'Concrete',
    base: '#cdbfab',
    ink: '#1d1916',
    muted: '#3b342e',
    gold: '#6f5422',
    goldText: '#56401a',
    accent: '#5a1726',
    rule: '#7d6a50',
    chipEdge: 'rgba(29, 25, 22, 0.22)',
  }),
  charcoal: Object.freeze({
    id: 'charcoal',
    name: 'Charcoal',
    base: '#1f1b18',
    ink: '#f2ebe0',
    muted: '#c2b6a8',
    gold: '#c9a15a',
    goldText: '#d6b06a',
    accent: '#d88b99',
    rule: '#8f7748',
    chipEdge: 'rgba(242, 235, 224, 0.22)',
  }),
});

export const KEEPSAKE_GROUND_IDS = Object.freeze(Object.keys(KEEPSAKE_GROUNDS));

/** @param {string} id */
export function getKeepsakeGround(id) {
  return KEEPSAKE_GROUNDS[id] ?? null;
}
