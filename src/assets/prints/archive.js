/*
 * "The Print Archive" (Rupa V, Hues Collection 1, page 2) recreated as vector repeats.
 * Calibration: one archive swatch (about 248 px on the page) ≈ 600 garment units, so 1 px ≈ 2.42
 * units; colours were sampled from the page. Patterns 09 and 10 are a field with one border band:
 * every band layer repeats at more than the artboard height (pitch = box + 1200, the spacing limit)
 * and sits just below the region centre, so each garment region shows the band exactly once, as the
 * swatch does. A beaded band ground clears the field behind it. The matching border preset is named
 * in `borderPresetId`, so the studio can also run the true band along a hem.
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
  archive('01', 'Coral medallion lattice', 'Tone-on-tone coral lozenge medallions and lace roundels in a diagonal lattice, with framed squares, saffron buds, small lozenges and ringed dots crowding every space between.', '#f8b08c', [
    printLayer('ajrakh-diamond-medallion', { size: 196, spacingX: 104, spacingY: 84, colors: CORAL }),
    printLayer('ajrakh-lace-roundel', { size: 192, spacingX: 108, spacingY: 88, offsetX: 150, offsetY: 140, colors: CORAL }),
    printLayer('ajrakh-budded-square', { repeat: 'diamond', size: 104, spacingX: 196, spacingY: 176, offsetX: 150, colors: { ...CORAL, accent: '#f5b81a', ink: '#e8664f' } }),
    printLayer('geometric-dot', { size: 56, spacingX: 94, spacingY: 84, offsetX: 75, offsetY: 70, colors: { primary: '#f48a6e', secondary: '#fde3cf', accent: '#d8283a', ink: '#e85a4e' } }),
  ]),
  archive('02', 'Purple ogee damask', 'Jewelled kalga butas, red-pink wings around a teal heart under a lotus crown with cobalt fronds, between tone-on-tone lace lozenges on royal purple.', '#5b0275', [
    printLayer('ajrakh-diamond-medallion', { size: 150, spacingX: 148, spacingY: 36, offsetX: 149, offsetY: 93, colors: { primary: '#7a1a95', secondary: '#650a82', accent: '#8a2aa5', ink: '#6c0d88' } }),
    printLayer('paisley-damask', { size: 180, spacingX: 151, spacingY: 6, colors: { primary: '#e4285a', secondary: '#3ec9c0', accent: '#4a6fe0', ink: '#3a0a50' } }),
  ]),
  archive('03', 'Green cypress stripe', 'Rows of feathered cypresses, alternately upright under a yellow star and inverted over a red dot, on leaf green.', '#729503', [
    printLayer('floral-cypress-grove', { size: 210, spacingX: 0, spacingY: 0, colors: { primary: '#d8d27a', secondary: '#d4202a', accent: '#f5e11c', ink: '#a8a040' } }),
  ]),
  archive('04', 'Magenta star rosette', 'Radiant sixteen-ray star rosettes on a diagonal lattice with saffron phool crosses between, on magenta.', '#b30a95', [
    printLayer('ajrakh-sun-star', { repeat: 'diamond', size: 184, spacingX: 109, spacingY: 93 }),
    printLayer('ajrakh-phool-cross', { repeat: 'diamond', size: 72, spacingX: 221, spacingY: 205, offsetX: 146.5 }),
  ]),
  archive('05', 'Black radial medallion', 'One embroidered star medallion of daisies, red blooms and cobalt scrolls, centred on black.', '#0c0c0c', [
    printLayer('floral-star-medallion', { repeat: 'single', size: 560, single: { x: 0.5, y: 0.5 }, colors: { primary: '#fbe20a', secondary: '#0a67a0', accent: '#e8202a', ink: '#ffffff' } }),
  ]),
  archive('06', 'Multicolour star tile', 'Magenta and cobalt eight-point stars locked with red crosses and flowers on a saffron-yellow ground.', '#f4cb73', [
    printLayer('ajrakh-star-tile', { size: 120, spacingX: 0, spacingY: 0, colors: { primary: '#b8216e', secondary: '#4a8ac0', accent: '#e0263a', ink: '#f6d86a' } }),
  ]),
  archive('07', 'Lime peacock cartouche', 'A band of black cartouches with facing peacocks across a lime field of white dots and saffron flowers.', '#bbda03', [
    printLayer('geometric-pin-dot', { repeat: 'brick', size: 18, spacingX: 22, spacingY: 20, colors: solid('#fbfbe8') }),
    printLayer('floral-buti', { size: 24, spacingX: 133, spacingY: 256, colors: { primary: '#f06a1e', secondary: '#bbda03', accent: '#f8c21a', ink: '#c8401a' } }),
    printLayer('kalamkari-peacock-cartouche', { size: 260, spacingX: 36, spacingY: 300 }),
  ]),
  archive('08', 'Cream paisley stripe', 'Crowned ambis in half-dropped columns, upright and inverted in turn, threaded on mauve lines over cream.', '#fdf79b', [
    printLayer('geometric-stripe', { size: 16, spacingX: 84, spacingY: 0, offsetX: 0, colors: solid('#a38aa8') }),
    printLayer('paisley-crowned', { size: 108, spacingX: 140, spacingY: 102, offsetX: -50 }),
    printLayer('paisley-crowned', { size: 108, spacingX: 140, spacingY: 102, rotation: 180, offsetX: 50, offsetY: 105 }),
  ]),
  archive('09', 'Purple paisley border field', 'A tone-on-tone damask field on deep purple above one band of flame paisleys in gold vines, between an orange bead row and a beaded pink rule.', '#5c037b', [
    printLayer('geometric-ogee', { size: 120, spacingX: 0, spacingY: 0, colors: { primary: '#6a0c88', secondary: '#6e1290', accent: '#741896', ink: '#5c037b' } }),
    printLayer('geometric-beaded-band', { size: 408, spacingX: 0, spacingY: 1200, offsetY: 68, colors: { primary: '#64067f', secondary: '#c04a9a', accent: '#f2a01e', ink: '#e04a8a' } }),
    printLayer('paisley-vine', { size: 132, spacingX: 0, spacingY: 1200, offsetY: 64, colors: { primary: '#f26a1b', secondary: '#c8b02a', accent: '#fbd23a', ink: '#3a0a40' } }),
    printLayer('geometric-dot', { size: 14, spacingX: 6, spacingY: 1200, offsetY: -17, colors: { primary: '#f2a01e', secondary: '#fbd23a', accent: '#e04a8a', ink: '#f2a01e' } }),
  ], { borderPresetId: 'kalamkari-paisley-aubergine' }),
  archive('10', 'Yellow dot field, paisley border', 'Magenta droplet butis in brick rows on bright yellow above one band of flame paisleys in green vines, with green phool crosses between and a beaded rule beneath.', '#fdec03', [
    printLayer('paisley-droplet', { repeat: 'brick', size: 18, spacingX: 104, spacingY: 39, offsetY: -23, colors: { primary: '#a8306a', secondary: '#e0503a', accent: '#d06a8a', ink: '#7a1a4a' } }),
    printLayer('geometric-beaded-band', { size: 460, spacingX: 0, spacingY: 1200, offsetY: 123, colors: { primary: '#fdec03', secondary: '#b6cf3a', accent: '#d8283a', ink: '#4f9a2c' } }),
    printLayer('paisley-vine', { size: 165, spacingX: 0, spacingY: 1200, offsetY: 112 }),
    printLayer('ajrakh-phool-cross', { size: 48, spacingX: 102, spacingY: 1200, offsetX: 75, offsetY: 52, colors: { primary: '#6aa52a', secondary: '#ef7a1e', accent: '#f6c33a', ink: '#3f7a1f' } }),
  ], { borderPresetId: 'kalamkari-paisley-border' }),
];
