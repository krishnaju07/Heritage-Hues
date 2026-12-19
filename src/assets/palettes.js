/*
 * Colour stories (docs/ARCHITECTURE.md §7.4). The two Nilaya stories reproduce the Nilaya Creative
 * client palette exactly (docs/DESIGN_SYSTEM.md, DECISIONS 17), so they keep the client's own count:
 * nine earth tones and the five Midnight line neutrals. Look palettes were sampled from the lookbook
 * pages of "Hues Collection 1 — Where Ajrakh Meets Kalamkari" (Rupa V) and tuned by eye; dye
 * palettes follow the natural dyes of each craft. Pure data.
 */

/** @typedef {{ id: string, name: string, colors: string[], source?: string, description: string }} Palette */

/** The Nilaya Creative earth palette, light to dark, as the client named it: [swatch id, name, hex]. */
const NILAYA_EARTH = Object.freeze([
  ['warm-beige', 'Warm beige', '#f2d2b6'],
  ['clay', 'Clay', '#e8c1a0'],
  ['sandstone', 'Sandstone', '#d9a679'],
  ['nilaya-terracotta', 'Nilaya terracotta', '#c96a4a'],
  ['burnt-clay', 'Burnt clay', '#a6543a'],
  ['cinnamon', 'Cinnamon', '#8c4a2f'],
  ['rust', 'Rust', '#b7412e'],
  ['umber', 'Umber', '#6e3b2c'],
  ['deep-earth', 'Deep earth', '#4a2c24'],
]);

/** The Nilaya Creative Midnight line neutrals, darkest first. */
const MIDNIGHT_LINE = ['#0a0a0a', '#1c1c1e', '#3a3a3c', '#b0b0b0', '#edeae3'];

/** @type {ReadonlyArray<Palette>} */
export const PALETTES = Object.freeze(
  [
    {
      id: 'nilaya-earth',
      name: 'Nilaya earth',
      description: 'The Nilaya Creative earth palette: warm beige and clay through terracotta, rust and cinnamon to umber and deep earth.',
      colors: NILAYA_EARTH.map(([, , color]) => color),
    },
    {
      id: 'midnight-line',
      name: 'Midnight line',
      description: 'The Nilaya Creative neutrals: midnight black, charcoal and stone grey with silver and a warm ivory.',
      colors: MIDNIGHT_LINE,
    },
    {
      id: 'look-01-pink-cape',
      name: 'The Pink Cape',
      source: 'look-01',
      description: 'Rani pink Ajrakh silk with marigold, indigo and leaf green, worn over ivory.',
      colors: ['#c8234a', '#e2557a', '#7a1630', '#ea8a3a', '#e9b84f', '#3d5c9e', '#3f8a6c', '#f1ece3'],
    },
    {
      id: 'look-02-gilded-tailoring',
      name: 'Gilded Tailoring',
      source: 'look-02',
      description: 'Sand-ground geometric silk in orange, cobalt and violet, sharpened with black and gold.',
      colors: ['#d9b688', '#1a1716', '#c9a24a', '#e0662e', '#3d5f9a', '#2f7f78', '#b8325a', '#6b3d86'],
    },
    {
      id: 'look-03-botanical-suiting',
      name: 'Botanical Suiting',
      source: 'look-03',
      description: 'Chartreuse wool with black Kalamkari cartouches of birds in yellow, red, grey-blue and pink.',
      colors: ['#c4b12a', '#dccb55', '#212121', '#e8b93a', '#c8374a', '#7d8fb0', '#e58aa8', '#3c7d5a'],
    },
    {
      id: 'look-04-crimson-lattice',
      name: 'Crimson Lattice Maxi',
      source: 'look-04',
      description: 'Cream cotton-silk printed with ambi buta in orange and teal under a crimson lattice yoke.',
      colors: ['#f0cfa3', '#e0045a', '#a8002b', '#ef7d22', '#f2c02e', '#3f9a7a', '#2c63a6', '#8a8a2a'],
    },
    {
      id: 'look-05-plum-monochrome',
      name: 'Plum Monochrome',
      source: 'look-05',
      description: 'Plum Ajrakh diamonds in madder red, coral and lilac with aubergine tailoring.',
      colors: ['#64346a', '#4a243b', '#d0253f', '#e45a6c', '#9a6fc0', '#f2cdb8', '#e7b33a', '#2a1220'],
    },
    {
      id: 'look-06-sovereign-paisley',
      name: 'Sovereign Paisley',
      source: 'look-06',
      description: 'Golden brocade with crimson paisley borders, rose buds and leaf-green vines, over black.',
      colors: ['#f2c457', '#e1a628', '#f6e2a8', '#c8203f', '#e85d86', '#4f8a3a', '#e98a2b', '#1a1818'],
    },
    {
      id: 'look-07-terracotta-bloom',
      name: 'Terracotta Bloom',
      source: 'look-07',
      description: 'Warm terracotta geometry on a soft sand base with a sheer blush yoke.',
      colors: ['#e8c19f', '#d39b74', '#b4603f', '#8c3f26', '#f3dccb', '#5a2a1a'],
    },
    {
      id: 'look-08-nocturne-drape',
      name: 'Nocturne Drape',
      source: 'look-08',
      description: 'Deep plum wool and black leather around a damask of magenta, teal and cobalt.',
      colors: ['#2e1838', '#4a2a5c', '#e8327a', '#2fb5a8', '#2b5fd0', '#b45a3a', '#f0a0c4', '#151313'],
    },
    {
      id: 'look-09-ochre-reverie',
      name: 'Ochre Reverie',
      source: 'look-09',
      description: 'Natural ochre and madder: ochre leaf motifs on maroon with a mustard wool coat.',
      colors: ['#6c1c1b', '#8a2a22', '#f2a533', '#e09a2a', '#c46b04', '#f2e4c8', '#2f6b4a'],
    },
    {
      id: 'look-10-mehfil-bloom',
      name: 'Mehfil Bloom',
      source: 'look-10',
      description: 'Black cotton embroidered in vermilion, sunflower yellow, cobalt and sky blue.',
      colors: ['#141214', '#e8231f', '#f5b314', '#2268c8', '#47a8e0', '#f2f2ee', '#3f8a3a'],
    },
    {
      id: 'indigo-madder-ajrakh',
      name: 'Indigo & madder Ajrakh',
      description: 'The classic Ajrakh triad: indigo vat, madder (alizarin on alum) and iron black on ivory.',
      colors: ['#1f2c55', '#2e4a86', '#a3262a', '#6e1a1f', '#1a1512', '#f3ead8', '#c98d3a'],
    },
    {
      id: 'alizarin-black-kalamkari',
      name: 'Alizarin & black Kalamkari',
      description: 'Srikalahasti pen work: iron-black kalam lines, alizarin red, myrobalan yellow and indigo.',
      colors: ['#b23a2e', '#1d1714', '#f2e6cc', '#d9a13b', '#2c4d7e', '#5b7a3a', '#8a2a24'],
    },
    {
      id: 'natural-ochre',
      name: 'Natural ochre',
      description: 'Earth pigments and pomegranate rind: ochre, umber, rust and unbleached cotton.',
      colors: ['#c98a2b', '#e2b45a', '#8a5a2a', '#5b3a1f', '#a34a28', '#f3e6c9'],
    },
    {
      id: 'temple-gold',
      name: 'Temple gold',
      description: 'Kanjivaram temple tones: oxblood, antique zari gold and deep kohl.',
      colors: ['#6b1e2e', '#8c2b3f', '#a8823f', '#d9b866', '#2a1a14', '#f3e7cf'],
    },
    {
      id: 'bagru-earth',
      name: 'Bagru earth',
      description: 'Dabu mud-resist and alizarin on harda-yellowed cotton, from Bagru in Rajasthan.',
      colors: ['#8e3b2a', '#c26a3d', '#3b2a24', '#d8b77c', '#ead9b5', '#5f6a4a'],
    },
    {
      id: 'sanganeri-pastel',
      name: 'Sanganeri pastel',
      description: 'Fine Sanganer floral buti in rose, sage and powder blue on white.',
      colors: ['#d9737f', '#f2b8b5', '#8fae8b', '#9cb8d6', '#e9c46a', '#faf6ef'],
    },
    {
      id: 'mughal-jewel',
      name: 'Mughal jewel',
      description: 'Court-painting jewels: emerald, ruby, lapis and gold leaf on ivory.',
      colors: ['#1f6b52', '#a51c30', '#23408e', '#d4a940', '#f1e7d0', '#3a1f2b'],
    },
    {
      id: 'indigo-dabu',
      name: 'Indigo dabu',
      description: 'Layered indigo dips over mud resist: sky to midnight with chalk-white resist.',
      colors: ['#0f1e3d', '#1f3a6e', '#3d6aa8', '#8fb0d6', '#e8eef2', '#2a2a2a'],
    },
  ].map((p) => Object.freeze({ ...p, colors: Object.freeze([...p.colors]) })),
);

const SWATCHES = [
  // The ten base swatches of the reference mockup (docs/reference/hues-studio.html), in order.
  ['wine', 'Wine', '#70213f'],
  ['midnight-indigo', 'Midnight indigo', '#233c62'],
  ['forest', 'Forest', '#273e31'],
  ['terracotta', 'Terracotta', '#b34d36'],
  ['turmeric', 'Turmeric', '#d3a12e'],
  ['royal-purple', 'Royal purple', '#702b82'],
  ['rose', 'Rose', '#c66c80'],
  ['kohl', 'Kohl', '#222024'],
  ['sand', 'Sand', '#e5cda6'],
  ['ivory', 'Ivory', '#f3e8d6'],
  // Dye and lookbook swatches.
  ['madder', 'Madder red', '#a3262a'],
  ['ajrakh-indigo', 'Ajrakh indigo', '#1f2c55'],
  ['alizarin', 'Alizarin', '#b23a2e'],
  ['rani-pink', 'Rani pink', '#c8234a'],
  ['coral', 'Coral', '#f4a585'],
  ['saffron', 'Saffron', '#e98a2b'],
  ['marigold', 'Marigold', '#f2b632'],
  ['chartreuse', 'Chartreuse', '#c4b12a'],
  ['lime', 'Lime', '#bbd80a'],
  ['leaf-green', 'Leaf green', '#4f8a3a'],
  ['peacock-teal', 'Peacock teal', '#1f7a7a'],
  ['cobalt', 'Cobalt', '#2b5fd0'],
  ['plum', 'Plum', '#64346a'],
  ['aubergine', 'Aubergine', '#3a1a3a'],
  ['magenta', 'Magenta', '#b30a95'],
  ['maroon', 'Maroon', '#6c1c1b'],
  ['ochre', 'Ochre', '#c98a2b'],
  ['mustard', 'Mustard', '#e0a12a'],
  ['blush', 'Blush', '#f2cdb8'],
  ['natural', 'Natural cotton', '#efe4cf'],
  ['charcoal', 'Charcoal', '#3a3532'],
  // The Nilaya Creative earth palette.
  ...NILAYA_EARTH,
];

/**
 * Named fabric swatches, the first ten from the reference mockup.
 * @type {ReadonlyArray<{ id: string, name: string, color: string }>}
 */
export const FABRIC_SWATCH_ENTRIES = Object.freeze(SWATCHES.map(([id, name, color]) => Object.freeze({ id, name, color })));

/** Base fabric colours (hex strings, display order) for colour pickers. */
export const FABRIC_SWATCHES = Object.freeze(FABRIC_SWATCH_ENTRIES.map((s) => s.color));

const NAME_BY_COLOR = new Map(FABRIC_SWATCH_ENTRIES.map((s) => [s.color, s.name]));

/** Human name for a swatch colour, or null when it is not a named swatch. */
export function swatchName(hex) {
  return (typeof hex === 'string' && NAME_BY_COLOR.get(hex.toLowerCase())) || null;
}

/** @param {string} id */
export function getPalette(id) {
  return PALETTES.find((p) => p.id === id) ?? null;
}
