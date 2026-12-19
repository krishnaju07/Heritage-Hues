/*
 * Maxi dress — floor-length A-line dress with a high-neck lattice yoke, fitted
 * bodice, voluminous bishop sleeves gathered into deep cuffs, a statement belt
 * and a front slit. Original design after Look 04 "Crimson Lattice Maxi": cream
 * cotton-silk with madder paisley drops and a sheer crimson lattice yoke.
 */
import {
  band,
  button,
  defineGarment,
  flare,
  line,
  region,
  ridge,
  valley,
} from './_build/define.js';
import { border, borderMotif, dyed, print } from './_build/defaults.js';
import {
  closedPath,
  compound,
  edge,
  mirror,
  mirrorEdges,
  mirrorPath,
  offsetEdge,
  openPath,
  part,
  reverse,
  shift,
  symmetric,
  symmetricRing,
} from './_build/path.js';
import { buildSleeve, gatherFolds } from './_build/sleeve.js';

/* Shared construction (screen-left half, form coordinates). */
const shoulder = edge('538 120, 484 138, 430 158');
const armhole = edge('430 158, 434 200, 437 244, 444 302');
const bodiceSide = edge('444 302, 452 400, 455 456, 456 476');
const skirtSide = edge('456 476, 456 496, 448 600, 414 900, 366 1180, 334 1380');
const waistHalf = edge('456 476, 530 479, 600 480 @0');
const beltTopHalf = edge('455 456, 530 459, 600 460 @0');
const beltBottomHalf = edge('456 496, 530 499, 600 500 @0');
const hemHalf = edge('334 1380, 420 1388.7, 488 1393.2, 528 1394.8, 600 1396 @0');
const hem = symmetric(hemHalf);
const neckSide = edge('538 120, 543 84');
const belt = symmetricRing([
  reverse(beltTopHalf),
  part(bodiceSide, 2, 3),
  part(skirtSide, 0, 1),
  beltBottomHalf,
]);
const flareWarp = flare([600, 170], 0.45);

const sleeve = buildSleeve({
  armhole,
  cap: [
    [398, 196],
    [366, 252],
  ],
  stations: [
    [392, 322, 102],
    [364, 446, 126],
    [334, 552, 146],
    [324, 598, 112],
    [318, 626, 72],
    [310, 690, 72],
  ],
  cuff: 4,
});
const sleeveRegions = (screenLeftId, screenRightId) => [
  region(screenLeftId, sleeve.path, { grain: 14 }),
  region(screenRightId, mirrorPath(sleeve.path), { grain: -14 }),
];
const cuffs = compound(sleeve.cuffPath, mirrorPath(sleeve.cuffPath));
const cuffBands = [
  band('cuff-border', sleeve.hemPath, 'left', ['cuffs']),
  band('cuff-border', mirrorPath(sleeve.hemPath), 'left', ['cuffs']),
];
const sleeveFolds = [
  ...gatherFolds(sleeve, 4, { count: 5, length: 118, strength: 0.5 }),
  ...gatherFolds(sleeve, 1, { count: 3, length: 70, strength: 0.25 }),
];
const mirrorFold = (f) => ({ ...f, path: mirrorPath(f.path) });
const pairLines = (e) => [line(openPath(e)), line(openPath(mirror(e)))];
const skirtFolds = [
  valley(openPath(edge('512 500, 470 900, 430 1390')), 0.45, 40),
  ridge(openPath(edge('548 502, 528 900, 506 1394')), 0.35, 36),
  valley(openPath(edge('580 502, 576 900, 570 1395')), 0.3, 30),
];
const beltDetails = [
  line(openPath(symmetric(beltTopHalf))),
  line(openPath(symmetric(beltBottomHalf))),
  line(
    'M 598 452 C 582 452 574 466 574 478 C 574 492 582 506 598 506 L 602 506 C 618 506 626 492 626 478 C 626 466 618 452 602 452 Z',
  ),
  line(
    'M 600 462 C 590 462 585 470 585 478 C 585 488 590 496 600 496 C 610 496 615 488 615 478 C 615 470 610 462 600 462 Z',
  ),
  line('M 615 478 L 638 478'),
];

/* Front: yoke with a high neck, slit on the wearer's left. */
const yokeTopHalf = edge('543 84, 572 102, 600 108 @0');
const backArcHalf = edge('600 78 @180, 572 80, 543 84');
const yokeEdgeHalf = edge('437 244, 480 270, 530 282, 572 300, 600 332');
const frontNeck = edge('600 176 @180, 570 171, 548 152, 538 120');
const slitLeft = edge('692 930, 682 1160, 672 1394.8');
const slitRight = edge('712 1393.2, 702 1160, 692 930');
const skirt = closedPath(
  symmetric(waistHalf),
  reverse(mirror(skirtSide)),
  part(hem, 8, 6),
  slitRight,
  slitLeft,
  part(hem, 5, 0),
  reverse(skirtSide),
);
const yokeEdgePath = openPath(yokeEdgeHalf, mirror(yokeEdgeHalf));
const frontOutline = [
  backArcHalf,
  reverse(neckSide),
  shoulder,
  sleeve.outer,
  sleeve.hem,
  sleeve.inner,
  bodiceSide,
  skirtSide,
];

const front = {
  silhouette: closedPath(
    ...frontOutline,
    part(hem, 0, 5),
    reverse(slitLeft),
    reverse(slitRight),
    part(hem, 6, 8),
    ...mirrorEdges(frontOutline),
  ),
  regions: [
    region(
      'bodice',
      symmetricRing([frontNeck, shoulder, armhole, part(bodiceSide, 0, 3), waistHalf]),
    ),
    region('skirt', skirt, { warp: flareWarp }),
    ...sleeveRegions('right-sleeve', 'left-sleeve'),
    region('cuffs', cuffs),
    region(
      'yoke',
      compound(
        symmetricRing([backArcHalf, yokeTopHalf]),
        symmetricRing([
          reverse(yokeTopHalf),
          reverse(neckSide),
          shoulder,
          part(armhole, 0, 2),
          yokeEdgeHalf,
        ]),
      ),
    ),
    region('belt', belt),
  ],
  borders: [
    band('hem-border', openPath(part(hem, 0, 5)), 'left', ['skirt']),
    band('hem-border', openPath(part(hem, 6, 8)), 'left', ['skirt']),
    band('yoke-border', yokeEdgePath, 'left', ['yoke']),
    ...cuffBands,
    band('slit-border', openPath(reverse(slitLeft), reverse(slitRight)), 'left', ['skirt']),
  ],
  folds: [
    ...sleeveFolds,
    ...sleeveFolds.map(mirrorFold),
    ...skirtFolds,
    ...skirtFolds.slice(0, 2).map(mirrorFold),
    valley(openPath(edge('640 504, 668 760, 690 925')), 0.3, 30),
    valley(openPath(edge('470 330, 500 360, 532 368')), 0.3, 20),
    valley(mirrorPath(openPath(edge('470 330, 500 360, 532 368'))), 0.3, 20),
  ],
  seams: [
    openPath(offsetEdge(yokeEdgeHalf, -5)),
    mirrorPath(openPath(offsetEdge(yokeEdgeHalf, -5))),
    openPath(shift(part(hem, 0, 5), 0, -10)),
    openPath(shift(part(hem, 6, 8), 0, -10)),
    openPath(offsetEdge(sleeve.cuffLine, -6)),
    mirrorPath(openPath(offsetEdge(sleeve.cuffLine, -6))),
  ],
  details: [
    ...pairLines(part(armhole, 2, 3)),
    ...pairLines(sleeve.cuffLine),
    line(openPath(symmetric(waistHalf))),
    line(yokeEdgePath),
    line(openPath(symmetric(yokeTopHalf))),
    ...beltDetails,
    line('M 692 930 L 692 942'),
  ],
};

/* Back: high neck with a keyhole and button, centre zip. */
const backNeckTopHalf = edge('543 84, 572 90, 600 92 @0');
const backYokeEdgeHalf = edge('437 244, 520 268, 600 280 @0');
const backNeck = edge('600 134 @180, 566 131, 538 120');
const backHemHalf = edge('334 1380, 460 1392, 600 1396 @0');
const back = {
  silhouette: symmetricRing([
    reverse(backNeckTopHalf),
    reverse(neckSide),
    shoulder,
    sleeve.outer,
    sleeve.hem,
    sleeve.inner,
    bodiceSide,
    skirtSide,
    backHemHalf,
  ]),
  regions: [
    region(
      'bodice',
      symmetricRing([backNeck, shoulder, armhole, part(bodiceSide, 0, 3), waistHalf]),
    ),
    region('skirt', symmetricRing([reverse(waistHalf), skirtSide, backHemHalf]), {
      warp: flareWarp,
    }),
    ...sleeveRegions('left-sleeve', 'right-sleeve'),
    region('cuffs', cuffs),
    region(
      'yoke',
      symmetricRing([
        reverse(backNeckTopHalf),
        reverse(neckSide),
        shoulder,
        part(armhole, 0, 2),
        backYokeEdgeHalf,
      ]),
    ),
    region('belt', belt),
  ],
  borders: [
    band('hem-border', openPath(symmetric(backHemHalf)), 'left', ['skirt']),
    band('yoke-border', openPath(symmetric(backYokeEdgeHalf)), 'left', ['yoke']),
    ...cuffBands,
  ],
  folds: [
    ...sleeveFolds,
    ...sleeveFolds.map(mirrorFold),
    ...skirtFolds,
    ...skirtFolds.map(mirrorFold),
  ],
  seams: [
    openPath(shift(symmetric(backHemHalf), 0, -10)),
    openPath(offsetEdge(symmetric(backYokeEdgeHalf), 5)),
  ],
  details: [
    ...pairLines(part(armhole, 2, 3)),
    ...pairLines(sleeve.cuffLine),
    line(openPath(symmetric(waistHalf))),
    line(openPath(symmetric(backYokeEdgeHalf))),
    line('M 600 96 C 592 112 590 130 600 150 C 610 130 608 112 600 96 Z'),
    line('M 600 280 L 600 440'),
    button(600, 100, 5),
    ...beltDetails.slice(0, 2),
  ],
};

const CREAM = '#f3e2b3';
const CRIMSON = '#d0164f';
const SAFFRON = '#f08a1c';
const TEAL = '#2e8c86';

export const maxiDress = defineGarment({
  id: 'maxi-dress',
  name: 'Lattice maxi dress',
  category: 'Dresses',
  description:
    'Floor-length A-line dress with a high-neck lattice yoke, bishop sleeves, belt and front slit.',
  regions: [
    { id: 'bodice', label: 'Bodice', group: 'body' },
    { id: 'yoke', label: 'Lattice yoke', group: 'trims' },
    { id: 'skirt', label: 'Skirt', group: 'body' },
    { id: 'left-sleeve', label: 'Left sleeve', group: 'sleeves' },
    { id: 'right-sleeve', label: 'Right sleeve', group: 'sleeves' },
    { id: 'cuffs', label: 'Cuffs', group: 'sleeves' },
    { id: 'belt', label: 'Belt', group: 'trims' },
  ],
  borders: [
    { id: 'hem-border', label: 'Hem border' },
    { id: 'yoke-border', label: 'Yoke edge' },
    { id: 'cuff-border', label: 'Cuff border' },
    { id: 'slit-border', label: 'Slit border' },
  ],
  views: { front, back },
  defaults: {
    palette: [CREAM, CRIMSON, SAFFRON, TEAL, '#e9b52c', '#7a8f2a', '#f4efe6'],
    regions: {
      ...Object.fromEntries(
        ['bodice', 'skirt', 'left-sleeve', 'right-sleeve'].map((id) => [
          id,
          dyed(CREAM, [
            print('paisley-droplet', {
              repeat: 'half-drop',
              size: 70,
              spacingX: 44,
              spacingY: 36,
              colors: { primary: SAFFRON, secondary: CRIMSON, accent: TEAL, ink: '#7a8f2a' },
            }),
          ]),
        ]),
      ),
      cuffs: dyed(CREAM),
      yoke: dyed(
        CRIMSON,
        [
          print('ajrakh-jaal-lattice', {
            repeat: 'diamond',
            size: 44,
            spacingX: 0,
            spacingY: 0,
            colors: { primary: '#f4c9d6', secondary: CRIMSON, accent: '#9e0e3a', ink: '#9e0e3a' },
          }),
        ],
        { opacity: 0.92 },
      ),
      belt: dyed('#e0186c'),
    },
    borders: {
      'yoke-border': border({ width: 12, background: '#9e0e3a' }),
      'hem-border': border({
        visible: false,
        width: 50,
        line: CRIMSON,
        layers: [
          borderMotif('paisley-vine', {
            size: 0.8,
            colors: { primary: SAFFRON, secondary: CRIMSON },
          }),
        ],
      }),
      'cuff-border': border({
        visible: false,
        width: 28,
        layers: [borderMotif('ajrakh-dot-grid', { size: 0.6, colors: { primary: CRIMSON } })],
      }),
      'slit-border': border({ visible: false, width: 22, background: CRIMSON }),
    },
    fabric: { textureId: 'cotton', intensity: 0.45 },
  },
});
