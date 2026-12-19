/*
 * Kurta — straight-cut knee-length kurta with a mandarin collar, a shaped
 * neckline panel, half placket, set-in long sleeves with cuffs and side slits.
 * Original design after Look 10 "Mehfil Bloom": black cotton with a cascade of
 * Kalamkari vines and an Ajrakh star across the chest, gold-embroidered cuffs.
 */
import { band, button, defineGarment, line, region, ridge, valley } from './_build/define.js';
import { border, borderMotif, dyed, print } from './_build/defaults.js';
import {
  compound,
  mirror,
  mirrorPath,
  offsetEdge,
  openPath,
  part,
  reverse,
  shift,
  symmetric,
  symmetricRing,
  edge,
} from './_build/path.js';
import { buildSleeve, elbowFolds, gatherFolds } from './_build/sleeve.js';

/* Shared construction (screen-left half, form coordinates). */
const frontNeck = edge('600 176 @180, 570 171, 548 152, 538 122');
const backNeck = edge('600 134 @180, 566 131, 538 122');
const shoulder = edge('538 122, 506 131, 468 145, 428 162');
const armhole = edge('428 162, 434 232, 440 318');
const side = edge('440 318, 447 470, 441 650, 432 905');
const hemHalf = edge('432 905, 514 910, 600 912 @0');
const hem = symmetric(hemHalf);

const sleeve = buildSleeve({
  armhole,
  cap: edge('394 200, 360 258'),
  stations: edge('388 330 @104, 360 450 @90, 336 560 @80, 322 618 @76, 314 664 @76'),
  cuff: 3,
});
const sleevePair = (leftId, rightId) => [
  region(leftId, sleeve.path, { grain: 13 }),
  region(rightId, mirrorPath(sleeve.path), { grain: -13 }),
];
const cuffs = compound(sleeve.cuffPath, mirrorPath(sleeve.cuffPath));
const cuffBands = () => [
  band('sleeve-border', sleeve.hemPath, 'left', ['cuffs', 'left-sleeve', 'right-sleeve']),
  band('sleeve-border', mirrorPath(sleeve.hemPath), 'left', [
    'cuffs',
    'left-sleeve',
    'right-sleeve',
  ]),
];
const sleeveLines = [armhole, mirror(armhole), sleeve.cuffLine, mirror(sleeve.cuffLine)].map((e) =>
  line(openPath(e)),
);
const sleeveFolds = [
  ...elbowFolds(sleeve, 1),
  ...gatherFolds(sleeve, 3, { count: 3, length: 46, strength: 0.3 }),
];
const mirrorFold = (f) => ({ ...f, path: mirrorPath(f.path) });
const hemStitch = openPath(shift(hem, 0, -12));
const silhouetteHalf = (collarTop) => [
  ...collarTop,
  shoulder,
  sleeve.outer,
  sleeve.hem,
  sleeve.inner,
  side,
  hemHalf,
];
const slitLines = [
  line(openPath(edge('437 760, 449 760'))),
  line(mirrorPath(openPath(edge('437 760, 449 760')))),
];
const slitStitch = [
  openPath(edge('443 766, 437 899')),
  mirrorPath(openPath(edge('443 766, 437 899'))),
];

/* Front. */
const collarSide = edge('538 122, 540 92');
const collarTop = edge('540 92, 562 124, 586 148, 600 156 @90');
const backArc = edge('600 88 @180, 568 89, 540 92');
const panelOuter = edge('506 131, 511 190, 540 240, 600 258 @0');
const front = {
  silhouette: symmetricRing(silhouetteHalf([backArc, reverse(collarSide)])),
  regions: [
    region('front-body', symmetricRing([frontNeck, shoulder, armhole, side, hemHalf])),
    ...sleevePair('right-sleeve', 'left-sleeve'),
    region('cuffs', cuffs, { grain: 0 }),
    region('neckline', symmetricRing([frontNeck, part(shoulder, 0, 1), panelOuter])),
    region('placket', 'M 581 166 L 581 470 L 619 470 L 619 166 Z'),
    region(
      'collar',
      compound(
        symmetricRing([backArc, collarTop]),
        symmetricRing([frontNeck, collarSide, collarTop]),
      ),
    ),
  ],
  borders: [
    band('bottom-border', openPath(hem), 'left', ['front-body']),
    band('neckline-border', openPath(symmetric(panelOuter)), 'left', ['neckline']),
    band('placket-border', 'M 600 170 L 600 470', 'center', ['placket', 'neckline', 'front-body']),
    ...cuffBands(),
  ],
  folds: [
    ...sleeveFolds,
    ...sleeveFolds.map(mirrorFold),
    valley(openPath(edge('452 336, 478 352, 508 360')), 0.35, 22),
    valley(mirrorPath(openPath(edge('452 336, 478 352, 508 360'))), 0.35, 22),
    valley(openPath(edge('512 520, 506 700, 494 902')), 0.3, 40),
    ridge(openPath(edge('540 560, 538 730, 532 906')), 0.25, 36),
    valley(mirrorPath(openPath(edge('512 520, 506 700, 494 902'))), 0.3, 40),
    ridge(mirrorPath(openPath(edge('540 560, 538 730, 532 906'))), 0.25, 36),
  ],
  seams: [
    hemStitch,
    openPath(offsetEdge(symmetric(panelOuter), 5)),
    openPath(offsetEdge(collarTop, -5)),
    mirrorPath(openPath(offsetEdge(collarTop, -5))),
    'M 585 172 L 585 466 L 615 466 L 615 172',
    ...slitStitch,
  ],
  details: [
    ...sleeveLines,
    line(openPath(symmetric(reverse(frontNeck)))),
    line(openPath(symmetric(panelOuter))),
    line('M 600 156 L 600 176'),
    ...slitLines,
    ...[204, 262, 320, 378, 436].map((y) => button(600, y, 6)),
  ],
};

/* Back. */
const backCollarTop = edge('540 92, 568 101, 600 104 @0');
const back = {
  silhouette: symmetricRing(silhouetteHalf([reverse(backCollarTop), reverse(collarSide)])),
  regions: [
    region('back-body', symmetricRing([backNeck, shoulder, armhole, side, hemHalf])),
    ...sleevePair('left-sleeve', 'right-sleeve'),
    region('cuffs', cuffs),
    region('collar', symmetricRing([backNeck, collarSide, backCollarTop])),
  ],
  borders: [band('bottom-border', openPath(hem), 'left', ['back-body']), ...cuffBands()],
  folds: [
    ...sleeveFolds,
    ...sleeveFolds.map(mirrorFold),
    valley(openPath(edge('480 230, 520 300, 530 380')), 0.25, 30),
    valley(mirrorPath(openPath(edge('480 230, 520 300, 530 380'))), 0.25, 30),
    valley(openPath(edge('530 540, 524 720, 512 904')), 0.3, 40),
    valley(mirrorPath(openPath(edge('530 540, 524 720, 512 904'))), 0.3, 40),
    ridge(openPath(edge('600 520, 600 912')), 0.2, 60),
  ],
  seams: [hemStitch, openPath(offsetEdge(symmetric(backCollarTop), -4)), ...slitStitch],
  details: [...sleeveLines, line(openPath(symmetric(reverse(backNeck)))), ...slitLines],
};

const INK = '#1d1a1b';
const GOLD = '#c9a24a';

export const kurta = defineGarment({
  id: 'kurta',
  name: 'Kurta',
  category: 'Tops',
  description:
    'Straight knee-length kurta with a mandarin collar, neckline panel, half placket and cuffs.',
  regions: [
    { id: 'front-body', label: 'Front body', group: 'body' },
    { id: 'back-body', label: 'Back body', group: 'body' },
    { id: 'neckline', label: 'Neckline panel', group: 'trims' },
    { id: 'collar', label: 'Mandarin collar', group: 'trims' },
    { id: 'placket', label: 'Placket', group: 'trims' },
    { id: 'left-sleeve', label: 'Left sleeve', group: 'sleeves' },
    { id: 'right-sleeve', label: 'Right sleeve', group: 'sleeves' },
    { id: 'cuffs', label: 'Cuffs', group: 'sleeves' },
  ],
  borders: [
    { id: 'bottom-border', label: 'Hem border' },
    { id: 'neckline-border', label: 'Neckline border' },
    { id: 'sleeve-border', label: 'Cuff border' },
    { id: 'placket-border', label: 'Placket border' },
  ],
  views: { front, back },
  defaults: {
    palette: [INK, '#d7262e', '#f2b705', '#1f5fc4', '#46a5e0', GOLD, '#f4efe6'],
    regions: {
      'front-body': dyed(INK, [
        print('kalamkari-flowering-vine', {
          repeat: 'single',
          size: 540,
          rotation: 68,
          single: { x: 0.36, y: 0.43 },
          colors: { primary: '#2f78d6', secondary: '#d7262e', accent: '#f2b705', ink: '#46a5e0' },
        }),
        print('ajrakh-eight-point-star', {
          repeat: 'single',
          size: 150,
          single: { x: 0.35, y: 0.37 },
          colors: { primary: '#f2b705', secondary: '#1f5fc4', accent: '#d7262e', ink: '#8a5a12' },
        }),
      ]),
      'back-body': dyed(INK),
      neckline: dyed(INK),
      collar: dyed(INK),
      placket: dyed(INK),
      'left-sleeve': dyed(INK),
      'right-sleeve': dyed(INK),
      cuffs: dyed(INK),
    },
    borders: {
      'sleeve-border': border({
        width: 40,
        line: GOLD,
        layers: [
          borderMotif('geometric-dot', {
            size: 0.34,
            spacing: 7,
            arrangement: 'mirror',
            colors: { primary: GOLD },
          }),
        ],
      }),
      'bottom-border': border({
        visible: false,
        width: 48,
        line: GOLD,
        layers: [
          borderMotif('kalamkari-tendril-scroll', {
            size: 0.7,
            colors: { primary: GOLD, secondary: '#d7262e' },
          }),
        ],
      }),
      'neckline-border': border({
        visible: false,
        width: 24,
        layers: [
          borderMotif('geometric-dot', { size: 0.4, spacing: 6, colors: { primary: GOLD } }),
        ],
      }),
      'placket-border': border({
        visible: false,
        width: 30,
        line: GOLD,
        layers: [
          borderMotif('floral-jasmine-spray', {
            size: 0.8,
            rotation: 90,
            colors: { primary: '#f2b705' },
          }),
        ],
      }),
    },
    fabric: { textureId: 'cotton', intensity: 0.55 },
  },
});
