/*
 * Further print presets: one inspired by each look of the lookbook, then classic dye prints for
 * Ajrakh, Kalamkari, paisley, floral and tailoring grounds.
 */
import { printLayer, solid } from './_layer.js';

const preset = (id, name, family, description, color, prints) => ({ id, name, family, description, color, prints });

export const LOOK_PRESETS = [
  preset('look-01-rani-ajrakh', 'Rani pink Ajrakh', 'look', 'Marigold and indigo rosettes on rani pink, with small saffron butis between (Look 01).', '#c8234a', [
    printLayer('ajrakh-rosette', { size: 92, spacingX: 34, spacingY: 34, colors: { primary: '#e9b84f', secondary: '#3d5c9e', accent: '#f6e9d8', ink: '#7a1630' } }),
    printLayer('floral-buti', { size: 30, spacingX: 96, spacingY: 96, offsetX: 63, offsetY: 63, colors: { primary: '#ea8a3a', secondary: '#3f8a6c', accent: '#f6e9d8', ink: '#7a1630' } }),
  ]),
  preset('look-02-gilded-geometry', 'Gilded geometry', 'look', 'A chequer of saffron and violet quatrefoils on sand, crisply outlined in black (Look 02).', '#d9b688', [
    printLayer('ajrakh-quatrefoil', { size: 64, spacingX: 64, spacingY: 64, colors: { primary: '#e0662e', secondary: '#3d5f9a', accent: '#f2dcc0', ink: '#1a1716' } }),
    printLayer('ajrakh-quatrefoil', { size: 64, spacingX: 64, spacingY: 64, offsetX: 64, offsetY: 64, colors: { primary: '#6b3d86', secondary: '#2f7f78', accent: '#f2dcc0', ink: '#1a1716' } }),
  ]),
  preset('look-03-botanical-cartouche', 'Botanical cartouche', 'look', 'Black peacock cartouches in half-drop over a chartreuse field of cream dots (Look 03).', '#c4b12a', [
    printLayer('geometric-pin-dot', { repeat: 'brick', size: 16, spacingX: 20, spacingY: 18, colors: solid('#efe6b0') }),
    printLayer('kalamkari-peacock-cartouche', { repeat: 'half-drop', size: 210, spacingX: 90, spacingY: 150, colors: { primary: '#e8b93a', secondary: '#7d8fb0', accent: '#c8374a', ink: '#212121' } }),
  ]),
  preset('look-04-ambi-rows', 'Ambi rows', 'look', 'Flame ambis in saffron and teal marching in rows over cream, with small butis (Look 04).', '#f0cfa3', [
    printLayer('paisley-ambi', { size: 100, spacingX: 45, spacingY: 26, colors: { primary: '#ef7d22', secondary: '#3f9a7a', accent: '#f2c02e', ink: '#8a8a2a' } }),
    printLayer('floral-buti', { size: 20, spacingX: 80, spacingY: 106, offsetX: 50, offsetY: 63, colors: { primary: '#e0045a', secondary: '#3f9a7a', accent: '#f2c02e', ink: '#a8002b' } }),
  ]),
  preset('look-05-plum-diamonds', 'Plum diamonds', 'look', 'Madder and lilac lozenges on a diagonal lattice over plum, scattered with red butis (Look 05).', '#64346a', [
    printLayer('ajrakh-diamond-medallion', { repeat: 'diamond', size: 150, spacingX: 30, spacingY: 30, colors: { primary: '#d0253f', secondary: '#9a6fc0', accent: '#f2cdb8', ink: '#2a1220' } }),
    printLayer('floral-buti', { repeat: 'diamond', size: 34, spacingX: 146, spacingY: 146, offsetX: 90, colors: { primary: '#e45a6c', secondary: '#d0253f', accent: '#f2cdb8', ink: '#2a1220' } }),
  ]),
  preset('look-06-golden-brocade', 'Golden brocade', 'look', 'Tone-on-tone gold tendril scrolls like a brocade figure, strewn with rose butis (Look 06).', '#f2c457', [
    printLayer('kalamkari-tendril-scroll', { size: 220, spacingX: 0, spacingY: 10, colors: { primary: '#e1a628', secondary: '#e8b23a', accent: '#f6e2a8', ink: '#d89a20' } }),
    printLayer('floral-buti', { repeat: 'scatter', size: 26, scatter: { seed: 61, density: 0.32, jitter: 0.7, randomRotation: true }, colors: { primary: '#e85d86', secondary: '#4f8a3a', accent: '#f6e2a8', ink: '#c8203f' } }),
  ]),
  preset('look-07-terracotta-geometry', 'Terracotta geometry', 'look', 'Framed star tiles in warm terracotta line work on a soft sand base (Look 07).', '#e8c19f', [
    printLayer('ajrakh-star-in-square', { size: 150, spacingX: 0, spacingY: 0, colors: { primary: '#e8c19f', secondary: '#d39b74', accent: '#f3dccb', ink: '#8c3f26' } }),
  ]),
  preset('look-08-nocturne-damask', 'Nocturne damask', 'look', 'Magenta, teal and cobalt damask butas in half-drop on deep plum (Look 08).', '#2e1838', [
    printLayer('paisley-damask', { repeat: 'half-drop', size: 190, spacingX: 70, spacingY: 50, colors: { primary: '#e8327a', secondary: '#2fb5a8', accent: '#2b5fd0', ink: '#2e1838' } }),
  ]),
  preset('look-09-ochre-leaf', 'Ochre leaf', 'look', 'Ochre leaf sprigs in half-drop on madder maroon, natural dyes only (Look 09).', '#6c1c1b', [
    printLayer('floral-leaf-sprig', { repeat: 'half-drop', size: 64, spacingX: 18, spacingY: 22, colors: { primary: '#f2a533', secondary: '#e09a2a', accent: '#f6d27a', ink: '#c46b04' } }),
  ]),
  preset('look-10-mehfil-medallion', 'Mehfil medallion', 'look', 'An embroidered star medallion with vermilion, yellow and cobalt butis scattered over black (Look 10).', '#141214', [
    printLayer('floral-buti', { repeat: 'scatter', size: 30, scatter: { seed: 23, density: 0.28, jitter: 0.8, randomRotation: true }, colors: { primary: '#e8231f', secondary: '#3f8a3a', accent: '#f5b314', ink: '#141214' } }),
    printLayer('floral-star-medallion', { repeat: 'single', size: 380, single: { x: 0.42, y: 0.4 }, colors: { primary: '#f5b314', secondary: '#2268c8', accent: '#e8231f', ink: '#f2f2ee' } }),
  ]),
];

export const CLASSIC_PRESETS = [
  preset('ajrakh-indigo-jaal', 'Indigo jaal', 'ajrakh', 'The classic Ajrakh field: madder lattice with stars and rosettes on indigo.', '#1f2c55', [
    printLayer('ajrakh-jaal-lattice', { size: 170, spacingX: 0, spacingY: 0, colors: { primary: '#a3262a', secondary: '#a3262a', accent: '#f3ead8', ink: '#0f1430' } }),
  ]),
  preset('ajrakh-resist-dots', 'Resist dot ground', 'ajrakh', 'Clusters of ivory resist dots pressed across a madder ground.', '#a3262a', [
    printLayer('ajrakh-dot-grid', { size: 56, spacingX: 0, spacingY: 0, colors: { primary: '#f3ead8', secondary: '#1f2c55', accent: '#f3ead8', ink: '#a3262a' } }),
  ]),
  preset('ajrakh-lehar-field', 'Lehar field', 'ajrakh', 'Madder and indigo lehar chevrons with resist-dot spines, edge to edge on ivory.', '#f3ead8', [
    printLayer('ajrakh-chevron', { size: 160, spacingX: 0, spacingY: 0 }),
  ]),
  preset('ajrakh-kangura-rows', 'Kangura rows', 'ajrakh', 'Tiers of terraced battlements in indigo and madder, like the walls of a Kutch fort.', '#f3ead8', [
    printLayer('ajrakh-kangura', { size: 96, spacingX: 0, spacingY: 0 }),
  ]),
  preset('ajrakh-star-field', 'Star field', 'ajrakh', 'Eight-point stars in half-drop over ivory, a dense printed field for kurtas and dupattas.', '#f3ead8', [
    printLayer('ajrakh-eight-point-star', { repeat: 'half-drop', size: 84, spacingX: 22, spacingY: 22 }),
  ]),
  preset('kalamkari-garden', 'Kalamkari garden', 'kalamkari', 'Bud sprays and strutting peacocks set in a chequer on unbleached cotton.', '#f2e6cc', [
    printLayer('kalamkari-bud-spray', { size: 105, spacingX: 136, spacingY: 111 }),
    printLayer('kalamkari-peacock', { size: 120, spacingX: 106, spacingY: 96, offsetX: 108, offsetY: 108 }),
  ]),
  preset('kalamkari-lotus-trellis', 'Lotus trellis', 'kalamkari', 'Lotuses set in the cells of an alizarin ogee trellis.', '#f2e6cc', [
    printLayer('geometric-ogee', { size: 220, spacingX: 0, spacingY: 0, colors: { primary: '#b23a2e', secondary: '#2c4d7e', accent: '#d9a13b', ink: '#1d1714' } }),
    printLayer('kalamkari-lotus', { repeat: 'brick', size: 69, spacingX: 44, spacingY: 41, offsetX: -55, offsetY: -55 }),
  ]),
  preset('paisley-mughal-field', 'Mughal buta field', 'paisley', 'Scalloped court paisleys in half-drop on ivory with gold butis between.', '#f3e7cf', [
    printLayer('paisley-mughal', { repeat: 'half-drop', size: 152, spacingX: 40, spacingY: 28 }),
    printLayer('floral-buti', { repeat: 'half-drop', size: 26, spacingX: 128, spacingY: 154, offsetX: 77, offsetY: 90, colors: { primary: '#c9a24a', secondary: '#c8203f', accent: '#f6e2a8', ink: '#3a1810' } }),
  ]),
  preset('paisley-ambi-indigo', 'Indigo ambi', 'paisley', 'Ivory and madder ambis tilted in brick rows on indigo.', '#1f2c55', [
    printLayer('paisley-ambi', { repeat: 'brick', size: 90, spacingX: 30, spacingY: 20, rotation: 18, colors: { primary: '#a3262a', secondary: '#f3ead8', accent: '#c98d3a', ink: '#f3ead8' } }),
  ]),
  preset('floral-marigold-scatter', 'Marigold scatter', 'floral', 'Festival marigolds tossed at random over wine silk.', '#70213f', [
    printLayer('floral-marigold', { repeat: 'scatter', size: 76, scatter: { seed: 11, density: 0.4, jitter: 0.75, randomRotation: true } }),
  ]),
  preset('floral-jasmine-mulmul', 'Jasmine mulmul', 'floral', 'Small jasmine sprays in half-drop on powder blue, a summer mulmul print.', '#9cb8d6', [
    printLayer('floral-jasmine-spray', { repeat: 'half-drop', size: 86, spacingX: 40, spacingY: 30 }),
  ]),
  preset('geometric-chevron-tailoring', 'Chevron tailoring', 'geometric', 'A three-dye chevron stripe for structured jackets and trousers.', '#f3ead8', [
    printLayer('geometric-chevron-stripe', { size: 96, spacingX: 0, spacingY: 0 }),
  ]),
  preset('geometric-ticking-shirting', 'Ticking shirting', 'geometric', 'Fine ivory ticking stripes on midnight indigo for shirts and linings.', '#233c62', [
    printLayer('geometric-stripe', { size: 30, spacingX: 30, spacingY: 0, colors: { primary: '#e8dfcf', secondary: '#c9a24a', accent: '#233c62', ink: '#233c62' } }),
  ]),
  preset('geometric-harlequin-trellis', 'Harlequin trellis', 'geometric', 'An indigo trellis with gold crossings and madder lozenges on ivory.', '#f3ead8', [
    printLayer('geometric-diamond-lattice', { size: 90, spacingX: 0, spacingY: 0 }),
  ]),
  preset('geometric-lehariya-waves', 'Lehariya waves', 'geometric', 'Paired zigzag waves in indigo and madder for summer shirting.', '#f6efe2', [
    printLayer('geometric-zigzag', { size: 70, spacingX: 0, spacingY: 0 }),
  ]),
  preset('geometric-chaupad-check', 'Chaupad check', 'geometric', 'An indigo and madder chequer set with gold lozenges.', '#f3ead8', [
    printLayer('geometric-checker', { size: 80, spacingX: 0, spacingY: 0 }),
  ]),
];
