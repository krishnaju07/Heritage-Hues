/*
 * Lehenga — floor-length kalidar skirt of flared gores (kalis) on a waistband,
 * with latkan ties, worn with a cropped short-sleeved choli tied at the back.
 * Original design after Look 09 "Ochre Reverie": madder maroon and natural
 * ochre in a leaf-motif co-ord, alternate kalis in the inverse colourway.
 */
import {
  band,
  dart,
  defineGarment,
  flare,
  line,
  region,
  ridge,
  tie,
  valley,
} from './_build/define.js';
import { border, borderMotif, dyed, print } from './_build/defaults.js';
import {
  closedPath,
  compound,
  edge,
  mirror,
  mirrorPath,
  openPath,
  part,
  reverse,
  shift,
  symmetric,
  symmetricRing,
} from './_build/path.js';
import { buildSleeve } from './_build/sleeve.js';

/* Choli (screen-left half, form coordinates). */
const shoulder = edge('540 124, 488 140, 434 160');
const armhole = edge('434 160, 438 228, 446 300');
const side = edge('446 300, 452 350, 456 396');
const sleeve = buildSleeve({
  armhole,
  cap: [
    [404, 200],
    [372, 248],
  ],
  stations: [
    [392, 300, 100],
    [378, 348, 94],
  ],
});
const sleeves = compound(sleeve.path, mirrorPath(sleeve.path));
const sleeveBands = [
  band('sleeve-border', sleeve.hemPath, 'left', ['choli-sleeves']),
  band('sleeve-border', mirrorPath(sleeve.hemPath), 'left', ['choli-sleeves']),
];

/* Skirt: waistband, flared gores and a fluted hem. */
const waistTopHalf = edge('476 462, 540 466, 600 467 @0');
const waistMidHalf = edge('477 481, 540 485, 600 486.5 @0');
const waistSide = edge('476 462, 478 500');
const waistBottomHalf = edge('478 500, 500 502, 534 504.2, 576 505.8, 600 506 @0');
const waistBottom = symmetric(waistBottomHalf);
const skirtSide = edge('478 500, 462 590, 420 760, 340 1000, 256 1200, 170 1368');
const hemHalf = edge(
  '170 1368, 220 1381.3, 270 1371.9, 325 1390.2, 380 1379.7, 450 1397.1, 520 1385.2, 600 1400 @0',
);
const hem = symmetric(hemHalf);
const seams = [
  edge('500 502, 377 937, 270 1371.9'),
  edge('534 504.2, 452 942, 380 1379.7'),
  edge('576 505.8, 546 945.5, 520 1385.2'),
];
const [outerSeam, middleSeam, innerSeam] = seams;
const outerKali = closedPath(
  part(waistBottom, 0, 1),
  outerSeam,
  part(hem, 2, 0),
  reverse(skirtSide),
);
const innerKali = closedPath(
  part(waistBottom, 2, 3),
  innerSeam,
  part(hem, 6, 4),
  reverse(middleSeam),
);
const skirt = closedPath(waistBottom, reverse(mirror(skirtSide)), reverse(hem), reverse(skirtSide));
const waistband = symmetricRing([reverse(waistTopHalf), waistSide, waistBottomHalf]);
const flareWarp = flare([600, 126], 0.7);
const skirtRegions = [
  region('skirt', skirt, { warp: flareWarp }),
  region(
    'kali-panels',
    compound(outerKali, innerKali, mirrorPath(innerKali), mirrorPath(outerKali)),
    { warp: flareWarp },
  ),
  region('waistband', waistband),
];
const skirtBands = [
  band('hem-border', openPath(hem), 'left', ['skirt', 'kali-panels']),
  band('waist-border', openPath(symmetric(waistMidHalf)), 'center', ['waistband']),
  ...seams.flatMap((s) => [
    band('kali-border', openPath(s), 'center', ['skirt', 'kali-panels']),
    band('kali-border', mirrorPath(openPath(s)), 'center', ['skirt', 'kali-panels']),
  ]),
];
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const panelRidges = [
  [skirtSide, outerSeam],
  [outerSeam, middleSeam],
  [middleSeam, innerSeam],
].map(([a, b]) =>
  ridge(
    openPath([mid(a[0], b[0]), mid(a[1], b[1]), mid(a[a.length - 1], b[b.length - 1])]),
    0.45,
    40,
  ),
);
const skirtFolds = [
  ...seams.map((s) => valley(openPath(shift(s, -2, 6)), 0.55, 30)),
  ...panelRidges,
  ridge(openPath(edge('600 508, 600 960, 600 1398')), 0.4, 46),
  ...[488, 516, 552, 588].map((x) =>
    valley(
      openPath([
        [x, 507],
        [x - 3, 560],
      ]),
      0.35,
      10,
    ),
  ),
];
const mirrorFold = (f) => ({ ...f, path: mirrorPath(f.path) });
const skirtLines = [
  line(openPath(waistBottom)),
  ...seams.flatMap((s) => [line(openPath(s)), line(mirrorPath(openPath(s)))]),
];
const latkans = [
  tie(openPath(edge('484 496, 480 560, 474 640'))),
  tie(openPath(edge('488 496, 494 560, 496 618'))),
  line('M 474 640 C 464 654 465 680 474 694 C 483 680 484 654 474 640 Z'),
  line('M 496 618 C 486 632 487 656 496 670 C 505 656 506 632 496 618 Z'),
];
const skirtSilhouette = symmetricRing([
  reverse(waistTopHalf),
  waistSide,
  skirtSide,
  part(hem, 0, 7),
]);
const silhouetteWith = (neck, choliHem) =>
  compound(
    symmetricRing([
      reverse(neck),
      shoulder,
      sleeve.outer,
      sleeve.hem,
      sleeve.inner,
      side,
      choliHem,
    ]),
    skirtSilhouette,
  );

/* Front. */
const neckHalf = edge('540 124, 546 190, 572 232, 600 244 @0');
const choliHemHalf = edge('456 396, 540 404, 600 412 @0');
const front = {
  silhouette: silhouetteWith(neckHalf, choliHemHalf),
  regions: [
    ...skirtRegions,
    region('choli', symmetricRing([reverse(neckHalf), shoulder, armhole, side, choliHemHalf])),
    region('choli-sleeves', sleeves, { grain: 0 }),
  ],
  borders: [...skirtBands, ...sleeveBands],
  folds: [
    ...skirtFolds,
    ...skirtFolds.map(mirrorFold),
    valley(openPath(edge('466 330, 494 352, 524 360')), 0.3, 18),
    valley(mirrorPath(openPath(edge('466 330, 494 352, 524 360'))), 0.3, 18),
  ],
  seams: [
    openPath(shift(symmetric(choliHemHalf), 0, -8)),
    openPath(shift(sleeve.hem, 0, -8)),
    mirrorPath(openPath(shift(sleeve.hem, 0, -8))),
  ],
  details: [
    line(openPath(armhole)),
    line(mirrorPath(openPath(armhole))),
    line(openPath(edge('458 352, 500 368, 548 372, 590 362'))),
    line(mirrorPath(openPath(edge('458 352, 500 368, 548 372, 590 362')))),
    dart('M 520 404 L 522 370'),
    dart(mirrorPath('M 520 404 L 522 370')),
    line('M 600 244 L 600 412'),
    ...skirtLines,
    ...latkans,
  ],
};

/* Back: deep back neckline tied with tasselled doris. */
const backNeckHalf = edge('540 124, 548 220, 572 288, 600 300 @0');
const choliBackHemHalf = edge('456 396, 530 400, 600 402 @0');
const doris = [
  tie(openPath(edge('584 296, 594 326, 600 350'))),
  tie(openPath(edge('616 296, 606 326, 600 350'))),
  tie(openPath(edge('600 350, 593 400, 589 444'))),
  tie(openPath(edge('600 350, 608 396, 613 432'))),
  line('M 589 444 C 580 456 581 478 589 490 C 597 478 598 456 589 444 Z'),
  line('M 613 432 C 604 444 605 466 613 478 C 621 466 622 444 613 432 Z'),
];
const back = {
  silhouette: silhouetteWith(backNeckHalf, choliBackHemHalf),
  regions: [
    ...skirtRegions,
    region(
      'choli',
      symmetricRing([reverse(backNeckHalf), shoulder, armhole, side, choliBackHemHalf]),
    ),
    region('choli-sleeves', sleeves),
  ],
  borders: [...skirtBands, ...sleeveBands],
  folds: [...skirtFolds, ...skirtFolds.map(mirrorFold)],
  seams: [openPath(shift(symmetric(choliBackHemHalf), 0, -8))],
  details: [line(openPath(armhole)), line(mirrorPath(openPath(armhole))), ...skirtLines, ...doris],
};

const MAROON = '#7a1f22';
const OCHRE = '#e0a12d';

export const lehenga = defineGarment({
  id: 'lehenga',
  name: 'Kalidar lehenga',
  category: 'Sets',
  description:
    'Flared kalidar lehenga on a waistband with latkan ties, and a cropped choli tied at the back.',
  regions: [
    { id: 'skirt', label: 'Skirt', group: 'body' },
    { id: 'kali-panels', label: 'Kali panels', group: 'body' },
    { id: 'waistband', label: 'Waistband', group: 'trims' },
    { id: 'choli', label: 'Choli', group: 'body' },
    { id: 'choli-sleeves', label: 'Choli sleeves', group: 'sleeves' },
  ],
  borders: [
    { id: 'hem-border', label: 'Hem border' },
    { id: 'waist-border', label: 'Waist border' },
    { id: 'sleeve-border', label: 'Sleeve border' },
    { id: 'kali-border', label: 'Kali seam trim' },
  ],
  views: { front, back },
  defaults: {
    palette: [MAROON, OCHRE, '#4a1214', '#f3cf7a', '#2f5d3a', '#c8273d', '#f4efe6'],
    regions: {
      skirt: dyed(MAROON, [
        print('kalamkari-mango-leaf', {
          size: 58,
          spacingX: 30,
          spacingY: 26,
          colors: { primary: OCHRE, secondary: '#f3cf7a', accent: OCHRE, ink: '#4a1214' },
        }),
      ]),
      'kali-panels': dyed(OCHRE, [
        print('kalamkari-mango-leaf', {
          size: 58,
          spacingX: 30,
          spacingY: 26,
          colors: { primary: MAROON, secondary: '#4a1214', accent: MAROON, ink: '#4a1214' },
        }),
      ]),
      waistband: dyed(MAROON),
      choli: dyed(MAROON, [
        print('kalamkari-mango-leaf', {
          size: 40,
          spacingX: 22,
          spacingY: 18,
          colors: { primary: OCHRE, secondary: '#f3cf7a', accent: OCHRE, ink: '#4a1214' },
        }),
      ]),
      'choli-sleeves': dyed(MAROON, [
        print('kalamkari-mango-leaf', {
          size: 40,
          spacingX: 22,
          spacingY: 18,
          colors: { primary: OCHRE, secondary: '#f3cf7a', accent: OCHRE, ink: '#4a1214' },
        }),
      ]),
    },
    borders: {
      'hem-border': border({
        width: 70,
        background: '#4a1214',
        line: OCHRE,
        layers: [
          borderMotif('kalamkari-flowering-vine', {
            size: 0.8,
            spacing: 10,
            colors: { primary: OCHRE, secondary: '#c8273d', accent: '#f3cf7a', ink: '#2f5d3a' },
          }),
        ],
      }),
      'waist-border': border({
        width: 26,
        layers: [
          borderMotif('ajrakh-kangura', {
            size: 0.8,
            colors: { primary: OCHRE, secondary: '#4a1214' },
          }),
        ],
      }),
      'kali-border': border({
        width: 12,
        background: '#c9a24a',
        layers: [
          borderMotif('geometric-dot', { size: 0.4, spacing: 5, colors: { primary: '#fff4cf' } }),
        ],
      }),
      'sleeve-border': border({ width: 22, background: '#4a1214', line: OCHRE, lineWidth: 1.5 }),
    },
    fabric: { textureId: 'cotton', intensity: 0.5 },
  },
});
