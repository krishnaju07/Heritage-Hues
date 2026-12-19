/* Floral plants: rose buta, jasmine spray, lily, leaf sprig, cypress and the cypress grove tile. */
import {
  DYES,
  circle,
  defineMotif,
  dotsOnLine,
  ellipse,
  fill,
  inked,
  leaf,
  line,
  mirrored,
  petal,
  petalRing,
  sampleContour,
  smooth,
  star,
  stroke,
  transform,
} from '../_build/index.js';

const HAIR = 0.8;
const open = (points) => smooth(points, { closed: false });

/** Leaf with midrib, outlined in ink. */
function leafWithRib(options, slot = 'secondary', rib = 'ink') {
  const l = leaf(options);
  return [inked(l.outline, slot, HAIR), line(l.midrib, rib, 0.7)];
}

export const floralRoseButa = defineMotif({
  id: 'floral-rose-buta',
  name: 'Rose buta',
  category: 'floral',
  tags: ['rose', 'gulab', 'buta', 'plant', 'mughal', 'flowering plant'],
  size: [160, 220],
  defaultColors: { primary: '#c2364a', secondary: '#4d6b3a', accent: '#e88a96', ink: '#3a1a18' },
  origin: 'The Mughal flowering-plant buta, a single rose on a leafy stem, from Shah Jahan-era textiles.',
  shapes: (() => {
    const head = [80, 62];
    const cup = mirrored([[80, 48], [94, 50], [106, 60], [104, 76], [92, 86], [80, 88]], 80);
    const back = petalRing({ x: 80, y: 76, count: 3, length: 44, width: 36, offset: -45, tip: 'round', belly: 0.62 }).filter((_, i) => i !== 1);
    const backMid = petal({ x: 80, y: 76, length: 46, width: 40, angle: 0, tip: 'round', belly: 0.62 });
    const swirl = [
      open([[70, 58], [78, 52], [88, 54], [90, 62], [82, 66], [76, 62]]),
      open([[64, 66], [72, 74], [88, 74], [98, 66]]),
      open([[66, 78], [80, 84], [96, 78]]),
    ];
    const bud = (x, y, a) => [
      inked(petal({ x, y, length: 22, width: 13, angle: a, belly: 0.4 }), 'primary', HAIR),
      inked(petalRing({ x, y, count: 2, length: 12, width: 6, offset: a - 34 }).concat(petal({ x, y, length: 12, width: 6, angle: a + 34 })), 'secondary', HAIR),
    ];
    return [
      fill(stroke([[80, 212], [78, 170], [82, 128], [80, 86]], { width: 4, taper: 'end', minWidth: 0.6 }), 'secondary', { stroke: 'ink', strokeWidth: HAIR }),
      fill(stroke([[80, 150], [62, 132], [44, 116]], { width: 2.6, taper: 'end' }), 'secondary'),
      fill(stroke([[81, 128], [100, 110], [118, 96]], { width: 2.6, taper: 'end' }), 'secondary'),
      ...leafWithRib({ x: 79, y: 186, length: 44, width: 18, angle: -58, bend: 0.12 }),
      ...leafWithRib({ x: 80, y: 168, length: 42, width: 17, angle: 60, bend: -0.12 }),
      ...leafWithRib({ x: 81, y: 140, length: 34, width: 14, angle: 52, bend: -0.1 }),
      ...leafWithRib({ x: 80, y: 112, length: 30, width: 12, angle: -50, bend: 0.1 }),
      ...bud(44, 116, -40),
      ...bud(118, 96, 44),
      inked(petalRing({ x: 80, y: 88, count: 2, length: 18, width: 9, offset: -120 }).concat(petal({ x: 80, y: 88, length: 18, width: 9, angle: 120 })), 'secondary', HAIR),
      inked(back, 'accent', HAIR),
      inked(backMid, 'accent', HAIR),
      inked(cup, 'primary', 1),
      line(swirl, 'ink', 0.8),
      line(ellipse(...head, 7, 4, -10), 'accent', 0.8),
      inked(smooth([[60, 212], [72, 204], [80, 208], [90, 203], [102, 212]]), 'secondary', HAIR),
    ];
  })(),
});

/** Five-petal jasmine with a pinwheel twist. */
function jasmine(x, y, r, a = 0) {
  const petals = Array.from({ length: 5 }, (_, i) => leaf({ x, y, length: r, width: r * 0.46, angle: a + i * 72, bend: 0.16 }).outline);
  return [inked(petals, 'primary', HAIR), fill(circle(x, y, r * 0.16), 'accent')];
}

export const floralJasmineSpray = defineMotif({
  id: 'floral-jasmine-spray',
  name: 'Jasmine spray',
  category: 'floral',
  tags: ['jasmine', 'mogra', 'chameli', 'spray', 'white flower', 'sprig'],
  size: [180, 200],
  defaultColors: { primary: '#f6f1e4', secondary: '#4d6b3a', accent: '#e0a0a0', ink: '#3a2418' },
  origin: 'Mogra sprays, worn in the hair and printed small on summer mulmul, star-petalled and white.',
  shapes: [
    fill(stroke([[26, 194], [58, 150], [96, 112], [136, 70], [158, 30]], { width: 3.6, taper: 'end', minWidth: 0.4 }), 'secondary'),
    fill(stroke([[58, 150], [36, 118], [30, 84]], { width: 2.4, taper: 'end' }), 'secondary'),
    fill(stroke([[96, 112], [120, 120], [150, 112]], { width: 2.4, taper: 'end' }), 'secondary'),
    fill(stroke([[118, 88], [100, 62], [96, 36]], { width: 2.2, taper: 'end' }), 'secondary'),
    ...leafWithRib({ x: 44, y: 168, length: 34, width: 14, angle: -70, bend: 0.12 }),
    ...leafWithRib({ x: 70, y: 138, length: 32, width: 13, angle: 76, bend: -0.12 }),
    ...leafWithRib({ x: 108, y: 100, length: 30, width: 12, angle: -24, bend: 0.12 }),
    ...leafWithRib({ x: 136, y: 72, length: 26, width: 11, angle: 72, bend: -0.1 }),
    ...leafWithRib({ x: 40, y: 116, length: 22, width: 9, angle: 40, bend: -0.1 }),
    ...jasmine(30, 80, 20, 10),
    ...jasmine(152, 110, 18, -14),
    ...jasmine(96, 32, 19, 30),
    ...jasmine(160, 28, 14, 5),
    ...[[124, 128, 120], [76, 70, -20], [20, 128, -60]].flatMap(([x, y, a]) => [
      inked(petal({ x, y, length: 16, width: 6, angle: a, belly: 0.62 }), 'primary', HAIR),
      fill(petal({ x: x + Math.sin((a * Math.PI) / 180) * 9, y: y - Math.cos((a * Math.PI) / 180) * 9, length: 7, width: 4, angle: a }), 'accent'),
    ]),
  ],
});

export const floralLily = defineMotif({
  id: 'floral-lily',
  name: 'Lily',
  category: 'floral',
  tags: ['lily', 'kumudini', 'flower', 'six petals', 'stamens', 'bloom'],
  size: [180, 220],
  defaultColors: { primary: '#f2a03a', secondary: '#4d6b3a', accent: '#c8452f', ink: '#5a2a10' },
  origin: 'A six-petalled lily of the Mughal flower albums, its spotted petals turned back.',
  shapes: (() => {
    const c = [90, 88];
    const back = [30, 150, 270].map((a) => leaf({ x: c[0], y: c[1], length: 74, width: 30, angle: a, bend: 0.1 }));
    const front = [90, 210, 330].map((a) => leaf({ x: c[0], y: c[1], length: 70, width: 26, angle: a, bend: -0.08 }));
    const spots = (ls) => ls.flatMap((l) => sampleContour(l.midrib, 3, { from: 0.3, to: 0.56 }).map((p) => circle(p.x, p.y, 1.4)));
    const stamens = [0, 60, 120, 180, 240, 300].map((a) => {
      const r = ((a - 90 + 15) * Math.PI) / 180;
      return [c[0] + Math.cos(r) * 44, c[1] + Math.sin(r) * 44];
    });
    return [
      fill(stroke([[90, 216], [88, 170], [90, 120]], { width: 4.2, taper: 'end', minWidth: 0.6 }), 'secondary'),
      ...leafWithRib({ x: 89, y: 204, length: 70, width: 16, angle: -34, bend: 0.14 }),
      ...leafWithRib({ x: 89, y: 190, length: 60, width: 14, angle: 32, bend: -0.14 }),
      inked(back.map((l) => l.outline), 'primary', HAIR),
      line(back.map((l) => l.midrib), 'accent', 1),
      inked(front.map((l) => l.outline), 'primary', HAIR),
      line(front.map((l) => l.midrib), 'accent', 1),
      fill(spots([...back, ...front]), 'accent'),
      line(stamens.map((p) => open([c, [(c[0] + p[0]) / 2 + 3, (c[1] + p[1]) / 2], p])), 'secondary', 1),
      inked(stamens.map(([x, y]) => ellipse(x, y, 4.4, 2.2, 30)), 'accent', 0.6),
      fill(circle(...c, 6), 'secondary'),
    ];
  })(),
});

export const floralLeafSprig = defineMotif({
  id: 'floral-leaf-sprig',
  name: 'Leaf sprig',
  category: 'floral',
  tags: ['leaf', 'sprig', 'patti', 'foliage', 'look-09', 'ochre'],
  size: [120, 200],
  defaultColors: { primary: '#e8a336', secondary: '#9a5a14', accent: '#f6d27a', ink: '#6a3a10' },
  origin: 'A feathered leaf sprig, the coordinated ochre-on-madder motif of the Ochre Reverie look.',
  shapes: (() => {
    const pairs = [0, 1, 2, 3, 4].map((i) => ({ y: 176 - i * 28, len: 40 - i * 4.5, w: 15 - i * 1.4 }));
    return [
      fill(stroke([[60, 196], [60, 150], [61, 96], [60, 40]], { width: 3.4, taper: 'end', minWidth: 0.5 }), 'secondary'),
      ...pairs.flatMap(({ y, len, w }, i) =>
        [-1, 1].flatMap((side) => leafWithRib({ x: 60, y, length: len, width: w, angle: side * (56 - i * 3), bend: side * -0.1 }, 'primary', 'accent')),
      ),
      ...leafWithRib({ x: 60, y: 44, length: 38, width: 15, angle: 0, bend: 0.04 }, 'primary', 'accent'),
      fill(dotsOnLine([60, 186], [60, 190], 2, 1.6), 'accent'),
    ];
  })(),
});

/** Cypress fronds and finial; local frame: trunk on x = 0 from y = 0 (base) to y = -h (tip). */
function cypress(h, w) {
  const levels = 16;
  const fronds = Array.from({ length: levels }, (_, i) => {
    const t = i / (levels - 1);
    const y = -h * (0.05 + 0.88 * t);
    const reach = w * (1 - t * 0.88);
    return [-1, 1].map((side) => leaf({ x: 0, y, length: reach * 1.2, width: 3.6 + reach * 0.2, angle: side * 54, bend: side * -0.08 }));
  }).flat();
  return {
    trunk: stroke([[0, 0], [0, -h * 0.5], [0, -h * 0.97]], { width: 3, taper: 'end', minWidth: 0.3 }),
    fronds: fronds.map((l) => l.outline),
    ribs: fronds.map((l) => l.midrib),
    finial: star(0, -h - 7, 6, 6.5, 3),
    dot: circle(0, -h - 6, 4.2),
  };
}

const placeTree = (part, x, y, flipped) => transform(part, flipped ? [-1, 0, 0, -1, x, y] : [1, 0, 0, 1, x, y]);

export const floralCypress = defineMotif({
  id: 'floral-cypress',
  name: 'Cypress',
  category: 'floral',
  tags: ['cypress', 'sarv', 'tree', 'mughal', 'archive-03', 'feather'],
  size: [80, 220],
  defaultColors: { primary: '#e6dc8c', secondary: '#c9b95a', accent: '#f5d419', ink: '#6f6a1c' },
  origin: 'The sarv (cypress), Persian emblem of eternity, stands in rows in Mughal gardens and Print Archive 03.',
  shapes: (() => {
    const t = cypress(196, 30);
    const at = (part) => placeTree(part, 40, 212, false);
    return [
      fill(at(t.trunk), 'secondary'),
      inked(at(t.fronds), 'primary', 0.6),
      line(at(t.ribs), 'secondary', 0.6),
      fill(at(t.finial), 'accent'),
    ];
  })(),
});

export const floralCypressGrove = defineMotif({
  id: 'floral-cypress-grove',
  name: 'Cypress grove',
  category: 'floral',
  tags: ['cypress', 'grove', 'trees', 'stripe', 'repeat', 'archive-03'],
  size: [240, 240],
  tileable: true,
  defaultColors: { primary: '#e6dc8c', secondary: '#d41f26', accent: '#f5d419', ink: '#6f6a1c' },
  origin: 'Alternate upright and inverted cypresses packed into one repeat tile, as in Print Archive 03.',
  shapes: (() => {
    const t = cypress(196, 25);
    const trees = [
      [30, 226, false],
      [90, 14, true],
      [150, 226, false],
      [210, 14, true],
    ];
    const all = (part) => trees.map(([x, y, f]) => placeTree(part, x, y, f));
    const upright = trees.filter(([, , f]) => !f);
    const inverted = trees.filter(([, , f]) => f);
    return [
      fill(all(t.trunk), 'primary'),
      inked(all(t.fronds), 'primary', 0.6),
      line(all(t.ribs), 'ink', 0.5, { opacity: 0.6 }),
      fill(upright.map(([x, y]) => placeTree(t.finial, x, y, false)), 'accent'),
      fill(inverted.map(([x, y]) => placeTree(t.dot, x, y, true)), 'secondary'),
    ];
  })(),
});
