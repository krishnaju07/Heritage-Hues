/*
 * Jacket — longline open-front coat with a stand collar, set-in sleeves, welt
 * pockets, a centre-back vent and its lining showing between the fronts.
 * Original design after Look 06 "Sovereign Paisley": golden silk brocade with a
 * tone-on-tone scroll, scattered pink florals and an ornate paisley front border.
 */
import { band, dart, defineGarment, line, region, ridge, valley } from './_build/define.js';
import { border, borderMotif, dyed, print } from './_build/defaults.js';
import {
  closedPath,
  compound,
  mirror,
  mirrorPath,
  offsetEdge,
  openPath,
  reverse,
  shift,
  symmetric,
  symmetricRing,
  edge,
} from './_build/path.js';
import { buildSleeve, elbowFolds, gatherFolds } from './_build/sleeve.js';

/* Shared construction (screen-left half, form coordinates). */
const shoulder = edge('538 120, 508 131, 468 144, 428 160');
const armhole = edge('428 160, 434 232, 442 316');
const side = edge('442 316, 450 470, 444 640, 430 900, 418 1180');
const collarSide = edge('538 120, 541 86');
const backNeck = edge('600 134 @180, 566 131, 538 120');

const sleeve = buildSleeve({
  armhole,
  cap: edge('394 200, 362 258'),
  stations: edge('386 334 @108, 360 454 @96, 338 568 @88, 324 676 @86'),
});
const sleeveRegions = (screenLeftId, screenRightId) => [
  region(screenLeftId, sleeve.path, { grain: 12 }),
  region(screenRightId, mirrorPath(sleeve.path), { grain: -12 }),
];
const cuffBands = [
  band('cuff-border', sleeve.hemPath, 'left', ['left-sleeve', 'right-sleeve']),
  band('cuff-border', mirrorPath(sleeve.hemPath), 'left', ['left-sleeve', 'right-sleeve']),
];
const sleeveFolds = [
  ...elbowFolds(sleeve, 1, 0.4),
  ...gatherFolds(sleeve, 3, { count: 3, length: 40, strength: 0.25 }),
];
const mirrorFold = (f) => ({ ...f, path: mirrorPath(f.path) });
const pairLines = (edge) => [line(openPath(edge)), line(openPath(mirror(edge)))];

/* Front: open fronts, stand collar, lining between. */
const frontNeck = edge('578 176, 560 164, 546 146, 538 120');
const collarTop = edge('541 86, 566 118, 582 148');
const collarFrontEnd = edge('582 148, 578 176');
const backArcHalf = edge('600 80 @180, 570 82, 541 86');
const innerNeckHalf = edge('582 148, 592 140, 600 138 @0');
const hemFront = edge('418 1180, 478 1186, 540 1188');
const frontEdge = edge('540 1188, 543 900, 548 600, 560 380, 572 240, 578 176');
const liningHemHalf = edge('540 1188, 570 1191, 600 1192 @0');
const frontPanel = closedPath(frontNeck, shoulder, armhole, side, hemFront, frontEdge);
const collarHalf = closedPath(frontNeck, collarSide, collarTop, collarFrontEnd);
const frontEdgeLine = openPath(reverse(frontEdge));
const welt = 'M 466 652 L 532 642';

const front = {
  silhouette: symmetricRing([
    backArcHalf,
    reverse(collarSide),
    shoulder,
    sleeve.outer,
    sleeve.hem,
    sleeve.inner,
    side,
    hemFront,
    liningHemHalf,
  ]),
  regions: [
    region(
      'lining',
      symmetricRing([reverse(innerNeckHalf), collarFrontEnd, reverse(frontEdge), liningHemHalf]),
      { shade: 0.4 },
    ),
    region('front-right', frontPanel),
    region('front-left', mirrorPath(frontPanel)),
    ...sleeveRegions('right-sleeve', 'left-sleeve'),
    region(
      'collar',
      compound(
        symmetricRing([backArcHalf, collarTop, innerNeckHalf]),
        collarHalf,
        mirrorPath(collarHalf),
      ),
    ),
  ],
  borders: [
    band('front-edge-border', frontEdgeLine, 'right', ['front-right']),
    band('front-edge-border', mirrorPath(frontEdgeLine), 'right', ['front-left']),
    band('hem-border', openPath(hemFront), 'left', ['front-right']),
    band('hem-border', mirrorPath(openPath(hemFront)), 'left', ['front-left']),
    ...cuffBands,
    band('collar-border', openPath(frontNeck), 'right', ['collar']),
    band('collar-border', mirrorPath(openPath(frontNeck)), 'right', ['collar']),
  ],
  folds: [
    ...sleeveFolds,
    ...sleeveFolds.map(mirrorFold),
    valley(openPath(edge('454 330, 482 350, 512 360')), 0.3, 22),
    valley(mirrorPath(openPath(edge('454 330, 482 350, 512 360'))), 0.3, 22),
    valley(openPath(edge('500 520, 492 820, 474 1180')), 0.35, 44),
    ridge(openPath(edge('528 600, 524 900, 514 1184')), 0.3, 34),
    valley(mirrorPath(openPath(edge('500 520, 492 820, 474 1180'))), 0.35, 44),
    ridge(mirrorPath(openPath(edge('528 600, 524 900, 514 1184'))), 0.3, 34),
    valley(openPath(edge('560 620, 556 900, 552 1186')), 0.3, 18),
    valley(mirrorPath(openPath(edge('560 620, 556 900, 552 1186'))), 0.3, 18),
  ],
  seams: [
    openPath(offsetEdge(reverse(frontEdge), -6)),
    mirrorPath(openPath(offsetEdge(reverse(frontEdge), -6))),
    openPath(shift(hemFront, 0, -9)),
    mirrorPath(openPath(shift(hemFront, 0, -9))),
    openPath(offsetEdge(collarTop, -5)),
    mirrorPath(openPath(offsetEdge(collarTop, -5))),
  ],
  details: [
    ...pairLines(armhole),
    ...pairLines(frontNeck),
    dart('M 520 380 L 526 470 L 522 560'),
    dart(mirrorPath('M 520 380 L 526 470 L 522 560')),
    line(welt),
    line(mirrorPath(welt)),
    line('M 431 1000 L 441 1000'),
    line(mirrorPath('M 431 1000 L 441 1000')),
  ],
};

/* Back: centre seam with a vent, stand collar. */
const backCollarTop = edge('541 86, 570 98, 600 100 @0');
const backHemHalf = edge('418 1180, 510 1188, 600 1190 @0');
const back = {
  silhouette: symmetricRing([
    reverse(backCollarTop),
    reverse(collarSide),
    shoulder,
    sleeve.outer,
    sleeve.hem,
    sleeve.inner,
    side,
    backHemHalf,
  ]),
  regions: [
    region('back-body', symmetricRing([backNeck, shoulder, armhole, side, backHemHalf])),
    ...sleeveRegions('left-sleeve', 'right-sleeve'),
    region('collar', symmetricRing([backNeck, collarSide, backCollarTop])),
  ],
  borders: [
    band('hem-border', openPath(symmetric(backHemHalf)), 'left', ['back-body']),
    ...cuffBands,
    band('collar-border', openPath(symmetric(reverse(backNeck))), 'left', ['collar']),
  ],
  folds: [
    ...sleeveFolds,
    ...sleeveFolds.map(mirrorFold),
    valley(openPath(edge('480 230, 516 300, 528 400')), 0.25, 30),
    valley(mirrorPath(openPath(edge('480 230, 516 300, 528 400'))), 0.25, 30),
    valley(openPath(edge('520 520, 510 860, 494 1186')), 0.35, 44),
    valley(mirrorPath(openPath(edge('520 520, 510 860, 494 1186'))), 0.35, 44),
    ridge(openPath(edge('560 700, 556 950, 552 1188')), 0.25, 30),
    ridge(mirrorPath(openPath(edge('560 700, 556 950, 552 1188'))), 0.25, 30),
  ],
  seams: [
    openPath(shift(symmetric(backHemHalf), 0, -9)),
    openPath(offsetEdge(symmetric(backCollarTop), 5)),
  ],
  details: [
    ...pairLines(armhole),
    line(openPath(symmetric(reverse(backNeck)))),
    line('M 600 134 L 600 1190'),
    line('M 611 900 L 611 1190'),
    line('M 600 892 L 611 900'),
  ],
};

const GOLD = '#efc226';
const DEEP_GOLD = '#d29a12';
const ROSE = '#d93a6b';
const LEAF = '#3f7d3a';

export const jacket = defineGarment({
  id: 'jacket',
  name: 'Longline coat',
  category: 'Outerwear',
  description: 'Open-front longline coat with a stand collar, welt pockets and a back vent.',
  regions: [
    { id: 'front-left', label: 'Left front', group: 'body' },
    { id: 'front-right', label: 'Right front', group: 'body' },
    { id: 'back-body', label: 'Back body', group: 'body' },
    { id: 'collar', label: 'Stand collar', group: 'trims' },
    { id: 'left-sleeve', label: 'Left sleeve', group: 'sleeves' },
    { id: 'right-sleeve', label: 'Right sleeve', group: 'sleeves' },
    { id: 'lining', label: 'Lining', group: 'trims' },
  ],
  borders: [
    { id: 'front-edge-border', label: 'Front edge border' },
    { id: 'hem-border', label: 'Hem border' },
    { id: 'cuff-border', label: 'Cuff border' },
    { id: 'collar-border', label: 'Collar border' },
  ],
  views: { front, back },
  defaults: {
    palette: [GOLD, DEEP_GOLD, ROSE, '#c8102e', LEAF, '#f6e7a8', '#1c1a17'],
    regions: {
      ...Object.fromEntries(
        ['front-left', 'front-right', 'back-body', 'left-sleeve', 'right-sleeve', 'collar'].map(
          (id) => [
            id,
            dyed(GOLD, [
              print('kalamkari-tendril-scroll', {
                repeat: 'half-drop',
                size: 130,
                spacingX: 0,
                spacingY: 0,
                opacity: 0.55,
                blend: 'multiply',
                colors: {
                  primary: DEEP_GOLD,
                  secondary: DEEP_GOLD,
                  accent: '#e2b21c',
                  ink: DEEP_GOLD,
                },
              }),
              print('floral-jasmine-spray', {
                repeat: 'scatter',
                size: 26,
                scatter: { seed: 11, density: 0.3, jitter: 0.8, randomRotation: true },
                colors: { primary: ROSE, secondary: ROSE, accent: '#f6e7a8', ink: '#a3204f' },
              }),
            ]),
          ],
        ),
      ),
      lining: dyed('#f0d27a'),
    },
    borders: {
      'front-edge-border': border({
        width: 76,
        layers: [
          borderMotif('paisley-mughal', {
            size: 0.95,
            spacing: 24,
            rotation: 90,
            colors: { primary: '#c8102e', secondary: GOLD, accent: LEAF, ink: '#7a1020' },
          }),
        ],
      }),
      'hem-border': border({
        width: 44,
        line: '#c8102e',
        layers: [
          borderMotif('kalamkari-flowering-vine', {
            size: 0.8,
            colors: { primary: LEAF, secondary: '#c8102e', accent: GOLD },
          }),
        ],
      }),
      'cuff-border': border({
        width: 30,
        line: '#c8102e',
        layers: [
          borderMotif('ajrakh-kangura', {
            size: 0.6,
            colors: { primary: '#c8102e', secondary: LEAF },
          }),
        ],
      }),
      'collar-border': border({
        visible: false,
        width: 20,
        layers: [
          borderMotif('geometric-dot', { size: 0.4, spacing: 5, colors: { primary: ROSE } }),
        ],
      }),
    },
    fabric: { textureId: 'brocade', intensity: 0.55 },
  },
});
