/* Paisley compositions: twin roundel, paisley in vine, feathered, Mughal and damask butas. */
import {
  circle,
  defineMotif,
  dotsAlong,
  dotsOnCircle,
  fill,
  inked,
  leaf,
  line,
  mirrorX,
  mirrored,
  paisley,
  paisleyHeart,
  petal,
  petalRing,
  rotate,
  sampleContour,
  scale,
  smooth,
  spiralPoints,
  stroke,
  transform,
} from '../_build/index.js';

const HAIR = 0.9;
const open = (points) => smooth(points, { closed: false });

/** Tapered tendril that ends in a spiral (vine bushes and scrolls). */
function tendril(points, eye, { r = 10, turns = 1.3, start = 0, dir = 1, width = 4 } = {}) {
  const spiral = spiralPoints(eye[0], eye[1], { from: r, to: 1.6, turns, start, dir, steps: 18 });
  return stroke([...points, ...spiral], { width, taper: 'end', minWidth: 0.22 });
}

export const paisleyTwin = defineMotif({
  id: 'paisley-twin',
  name: 'Twin paisley',
  category: 'paisley',
  tags: ['twin', 'pair', 'yin yang', 'roundel', 'paisley', 'jodi'],
  size: [200, 200],
  defaultColors: { primary: '#b8323a', secondary: '#1f2c55', accent: '#e0a33a', ink: '#2a1a16' },
  origin: 'A jodi (pair) of butas curled into one roundel, a wedding motif of Kashmiri and Banarasi weaves.',
  shapes: (() => {
    const body = { x: 76, y: 104, height: 150, angle: -34, plump: 1.02, hook: 1.2 };
    const spin = (c) => rotate(c, 180, 100, 100);
    const layers = (t, a, b) => [
      inked(t(paisley(body)), a, 1.1),
      fill(t(paisley({ ...body, inset: 0.16 })), 'accent'),
      inked(t(paisley({ ...body, inset: 0.3 })), b, HAIR),
      fill(t(circle(...paisleyHeart(body), 6)), 'accent'),
    ];
    return [
      line(circle(100, 100, 96), 'ink', 1.4),
      fill(dotsOnCircle(100, 100, 91, 60, 1.4), 'accent'),
      ...layers((c) => c, 'primary', 'secondary'),
      ...layers(spin, 'secondary', 'primary'),
    ];
  })(),
});

export const paisleyVine = defineMotif({
  id: 'paisley-vine',
  name: 'Paisley in vine',
  category: 'paisley',
  tags: ['paisley', 'vine', 'bush', 'tendril', 'archive-09', 'archive-10', 'border'],
  size: [200, 220],
  defaultColors: { primary: '#ec4a24', secondary: '#5f9e2c', accent: '#f6b81e', ink: '#3a2a10' },
  origin: 'A flame paisley rising from a bush of curling tendrils: the border motif of Print Archive 09 and 10.',
  shapes: (() => {
    const body = { x: 104, y: 92, height: 136, angle: 4 };
    const [hx, hy] = paisleyHeart(body);
    const left = tendril([[98, 214], [70, 196], [42, 166], [34, 128], [44, 100]], [60, 104], { r: 13, start: 270, dir: 1, width: 6 });
    const right = tendril([[104, 214], [138, 198], [166, 172], [176, 140]], [160, 136], { r: 12, start: 90, dir: -1, width: 5.4 });
    const inner = tendril([[100, 212], [86, 186], [76, 158]], [88, 154], { r: 7, start: 270, dir: 1, width: 3.4 });
    const innerR = tendril([[102, 212], [122, 190], [136, 166]], [124, 162], { r: 7, start: 90, dir: -1, width: 3.4 });
    const leaves = [
      [44, 160, -70, 0.1], [38, 132, -40, 0.1], [160, 178, 70, -0.1], [172, 152, 40, -0.1], [76, 196, -60, 0.1], [128, 196, 60, -0.1],
    ].map(([x, y, a, bend]) => leaf({ x, y, length: 26, width: 11, angle: a, bend }));
    const buds = [[24, 176], [186, 186], [70, 214], [134, 214], [150, 110]];
    const trunk = stroke([[100, 214], [98, 190], [100, 166]], { width: 5, taper: 'end', minWidth: 0.5 });
    return [
      fill([left, right, inner, innerR, trunk], 'secondary'),
      inked(leaves.map((l) => l.outline), 'secondary', HAIR),
      line(leaves.map((l) => l.midrib), 'accent', 0.7),
      fill(buds.map(([x, y]) => circle(x, y, 5)), 'primary'),
      fill(buds.map(([x, y]) => circle(x - 1.4, y - 1.4, 1.6)), 'accent'),
      inked(paisley(body), 'primary', 1.1),
      fill(paisley({ ...body, inset: 0.2 }), 'accent'),
      fill(paisley({ ...body, inset: 0.4 }), 'primary', { opacity: 0.75 }),
      line(open([[hx - 10, hy + 22], [hx - 2, hy], [hx + 10, hy - 22], [hx + 16, hy - 40]]), 'ink', 0.9),
      fill(dotsAlong(paisley({ ...body, inset: 0.09 }), 30, 1.3), 'accent'),
    ];
  })(),
});

export const paisleyFeather = defineMotif({
  id: 'paisley-feather',
  name: 'Feathered paisley',
  category: 'paisley',
  tags: ['feather', 'paisley', 'serrated', 'plume', 'kalga', 'shawl'],
  size: [150, 200],
  defaultColors: { primary: '#2f6b5a', secondary: '#e0a33a', accent: '#f3e6cc', ink: '#1f2a24' },
  origin: 'A plume-edged kalga, the feathered paisley of Kani shawls, its barbs fanning from a curved spine.',
  shapes: (() => {
    const body = { x: 74, y: 101, height: 196 };
    const heart = paisleyHeart(body);
    const rim = sampleContour(paisley({ ...body, inset: -0.02 }), 44).map(({ x, y, angle }) => {
      const n = [-Math.sin((angle * Math.PI) / 180), Math.cos((angle * Math.PI) / 180)];
      const out = (x - heart[0]) * n[0] + (y - heart[1]) * n[1] > 0 ? 1 : -1;
      const a = (Math.atan2(n[0] * out, -n[1] * out) * 180) / Math.PI;
      return petal({ x, y, length: 11, width: 7, angle: a, belly: 0.5 });
    });
    const spine = [[heart[0] - 14, heart[1] + 58], [heart[0] - 8, heart[1] + 10], [heart[0] + 10, heart[1] - 34], [heart[0] + 30, heart[1] - 62]];
    const barbs = sampleContour(open(spine), 12, { from: 0.08, to: 0.92 }).flatMap(({ x, y, angle }) =>
      [-1, 1].map((side) => {
        const a = ((angle + side * 62) * Math.PI) / 180;
        const len = 16;
        return open([[x, y], [x + Math.cos(a) * len * 0.6 - side * 2, y + Math.sin(a) * len * 0.6], [x + Math.cos(a) * len, y + Math.sin(a) * len]]);
      }),
    );
    return [
      inked(rim, 'secondary', 0.7),
      inked(paisley(body), 'primary', 1.1),
      fill(paisley({ ...body, inset: 0.1 }), 'accent', { opacity: 0.22 }),
      line(barbs, 'secondary', 1.1),
      fill(stroke(spine, { width: 3.4, taper: 'end', minWidth: 0.3 }), 'secondary'),
      fill(circle(spine[0][0], spine[0][1], 3), 'secondary'),
    ];
  })(),
});

export const paisleyMughal = defineMotif({
  id: 'paisley-mughal',
  name: 'Mughal paisley',
  category: 'paisley',
  tags: ['mughal', 'paisley', 'ornate', 'scalloped', 'look-06', 'royal', 'brocade'],
  size: [180, 240],
  defaultColors: { primary: '#c8203f', secondary: '#f2c457', accent: '#f6e2a8', ink: '#3a1810' },
  origin: 'A court paisley with a scalloped crimson rim and a flowering tree inside, as on the Sovereign Paisley coat.',
  shapes: (() => {
    const body = { x: 86, y: 122, height: 250 };
    const [hx, hy] = paisleyHeart(body);
    const scallops = sampleContour(paisley({ ...body, inset: -0.015 }), 46).map(({ x, y }) => circle(x, y, 6.4));
    const stem = [[hx - 6, hy + 70], [hx - 10, hy + 30], [hx - 2, hy - 10], [hx + 14, hy - 48], [hx + 34, hy - 80]];
    const sprigs = sampleContour(open(stem), 5, { from: 0.18, to: 0.82 }).flatMap(({ x, y }, i) => {
      const side = i % 2 ? 1 : -1;
      return [leaf({ x, y, length: 22, width: 10, angle: side * 62 + 20, bend: side * -0.1 })];
    });
    const flowers = [[hx + 30, hy - 78], [hx - 22, hy + 14], [hx + 22, hy - 8]];
    return [
      inked(scallops, 'primary', 0.7),
      inked(paisley(body), 'primary', 1.1),
      fill(dotsAlong(paisley({ ...body, inset: 0.05 }), 52, 1.6), 'accent'),
      inked(paisley({ ...body, inset: 0.1 }), 'accent', HAIR),
      inked(paisley({ ...body, inset: 0.15 }), 'secondary', HAIR),
      fill(stroke(stem, { width: 3.2, taper: 'end', minWidth: 0.35 }), 'primary'),
      inked(sprigs.map((l) => l.outline), 'primary', 0.6),
      ...flowers.flatMap(([x, y], i) => [
        inked(petalRing({ x, y, count: 6, length: i === 0 ? 15 : 12, width: i === 0 ? 9 : 7.5, tip: 'round', belly: 0.6 }), 'primary', 0.6),
        fill(circle(x, y, 3), 'accent'),
      ]),
      fill(dotsAlong(paisley({ ...body, inset: 0.24 }), 30, 1.1), 'primary'),
    ];
  })(),
});

export const paisleyDamask = defineMotif({
  id: 'paisley-damask',
  name: 'Damask buta',
  category: 'paisley',
  tags: ['damask', 'mirrored', 'paisley', 'ornament', 'jewel', 'kalga', 'archive-02', 'look-08', 'symmetric'],
  size: [180, 220],
  defaultColors: { primary: '#e8327a', secondary: '#2fb5a8', accent: '#2b5fd0', ink: '#2e1838' },
  origin: 'A jewelled kalga of mirrored paisley wings around a teal heart, under a lotus crown with feathered fronds: the damask of Print Archive 02 and Nocturne Drape.',
  shapes: (() => {
    // Wings hang body-up with their tips hooked out at the foot, so the kalga reads as a shield.
    const right = { x: 119, y: 124, height: 116, angle: 176, flip: true, plump: 1.04, hook: 1.3 };
    const both = (build) => [build((c) => c), build((c) => transform(c, mirrorX(90)))];
    const heart = mirrored([[90, 99, true], [99, 90], [111, 91], [118, 103], [114, 119], [103, 133], [90, 148, true]], 90);
    const frond = (t) => [
      t(stroke([[146, 158], [161, 140], [166, 118], [161, 100], ...spiralPoints(152, 101, { from: 8, to: 1.6, turns: 1.1, start: 90, dir: -1, steps: 12 })], { width: 4.2, taper: 'end', minWidth: 0.3 })),
      ...[[158, 146, 128], [165, 128, 100], [167, 111, 70], [161, 95, 36]].map(([x, y, a]) => t(petal({ x, y, length: 13, width: 7, angle: a, belly: 0.5 }))),
    ];
    const crown = [-34, 0, 34].map((a, i) => petal({ x: 90, y: 74, length: i === 1 ? 34 : 24, width: i === 1 ? 19 : 14, angle: a, belly: 0.55 }));
    const fleur = [180, 136, 224].map((a, i) => petal({ x: 90, y: 168, length: i === 0 ? 30 : 18, width: i === 0 ? 14 : 10, angle: a, belly: 0.5 }));
    return [
      fill(both(frond).flat(), 'accent'),
      ...both((t) => [
        inked(t(paisley(right)), 'primary', 1.1),
        fill(t(dotsAlong(paisley({ ...right, inset: 0.13 }), 16, 1.5)), 'secondary'),
        inked(t(paisley({ ...right, inset: 0.52 })), 'accent', 0.9),
        fill(t(paisley({ ...right, inset: 0.72 })), 'secondary'),
        fill(t(circle(...paisleyHeart(right), 4.2)), 'primary'),
      ]).flat(),
      inked(stroke([[58, 66], [68, 83], [90, 91], [112, 83], [122, 66]], { width: 8, taper: 'both', minWidth: 0.25 }), 'secondary', 0.9),
      inked(heart, 'secondary', 1.2),
      line(scale(heart, 0.78, 0.78, 90, 118), 'accent', 1.1),
      inked(petalRing({ x: 90, y: 118, count: 5, length: 11, width: 7.4, tip: 'round' }), 'primary', 0.8),
      fill(circle(90, 118, 3.4), 'accent'),
      inked(crown, 'primary', 0.9),
      fill([-34, 0, 34].map((a, i) => petal({ x: 90, y: 74, length: i === 1 ? 22 : 14, width: 7, angle: a })), 'secondary'),
      fill(circle(90, 58, 4.6), 'ink'),
      inked(petal({ x: 90, y: 38, length: 13, width: 8, angle: 0 }), 'accent', 0.8),
      inked(fleur, 'accent', 0.9),
      fill(circle(90, 170, 4.6), 'primary'),
      fill(dotsOnCircle(90, 118, 21, 6, 1.6, 30), 'primary'),
    ];
  })(),
});
