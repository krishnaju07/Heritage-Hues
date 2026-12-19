/* Kalamkari figures: kalash, elephant and the twin-peacock cartouche of Print Archive 07. */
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
  mirrorX,
  mirrored,
  petal,
  polygon,
  sampleContour,
  scale,
  smooth,
  stroke,
  transform,
} from '../_build/index.js';
import { FINE, PEN, bloom, curlContour, penLine } from './parts.js';

const open = (points) => smooth(points, { closed: false });

/** Column-like elephant leg, slightly waisted, with a rounded foot. */
function legShape(x0, y0, x1, y1, w) {
  const h = w / 2;
  return smooth([
    [x0 - h, y0, true], [x0 + h, y0, true], [x0 + h * 0.86, (y0 + y1) / 2], [x1 + h * 1.04, y1 - 4], [x1 + h * 0.8, y1, true],
    [x1 - h * 0.8, y1, true], [x1 - h * 1.04, y1 - 4], [x0 - h * 0.86, (y0 + y1) / 2],
  ]);
}

export const kalamkariKalash = defineMotif({
  id: 'kalamkari-kalash',
  name: 'Kalash',
  category: 'kalamkari',
  tags: ['kalash', 'purna kumbha', 'pot', 'vessel', 'mango leaves', 'auspicious', 'coconut'],
  size: [180, 240],
  defaultColors: DYES.kalamkari,
  origin: 'The purna kumbha, a brimming pot crowned with mango leaves and coconut, opens every auspicious cloth.',
  shapes: (() => {
    const pot = mirrored(
      [[90, 95], [109, 97, true], [111, 108], [130, 117], [150, 135], [158, 159], [150, 184], [128, 202], [112, 208], [110, 216, true], [121, 226, true], [121, 233, true], [90, 233, true]],
      90,
    );
    const rim = mirrored([[90, 84], [115, 86, true], [117, 97, true], [90, 98, true]], 90);
    const leaves = [-62, -32, 0, 32, 62].map((a) => leaf({ x: 90, y: 90, length: 54, width: 19, angle: a, bend: a / 400 }));
    return [
      ...leaves.flatMap((l) => [inked(l.outline, 'secondary', PEN), line([l.midrib, ...l.veins(3, 0.7)], 'ink', FINE)]),
      inked(ellipse(90, 56, 21, 26), 'primary', PEN),
      line([open([[74, 46], [90, 54], [106, 46]]), open([[72, 60], [90, 66], [108, 60]]), open([[90, 30], [86, 56], [90, 82]])], 'ink', FINE),
      penLine([[90, 31], [84, 20], [80, 12]], 2.4),
      penLine([[90, 31], [91, 18], [94, 9]], 2.4),
      penLine([[90, 31], [98, 22], [104, 16]], 2.4),
      inked(pot, 'accent', PEN),
      inked(rim, 'primary', PEN),
      fill(dotsOnLine([70, 91], [110, 91], 7, 1.6), 'accent'),
      line([open([[44, 128], [90, 138], [136, 128]]), open([[36, 142], [90, 152], [144, 142]])], 'ink', FINE),
      fill(dotsAlong(open([[40, 135], [90, 145], [140, 135]]), 15, 1.6), 'primary'),
      ...bloom(90, 174, 22, { petals: 8, tip: 'sharp' }),
      line([open([[48, 194], [90, 204], [132, 194]])], 'ink', FINE),
      fill(dotsOnLine([60, 221], [120, 221], 7, 1.5), 'ink'),
    ];
  })(),
});

export const kalamkariElephant = defineMotif({
  id: 'kalamkari-elephant',
  name: 'Elephant',
  category: 'kalamkari',
  tags: ['elephant', 'gaja', 'airavata', 'caparison', 'procession', 'royal'],
  size: [260, 200],
  defaultColors: DYES.kalamkari,
  origin: 'Caparisoned elephants (gaja) lead the processions painted on Kalahasti and Machilipatnam cloths.',
  shapes: (() => {
    const legs = [
      [88, 128, 90, 184, 20],
      [152, 128, 153, 184, 20],
      [64, 122, 62, 188, 26],
      [178, 120, 180, 188, 26],
    ];
    const body = smooth([
      [40, 72], [58, 46], [92, 31], [132, 29], [168, 35], [194, 43], [210, 58], [214, 80], [206, 104], [190, 113], [178, 130], [172, 150], [70, 154], [46, 132], [38, 102],
    ]);
    const trunkLine = [[206, 82], [215, 118], [209, 152], [220, 175], [237, 168], [236, 155]];
    const trunk = stroke(trunkLine, { width: 24, taper: 'end', minWidth: 0.26, samples: 40 });
    const wrinkles = sampleContour(smooth(trunkLine, { closed: false }), 12, { from: 0.2, to: 0.62 }).map(({ x, y, angle }) => {
      const a = ((angle + 90) * Math.PI) / 180;
      const h = 7 - (y - 100) * 0.03;
      return open([[x - Math.cos(a) * h, y - Math.sin(a) * h], [x + Math.cos(a) * h * 0.2, y + Math.sin(a) * h * 0.2]]);
    });
    const ear = smooth([[168, 52], [186, 49], [197, 63], [197, 90], [187, 111], [170, 116], [160, 100], [159, 72]]);
    const cloth = smooth([[66, 44], [110, 32], [150, 35], [158, 60], [156, 112], [130, 124], [100, 126], [72, 118], [58, 94]]);
    const centre = [108, 80];
    return [
      penLine([[41, 74], [34, 96], [30, 116]], 2.6, 'none'),
      inked(petal({ x: 30, y: 114, length: 16, width: 8, angle: 188 }), 'ink', FINE),
      ...legs.slice(0, 2).map((l) => inked(legShape(...l), 'secondary', PEN)),
      inked(body, 'secondary', PEN),
      ...legs.slice(2).map((l) => inked(legShape(...l), 'secondary', PEN)),
      line(
        legs.flatMap(([, , x1, y1, w]) => [-0.25, 0.05, 0.35].map((t) => open([[x1 + w * t - 3, y1 - 2], [x1 + w * t, y1 - 6], [x1 + w * t + 3, y1 - 2]]))),
        'accent',
        1.4,
      ),
      inked(trunk, 'secondary', PEN),
      line(wrinkles, 'ink', FINE),
      inked(stroke([[200, 104], [214, 116], [230, 116]], { width: 7, taper: 'end', minWidth: 0.3 }), 'accent', FINE),
      inked(ear, 'secondary', PEN),
      line(scale(ear, 0.78, 0.8, 178, 82), 'ink', FINE),
      fill(dotsAlong(scale(ear, 0.9, 0.9, 178, 82), 18, 1.3), 'accent'),
      inked(cloth, 'primary', PEN),
      line(scale(cloth, 0.86, 0.84, ...centre), 'accent', 1.6),
      fill(dotsAlong(scale(cloth, 0.93, 0.92, ...centre), 34, 1.6), 'accent'),
      ...[[92, 62], [124, 62], [108, 88], [86, 98], [132, 98]].flatMap(([x, y]) => bloom(x, y, 9, { petals: 6, colour: 'accent', heart: 'secondary' })),
      ...[78, 94, 110, 126, 142].map((x, i) => inked(ellipse(x, 126 + (i % 2 ? 2 : 0), 3.4, 6), 'accent', FINE)),
      inked(polygon([[204, 46], [212, 56], [204, 66], [196, 56]]), 'accent', FINE),
      fill(dotsOnLine([160, 40], [198, 50], 6, 1.6), 'accent'),
      inked(ellipse(199, 72, 5, 3, -10), 'accent', FINE),
      fill(circle(199.6, 72, 1.8), 'ink'),
    ];
  })(),
});

/**
 * One peacock of the cartouche pair (left, facing right). `t` transforms every contour, so the
 * right-hand bird is the exact mirror image.
 */
function cartoucheBird(t) {
  const neck = stroke([[90, 58], [80, 76], [72, 94], [70, 108]], { width: 15, taper: 'start', minWidth: 0.5, samples: 40 });
  const head = smooth([[86, 50], [94, 47], [100, 52], [98, 59], [90, 62], [84, 58]]);
  const body = smooth([[62, 100], [80, 98], [94, 110], [96, 128], [86, 144], [66, 148], [50, 138], [46, 118]]);
  const wing = smooth([[58, 108], [76, 106], [88, 118], [86, 134], [70, 142], [54, 134], [52, 120]]);
  const train = stroke(
    [[54, 140], [42, 160], [40, 184], [52, 204], [74, 214], [94, 208]],
    { width: 30, taper: 'end', minWidth: 0.2, samples: 56 },
  );
  const eyes = [[45, 164, 20], [45, 186, 0], [58, 204, -40], [77, 209, -70]];
  return [
    line(t(circle(74, 168, 40)), 'accent', 1.6),
    inked(t(train), 'secondary', PEN),
    ...eyes.flatMap(([x, y, a]) => [
      inked(t(ellipse(x, y, 7, 5, a)), 'primary', FINE),
      fill(t(ellipse(x, y, 3.6, 2.4, a)), 'accent'),
    ]),
    fill(t(curlContour(96, 200, { r: 9, turns: 1.4, start: 0, dir: 1, width: 2.4 })), 'accent'),
    inked(t(neck), 'primary', PEN),
    inked(t(body), 'primary', PEN),
    inked(t(wing), 'secondary', PEN),
    line(t([open([[58, 118], [72, 115], [84, 122]]), open([[56, 128], [70, 126], [82, 132]])]), 'primary', 1.2),
    fill(t(dotsAlong(open([[86, 66], [78, 82], [74, 98]]), 5, 1.4)), 'secondary'),
    inked(t(head), 'primary', PEN),
    inked(t(polygon([[99, 53], [108, 56], [99, 58]])), 'accent', FINE),
    fill(t(circle(93, 53, 1.8)), 'ink'),
    line(t([open([[88, 48], [84, 38], [82, 30]]), open([[91, 47], [91, 36], [92, 28]]), open([[94, 48], [98, 39], [101, 32]])]), 'accent', 1.2),
    fill(t([[82, 28], [92, 26], [101, 30]].map(([x, y]) => circle(x, y, 2.6))), 'accent'),
  ];
}

export const kalamkariPeacockCartouche = defineMotif({
  id: 'kalamkari-peacock-cartouche',
  name: 'Peacock cartouche',
  category: 'kalamkari',
  tags: ['peacock', 'cartouche', 'pair', 'medallion', 'archive-07', 'botanical'],
  size: [220, 260],
  defaultColors: { primary: '#f2c81e', secondary: '#7b3fa0', accent: '#d4204f', ink: '#0d0d0d' },
  origin: 'Facing peacocks in a cusped black cartouche: the statement motif of Print Archive 07 and Look 03.',
  shapes: (() => {
    const cartouche = mirrored(
      [[110, 3, true], [119, 16], [135, 26], [159, 32], [185, 45], [203, 69], [211, 101], [206, 138], [192, 172], [170, 202], [145, 225], [124, 243], [110, 257, true]],
      110,
    );
    const mirror = mirrorX(110);
    return [
      fill(cartouche, 'ink'),
      line(scale(cartouche, 0.955, 0.965, 110, 130), 'primary', 0.9, { opacity: 0.55 }),
      ...cartoucheBird((c) => c),
      ...cartoucheBird((c) => transform(c, mirror)),
      inked(circle(110, 228, 13), 'accent', FINE),
      line(open([[103, 222], [107, 218], [113, 218]]), 'primary', 1.4),
      fill([-1, 1].map((side) => leaf({ x: 110, y: 216, length: 16, width: 7, angle: side * 40 }).outline), 'secondary'),
    ];
  })(),
});
