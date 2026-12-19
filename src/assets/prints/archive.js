/*
 * "The Print Archive" (Rupa V, Hues Collection 1, page 2) recreated as vector repeats.
 * Calibration: one archive swatch (about 248 px on the page) ≈ 600 garment units, so 1 px ≈ 2.42
 * units; colours were sampled from the page. Patterns 09 and 10 are fields with a border band: the
 * band is approximated here as a widely spaced row and the matching border preset is named in
 * `borderPresetId` so the studio can apply the true band to a garment edge.
 */
import { printLayer, solid } from './_layer.js';

const archive = (number, name, description, color, prints, extra = {}) => ({
  id: `archive-${number}`,
  name: `Print Archive ${number} · ${name}`,
  family: 'archive',
  archiveNumber: number,
  description,
  color,
  prints,
  ...extra,
});

const CORAL = { primary: '#f48a6e', secondary: '#fbb894', accent: '#fdd6b8', ink: '#e85a4e' };

export const ARCHIVE_PRESETS = [
  archive('01', 'Coral medallion lattice', 'Tone-on-tone coral lozenges and rosettes in a diagonal lattice, ringed dots and saffron buds between.', '#f8b08c', [
    printLayer('ajrakh-diamond-medallion', { size: 170, spacingX: 130, spacingY: 104, colors: CORAL }),
    printLayer('ajrakh-rosette', { size: 118, spacingX: 182, spacingY: 156, offsetX: 150, offsetY: 137, colors: CORAL }),
    printLayer('geometric-dot', { size: 40, spacingX: 110, spacingY: 97, colors: { primary: '#f69b7e', secondary: '#fde3cf', accent: '#d8283a', ink: '#e85a4e' } }),
    printLayer('paisley-droplet', { size: 24, spacingX: 276, spacingY: 250, offsetX: -150, colors: { primary: '#f5c518', secondary: '#ef8a1a', accent: '#fde68a', ink: '#e0a010' } }),
  ]),
  archive('02', 'Purple ogee damask', 'Jewel-toned damask butas in pink, teal and cobalt between tone-on-tone lace lozenges on royal purple.', '#5b0275', [
    printLayer('ajrakh-diamond-medallion', { size: 150, spacingX: 148, spacingY: 36, offsetX: 149, offsetY: 93, colors: { primary: '#7a1a95', secondary: '#650a82', accent: '#8a2aa5', ink: '#6c0d88' } }),
    printLayer('paisley-damask', { size: 150, spacingX: 148, spacingY: 36, colors: { primary: '#e8305a', secondary: '#3ec9c0', accent: '#3a6ad8', ink: '#3a0a50' } }),
  ]),
  archive('03', 'Green cypress stripe', 'Rows of feathered cypresses, alternately upright under a yellow star and inverted over a red dot, on leaf green.', '#729503', [
    printLayer('floral-cypress-grove', { size: 210, spacingX: 0, spacingY: 0, colors: { primary: '#d8d27a', secondary: '#d4202a', accent: '#f5e11c', ink: '#a8a040' } }),
  ]),
  archive('04', 'Magenta star rosette', 'Radiant sixteen-ray star rosettes on a diagonal lattice with saffron phool crosses between, on magenta.', '#b30a95', [
    printLayer('ajrakh-sun-star', { repeat: 'diamond', size: 152, spacingX: 141, spacingY: 125 }),
    printLayer('ajrakh-phool-cross', { repeat: 'diamond', size: 62, spacingX: 231, spacingY: 215, offsetX: 146.5 }),
  ]),
  archive('05', 'Black radial medallion', 'One embroidered star medallion of daisies, red blooms and cobalt scrolls, centred on black.', '#0c0c0c', [
    printLayer('floral-star-medallion', { repeat: 'single', size: 560, single: { x: 0.5, y: 0.5 }, colors: { primary: '#fbe20a', secondary: '#0a67a0', accent: '#e8202a', ink: '#ffffff' } }),
  ]),
  archive('06', 'Multicolour star tile', 'Magenta and cobalt eight-point stars locked with red crosses and flowers on a saffron-yellow ground.', '#f4cb73', [
    printLayer('ajrakh-star-tile', { size: 120, spacingX: 0, spacingY: 0, colors: { primary: '#b8216e', secondary: '#4a8ac0', accent: '#e0263a', ink: '#f6d86a' } }),
  ]),
  archive('07', 'Lime peacock cartouche', 'A band of black cartouches with facing peacocks across a lime field of white dots and saffron flowers.', '#bbda03', [
    printLayer('geometric-dot', { repeat: 'brick', size: 7, spacingX: 33, spacingY: 31, colors: solid('#fbfbe8') }),
    printLayer('floral-buti', { size: 24, spacingX: 133, spacingY: 536, offsetY: -205, colors: { primary: '#f06a1e', secondary: '#bbda03', accent: '#f8c21a', ink: '#c8401a' } }),
    printLayer('floral-buti', { size: 24, spacingX: 133, spacingY: 536, offsetX: 66, offsetY: 205, colors: { primary: '#f06a1e', secondary: '#bbda03', accent: '#f8c21a', ink: '#c8401a' } }),
    printLayer('kalamkari-peacock-cartouche', { size: 262, spacingX: 0, spacingY: 298 }),
  ]),
  archive('08', 'Cream paisley stripe', 'Crowned ambis in half-dropped columns, upright and inverted in turn, threaded on mauve lines over cream.', '#fdf79b', [
    printLayer('geometric-stripe', { size: 16, spacingX: 84, spacingY: 0, offsetX: 0, colors: solid('#a38aa8') }),
    printLayer('paisley-crowned', { size: 110, spacingX: 90, spacingY: 100, offsetX: -50 }),
    printLayer('paisley-crowned', { size: 110, spacingX: 90, spacingY: 100, rotation: 180, offsetX: 50, offsetY: 105 }),
  ]),
  archive('09', 'Purple paisley border field', 'A tone-on-tone damask field on deep purple with a band of flame paisleys in gold vines over a bead row.', '#5c037b', [
    printLayer('geometric-ogee', { size: 120, spacingX: 0, spacingY: 0, colors: { primary: '#6a0c88', secondary: '#6e1290', accent: '#741896', ink: '#5c037b' } }),
    printLayer('geometric-dot', { size: 9, spacingX: 7, spacingY: 591, offsetY: -88, colors: solid('#f2a01e') }),
    printLayer('paisley-vine', { size: 136, spacingX: 10, spacingY: 464, colors: { primary: '#f26a1b', secondary: '#c8b02a', accent: '#fbd23a', ink: '#3a0a40' } }),
  ], { borderPresetId: 'kalamkari-paisley-aubergine' }),
  archive('10', 'Yellow dot field, paisley border', 'Magenta droplet butis in brick rows on bright yellow, banded with flame paisleys in green vines.', '#fdec03', [
    printLayer('paisley-droplet', { repeat: 'brick', size: 16, spacingX: 100, spacingY: 42, colors: { primary: '#a8306a', secondary: '#e0503a', accent: '#d06a8a', ink: '#7a1a4a' } }),
    printLayer('paisley-vine', { size: 140, spacingX: 14, spacingY: 460 }),
    printLayer('floral-buti', { size: 30, spacingX: 124, spacingY: 570, offsetX: 77, offsetY: -52, colors: { primary: '#5f9e2c', secondary: '#5f9e2c', accent: '#ec4a24', ink: '#3a2a10' } }),
    printLayer('geometric-dot', { size: 6, spacingX: 9, spacingY: 594, offsetY: 88, colors: solid('#d8283a') }),
  ], { borderPresetId: 'kalamkari-paisley-border' }),
];
