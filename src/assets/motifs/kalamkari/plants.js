/* Kalamkari plants: lotus, tree of life, mango leaf, bud spray, lotus pond. */
import {
  DYES,
  circle,
  defineMotif,
  dotsAlong,
  dotsOnLine,
  ellipse,
  fill,
  inked,
  leaf,
  line,
  mirrored,
  polygon,
  smooth,
} from '../_build/index.js';
import { FINE, PEN, bloom, bud, curl, leafShapes, lotusHead, penLine, stem } from './parts.js';

export const kalamkariLotus = defineMotif({
  id: 'kalamkari-lotus',
  name: 'Lotus',
  category: 'kalamkari',
  tags: ['lotus', 'padma', 'kamal', 'flower', 'bloom', 'sacred'],
  size: [220, 230],
  defaultColors: DYES.kalamkari,
  origin: 'The padma, seat of the gods, is the most drawn flower of Srikalahasti temple hangings.',
  shapes: [
    stem([[110, 226], [107, 204], [111, 182], [110, 160]], 7),
    ...leafShapes({ x: 108, y: 206, length: 62, width: 26, angle: -64, bend: 0.1, veins: 4 }),
    ...leafShapes({ x: 110, y: 192, length: 54, width: 22, angle: 62, bend: -0.1, veins: 3 }),
    ...lotusHead(110, 160, 1.02),
  ],
});

export const kalamkariTreeOfLife = defineMotif({
  id: 'kalamkari-tree-of-life',
  name: 'Tree of life',
  category: 'kalamkari',
  tags: ['tree', 'tree of life', 'kalpavriksha', 'branches', 'panel', 'palampore'],
  size: [220, 280],
  defaultColors: DYES.kalamkari,
  origin: 'The flowering tree on a rocky mound is the centrepiece of Coromandel palampores and temple cloths.',
  shapes: (() => {
    const branches = [
      { from: [110, 214], via: [[138, 204], [160, 186]], end: [170, 162], r: 13 },
      { from: [110, 172], via: [[140, 160], [164, 140]], end: [176, 114], r: 13 },
      { from: [110, 132], via: [[132, 120], [148, 102]], end: [154, 80], r: 12 },
    ];
    const side = (m) =>
      branches.flatMap((b, i) => {
        const pts = [b.from, ...b.via, b.end].map((p) => m([p[0], p[1]]));
        const [ex, ey] = pts[pts.length - 1];
        const [vx, vy] = pts[1];
        const dir = m([1, 0])[0] - m([0, 0])[0];
        return [
          stem(pts, 6.4 - i * 0.6, 'accent', 'end'),
          ...leafShapes({ x: vx, y: vy, length: 30 - i * 2, width: 13, angle: dir * (12 + i * 6), bend: dir * 0.12, veins: 3 }),
          ...leafShapes({ x: vx, y: vy, length: 24, width: 10, angle: dir * (128 - i * 8), bend: -dir * 0.1, veins: 2 }),
          ...bloom(ex, ey, b.r, { petals: 6, angle: i * 10 }),
          curl(...m([b.via[0][0] + 6, b.via[0][1] + 14]), { r: 8, turns: 1.2, start: 180, dir, width: 2.2 }),
        ];
      });
    const mirror = (p) => [220 - p[0], p[1]];
    const mound = mirrored([[110, 236], [140, 240], [162, 252], [174, 274, true], [110, 274, true]], 110);
    const rocks = [250, 262].flatMap((y, row) =>
      Array.from({ length: row ? 7 : 5 }, (_, i) => {
        const x = (row ? 62 : 76) + i * 16;
        return smooth([[x - 7, y + 6], [x - 6, y - 1], [x, y - 5], [x + 6, y - 1], [x + 7, y + 6]], { closed: false });
      }),
    );
    return [
      inked(mound, 'primary', PEN),
      line(rocks, 'ink', FINE),
      fill(dotsOnLine([70, 268], [150, 268], 9, 1.3), 'accent'),
      stem([[110, 244], [112, 206], [108, 168], [111, 128], [110, 84]], 15, 'accent', 'end'),
      line(
        [0, 1, 2, 3].map((i) => smooth([[104, 226 - i * 34], [110, 220 - i * 34], [116, 226 - i * 34]], { closed: false })),
        'ink',
        FINE,
      ),
      ...side((p) => p),
      ...side(mirror),
      ...leafShapes({ x: 110, y: 96, length: 34, width: 14, angle: -28, bend: 0.1, veins: 3 }),
      ...leafShapes({ x: 110, y: 96, length: 34, width: 14, angle: 28, bend: -0.1, veins: 3 }),
      ...bloom(110, 62, 24, { petals: 8, tip: 'sharp' }),
      ...bloom(110, 62, 11, { petals: 6, colour: 'accent', heart: 'primary' }),
    ];
  })(),
});

export const kalamkariMangoLeaf = defineMotif({
  id: 'kalamkari-mango-leaf',
  name: 'Mango leaf',
  category: 'kalamkari',
  tags: ['mango', 'leaf', 'aam', 'patta', 'toran', 'foliage'],
  size: [110, 220],
  defaultColors: { ...DYES.kalamkari, primary: '#4f6b3a', secondary: '#d9a13b', accent: '#b23a2e' },
  origin: 'Mango leaves strung as torans over doorways bless a home; Kalamkari draws them with doubled outlines.',
  shapes: (() => {
    const base = { x: 52, y: 210, angle: 0, bend: 0.12 };
    const outer = leaf({ ...base, length: 202, width: 58 });
    const band = leaf({ ...base, x: 52, y: 202, length: 186, width: 44 });
    const heart = leaf({ ...base, x: 52, y: 194, length: 160, width: 24 });
    return [
      penLine([[52, 206], [51, 214], [47, 219]], 3.4, 'end'),
      inked(outer.outline, 'primary', PEN),
      fill(dotsAlong(leaf({ ...base, x: 52, y: 206, length: 194, width: 51 }).outline, 44, 1.5), 'secondary'),
      inked(band.outline, 'secondary', FINE),
      inked(heart.outline, 'accent', FINE),
      line([outer.midrib, ...outer.veins(7, 0.86)], 'ink', FINE),
    ];
  })(),
});

export const kalamkariBudSpray = defineMotif({
  id: 'kalamkari-bud-spray',
  name: 'Bud spray',
  category: 'kalamkari',
  tags: ['bud', 'spray', 'kali', 'stems', 'buti', 'filler'],
  size: [160, 210],
  defaultColors: DYES.kalamkari,
  origin: 'Sprays of unopened buds (kali) scatter between the large figures of a Kalamkari field.',
  shapes: (() => {
    const sprays = [
      { a: -32, len: 110 },
      { a: -16, len: 138 },
      { a: 0, len: 156 },
      { a: 16, len: 138 },
      { a: 32, len: 110 },
    ];
    const rad = (d) => (d * Math.PI) / 180;
    const tipOf = ({ a, len }) => [80 + Math.sin(rad(a)) * len, 200 - Math.cos(rad(a)) * len];
    return [
      ...sprays.map((sp) => {
        const [tx, ty] = tipOf(sp);
        const mid = [80 + Math.sin(rad(sp.a * 0.6)) * sp.len * 0.5, 200 - Math.cos(rad(sp.a * 0.6)) * sp.len * 0.5];
        return penLine([[80, 198], mid, [tx, ty]], 3, 'none');
      }),
      ...sprays.flatMap((sp, i) => {
        if (i === 2) return [];
        const t = 0.55;
        const [x, y] = [80 + Math.sin(rad(sp.a * 0.75)) * sp.len * t, 200 - Math.cos(rad(sp.a * 0.75)) * sp.len * t];
        const out = sp.a > 0 ? 1 : -1;
        return leafShapes({ x, y, length: 24, width: 11, angle: sp.a + out * 52, bend: out * 0.1, veins: 2 });
      }),
      ...leafShapes({ x: 80, y: 150, length: 28, width: 12, angle: -40, bend: 0.1, veins: 2 }),
      ...leafShapes({ x: 80, y: 150, length: 28, width: 12, angle: 40, bend: -0.1, veins: 2 }),
      ...sprays.flatMap((sp) => {
        const [tx, ty] = tipOf(sp);
        return bud(tx, ty, sp.a === 0 ? 42 : 32, sp.a);
      }),
      inked(ellipse(80, 200, 13, 7), 'accent', PEN),
    ];
  })(),
});

export const kalamkariLotusPond = defineMotif({
  id: 'kalamkari-lotus-pond',
  name: 'Lotus pond',
  category: 'kalamkari',
  tags: ['lotus', 'pond', 'water', 'fish', 'pads', 'scene'],
  size: [240, 210],
  defaultColors: DYES.kalamkari,
  origin: 'A lotus tank with fish and lily pads, the foreground of Kalahasti epic panels.',
  shapes: (() => {
    const wave = (y, amp, phase) =>
      smooth(
        Array.from({ length: 13 }, (_, i) => [i * 20, y + amp * Math.sin((i * Math.PI) / 2 + phase)]),
        { closed: false },
      );
    const fishBody = smooth([[154, 188, true], [170, 180], [190, 178], [204, 184], [190, 192], [170, 194]]);
    const fishTail = polygon([[202, 184], [216, 174], [212, 185], [216, 196]]);
    const pad = (x, y, rx, tilt) => [
      inked(ellipse(x, y, rx, rx * 0.34, tilt), 'secondary', PEN),
      line(
        [-0.6, -0.2, 0.2, 0.6].map((t) => smooth([[x, y + 1], [x + rx * t * 0.9, y - rx * 0.1 - Math.abs(t) * 2]], { closed: false })),
        'ink',
        FINE,
      ),
    ];
    return [
      line([wave(166, 4, 0), wave(178, 4, Math.PI / 2), wave(190, 4, Math.PI), wave(202, 4, 0)], 'secondary', 1.6),
      stem([[120, 172], [118, 158], [120, 140]], 6),
      stem([[70, 172], [62, 134], [52, 96]], 4.4),
      stem([[176, 172], [184, 140], [194, 108]], 4.4),
      ...pad(48, 160, 36, -6),
      ...pad(196, 158, 32, 8),
      ...bud(52, 98, 40, -14),
      ...bud(194, 110, 34, 18),
      ...lotusHead(120, 140, 0.84),
      inked(fishBody, 'accent', PEN),
      inked(fishTail, 'accent', PEN),
      fill(circle(194, 184, 1.8), 'ink'),
      line(smooth([[178, 180], [181, 186], [178, 192]], { closed: false }), 'ink', FINE),
    ];
  })(),
});
