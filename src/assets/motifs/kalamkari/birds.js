/* Kalamkari birds: peacock, parrot, bird on a flowering branch. */
import {
  DYES,
  circle,
  defineMotif,
  dotsAlong,
  ellipse,
  fill,
  inked,
  line,
  polygon,
  smooth,
  stroke,
} from '../_build/index.js';
import { FINE, PEN, bloom, bud, curl, leafShapes, penLine, stem } from './parts.js';

const open = (points) => smooth(points, { closed: false });

/** Tail feather: a stroke tapering to a point. */
const feather = (points, width) => stroke(points, { width, taper: 'end', minWidth: 0.3 });

/** Feather scallops: rows of small arcs across a wing. */
function scallops(rows) {
  return rows.flatMap(({ y, x0, x1, r, dy = 0 }) => {
    const n = Math.max(1, Math.round((x1 - x0) / (2 * r)));
    return Array.from({ length: n }, (_, i) => {
      const cx = x0 + r + i * 2 * r;
      const cy = y + (dy * i) / n;
      return open([[cx - r, cy], [cx - r * 0.6, cy + r * 0.8], [cx + r * 0.6, cy + r * 0.8], [cx + r, cy]]);
    });
  });
}

export const kalamkariPeacock = defineMotif({
  id: 'kalamkari-peacock',
  name: 'Peacock',
  category: 'kalamkari',
  tags: ['peacock', 'mayura', 'bird', 'feathers', 'train', 'royal'],
  size: [220, 240],
  defaultColors: { ...DYES.kalamkari, accent: '#d9a13b' },
  origin: 'Mayura, the mount of Kartikeya, struts through every Kalamkari garden with its train of eyes.',
  shapes: (() => {
    const train = smooth([
      [128, 124], [158, 106], [190, 104], [211, 120], [219, 150], [215, 182], [203, 208], [186, 228], [166, 238, true], [160, 214], [156, 188], [151, 163], [143, 141],
    ]);
    const eyes = [
      [178, 122, 70], [201, 144, 100], [205, 174, 110], [195, 202, 130], [178, 222, 150], [166, 146, 80], [175, 176, 100], [172, 204, 120],
    ];
    const featherLines = [
      [[146, 136], [170, 124], [190, 116]],
      [[150, 142], [180, 136], [204, 142]],
      [[152, 152], [184, 160], [210, 166]],
      [[154, 166], [182, 182], [206, 190]],
      [[156, 180], [176, 198], [192, 212]],
      [[158, 196], [168, 212], [176, 226]],
    ].map(open);
    const body = smooth([
      [90, 128], [110, 120], [132, 124], [148, 138], [154, 158], [146, 178], [128, 191], [106, 194], [90, 184], [82, 166], [84, 146],
    ]);
    const neck = smooth([
      [44, 64, true], [53, 55], [62, 47], [72, 45], [81, 51], [85, 63], [87, 80], [93, 100], [104, 120], [88, 134], [78, 116], [71, 97], [66, 81], [59, 72], [51, 69],
    ]);
    const wing = smooth([
      [104, 136], [126, 131], [146, 143], [151, 162], [139, 179], [118, 185], [103, 172], [99, 153],
    ]);
    return [
      inked(train, 'accent', PEN),
      line(featherLines, 'ink', FINE),
      ...eyes.flatMap(([x, y, a]) => [
        inked(ellipse(x, y, 9.5, 7, a), 'secondary', FINE),
        fill(ellipse(x, y, 5.2, 3.8, a), 'primary'),
        fill(circle(x, y, 1.8), 'ink'),
      ]),
      fill(dotsAlong(open([[162, 110], [190, 109], [207, 123], [214, 151], [210, 181], [199, 205], [184, 222], [168, 232]]), 22, 1.3), 'ink'),
      penLine([[112, 190], [109, 206], [106, 222]], 3, 'none'),
      penLine([[126, 192], [127, 208], [127, 224]], 3, 'none'),
      line([open([[98, 228], [106, 222], [114, 228]]), open([[119, 230], [127, 224], [135, 230]]), open([[106, 222], [105, 230]]), open([[127, 224], [127, 232]])], 'ink', 1.6),
      inked(neck, 'secondary', PEN),
      inked(body, 'secondary', PEN),
      fill(dotsAlong(open([[88, 150], [96, 172], [112, 186]]), 6, 1.6), 'accent'),
      line(open([[82, 128], [86, 124], [90, 129], [94, 125], [98, 130], [102, 126]]), 'accent', 1.4),
      inked(wing, 'primary', PEN),
      line(scallops([
        { y: 146, x0: 108, x1: 144, r: 6 },
        { y: 158, x0: 104, x1: 146, r: 6 },
        { y: 170, x0: 108, x1: 138, r: 6 },
      ]), 'ink', FINE),
      fill(dotsAlong(open([[66, 80], [74, 98], [86, 116]]), 6, 1.5), 'accent'),
      line([open([[69, 46], [62, 34], [58, 24]]), open([[71, 45], [69, 32], [69, 21]]), open([[74, 46], [77, 34], [81, 25]])], 'ink', 1.3),
      ...[[58, 22], [69, 19], [82, 23]].map(([x, y]) => inked(circle(x, y, 3.4), 'accent', FINE)),
      inked(polygon([[44, 64], [56, 59], [55, 67]]), 'accent', FINE),
      inked(circle(68, 56, 4.4), 'accent', FINE),
      fill(circle(68.6, 56, 2), 'ink'),
      line(open([[74, 52], [80, 56], [82, 62]]), 'accent', 1.4),
    ];
  })(),
});

export const kalamkariParrot = defineMotif({
  id: 'kalamkari-parrot',
  name: 'Parrot',
  category: 'kalamkari',
  tags: ['parrot', 'shuka', 'tota', 'bird', 'perched', 'branch'],
  size: [180, 220],
  defaultColors: { primary: '#4f7a3a', secondary: '#b23a2e', accent: '#d9a13b', ink: '#1d1714' },
  origin: 'The parrot (shuka), vehicle of Kamadeva, perches on Kalamkari branches as a sign of love.',
  shapes: (() => {
    const body = smooth([
      [102, 36], [121, 38], [133, 50], [132, 64], [126, 79], [121, 104], [113, 134], [101, 159], [86, 170], [74, 160], [72, 130], [77, 96], [84, 66], [90, 47],
    ]);
    const beak = smooth([[130, 45], [142, 48], [148, 60], [141, 74, true], [139, 64], [131, 60, true]]);
    const lower = smooth([[131, 62], [138, 66], [136, 72], [129, 70, true]]);
    const wing = smooth([
      [90, 74], [107, 84], [114, 110], [108, 139], [96, 162], [82, 166], [77, 132], [80, 100],
    ]);
    return [
      inked(feather([[78, 158], [62, 186], [44, 214]], 15), 'secondary', PEN),
      inked(feather([[86, 162], [76, 190], [66, 217]], 10), 'primary', PEN),
      stem([[6, 186], [60, 180], [118, 186], [174, 176]], 8, 'accent', 'both'),
      ...leafShapes({ x: 150, y: 180, length: 30, width: 13, angle: 58, bend: -0.1, veins: 3 }),
      ...leafShapes({ x: 30, y: 184, length: 26, width: 11, angle: -110, bend: 0.1, veins: 2 }),
      ...bud(160, 178, 22, 150),
      inked(body, 'primary', PEN),
      line(open([[127, 74], [116, 80], [100, 78], [88, 68]]), 'ink', 3.2),
      line(open([[127, 76], [116, 82], [100, 80], [88, 70]]), 'secondary', 1.2),
      inked(wing, 'accent', PEN),
      line(scallops([
        { y: 96, x0: 86, x1: 108, r: 5.5 },
        { y: 110, x0: 84, x1: 110, r: 6.5 },
        { y: 125, x0: 82, x1: 108, r: 6.5 },
      ]), 'ink', FINE),
      line([open([[86, 138], [92, 160]]), open([[94, 136], [96, 158]]), open([[102, 136], [100, 152]])], 'ink', FINE),
      fill(dotsAlong(open([[124, 88], [118, 112], [110, 138]]), 6, 1.5), 'ink'),
      inked(beak, 'secondary', PEN),
      inked(lower, 'secondary', FINE),
      inked(circle(116, 52, 5), 'accent', FINE),
      fill(circle(116.6, 52, 2.4), 'ink'),
      line([open([[96, 166], [100, 178], [96, 186]]), open([[106, 164], [110, 176], [106, 186]])], 'ink', 2.2),
    ];
  })(),
});

export const kalamkariBirdOnBranch = defineMotif({
  id: 'kalamkari-bird-on-branch',
  name: 'Bird on branch',
  category: 'kalamkari',
  tags: ['bird', 'bulbul', 'branch', 'flowers', 'garden', 'perched'],
  size: [220, 200],
  defaultColors: DYES.kalamkari,
  origin: 'A crested bulbul on a flowering bough, a recurring vignette between Kalamkari tree panels.',
  shapes: (() => {
    const body = smooth([
      [96, 91], [110, 93], [118, 101], [116, 112], [120, 128], [114, 144], [100, 152], [84, 150], [72, 140], [70, 124], [78, 107], [85, 97],
    ]);
    const wing = smooth([[86, 112], [104, 118], [110, 134], [98, 148], [80, 142], [75, 126]]);
    return [
      stem([[6, 176], [62, 156], [118, 160], [170, 146], [212, 118]], 8, 'accent', 'end'),
      stem([[150, 152], [168, 118], [184, 94]], 4.4, 'accent', 'end'),
      stem([[40, 166], [34, 140], [36, 118]], 3.6, 'accent', 'end'),
      ...leafShapes({ x: 92, y: 158, length: 32, width: 14, angle: 152, bend: 0.12, veins: 3 }),
      ...leafShapes({ x: 132, y: 156, length: 34, width: 14, angle: 118, bend: -0.1, veins: 3 }),
      ...leafShapes({ x: 176, y: 110, length: 28, width: 12, angle: -60, bend: 0.1, veins: 2 }),
      ...leafShapes({ x: 160, y: 136, length: 26, width: 11, angle: 64, bend: -0.1, veins: 2 }),
      ...leafShapes({ x: 36, y: 140, length: 24, width: 10, angle: -58, bend: 0.1, veins: 2 }),
      ...bloom(186, 84, 17, { petals: 6 }),
      ...bloom(36, 110, 14, { petals: 6, angle: 30 }),
      ...bud(200, 122, 20, 36),
      inked(feather([[80, 144], [58, 162], [36, 176]], 13), 'secondary', PEN),
      inked(body, 'accent', PEN),
      inked(ellipse(84, 150, 7, 4.5, -20), 'primary', FINE),
      fill(dotsAlong(open([[116, 118], [114, 132], [106, 144]]), 5, 1.5), 'ink'),
      inked(wing, 'primary', PEN),
      line(scallops([
        { y: 122, x0: 84, x1: 104, r: 5 },
        { y: 133, x0: 80, x1: 104, r: 6 },
      ]), 'ink', FINE),
      inked(polygon([[92, 95], [80, 78], [97, 91]]), 'secondary', FINE),
      inked(polygon([[117, 102], [131, 106], [117, 109]]), 'ink', FINE),
      inked(circle(106, 101, 3.6), 'accent', FINE),
      fill(circle(106.4, 101, 1.6), 'ink'),
      line([open([[94, 151], [96, 160]]), open([[104, 150], [106, 160]])], 'ink', 2),
      curl(132, 176, { r: 9, turns: 1.3, start: 0, dir: -1, width: 2.2 }),
    ];
  })(),
});
