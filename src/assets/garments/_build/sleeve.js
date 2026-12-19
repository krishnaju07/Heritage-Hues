/*
 * Sleeves on the screen-left side, built from stations along the arm's centre
 * line. The garment supplies the armhole edge it shares with the body, so the
 * sleeve and the bodice meet on exactly the same curve. Right-hand sleeves are
 * produced by mirroring the result (path.js `mirror` / `mirrorPath`).
 */
import { closedPath, openPath, part, reverse, withTangents } from './path.js';
import { ridge, valley } from './define.js';

const unit = (x, y) => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};

/** Centre, travel direction (down the arm) and inward normal at every station. */
function frameStations(stations) {
  return stations.map(([x, y, width], i) => {
    const prev = stations[Math.max(0, i - 1)];
    const next = stations[Math.min(stations.length - 1, i + 1)];
    const a = unit(next[0] - prev[0], next[1] - prev[1]);
    // Inward = left of travel down the arm (towards the body for a screen-left sleeve).
    const n = [a[1], -a[0]];
    const h = width / 2;
    return {
      c: [x, y],
      a,
      n,
      width,
      outer: [x - n[0] * h, y - n[1] * h],
      inner: [x + n[0] * h, y + n[1] * h],
    };
  });
}

/**
 * @typedef {object} Sleeve
 * @property {import('./path.js').Anchor[]} outer   shoulder point → outer hem corner (explicit tangents)
 * @property {import('./path.js').Anchor[]} inner   inner hem corner → underarm (explicit tangents)
 * @property {import('./path.js').Anchor[]} hem     outer hem corner → inner hem corner
 * @property {import('./path.js').Anchor[]|null} cuffLine  outer → inner, where the cuff joins the sleeve
 * @property {string} path      sleeve region (above the cuff when there is one)
 * @property {string|null} cuffPath  cuff region
 * @property {string} hemPath   open hem line, travelling outer → inner (band side 'left' = into the sleeve)
 * @property {Array<{ c: number[], a: number[], n: number[], width: number, outer: number[], inner: number[] }>} frames
 */

/**
 * Build a sleeve.
 * @param {object} options
 * @param {import('./path.js').Edge} options.armhole   shoulder point → underarm, shared with the bodice
 * @param {Array<[number, number, number]>} options.stations  [x, y, width] down the arm to the hem
 * @param {import('./path.js').Anchor[]} [options.cap]  outer-edge anchors between the shoulder point and station 0
 * @param {import('./path.js').Anchor[]} [options.pit]  inner-edge anchors between station 0 and the underarm
 * @param {number} [options.cuff]     station index where a cuff starts (the cuff runs to the hem)
 * @param {number} [options.hemDrop]  bows the hem along the arm (positive = towards the hand)
 * @returns {Sleeve}
 */
export function buildSleeve({ armhole, stations, cap = [], pit = [], cuff, hemDrop = 0 }) {
  if (!Array.isArray(stations) || stations.length < 2)
    throw new Error('buildSleeve: needs two stations');
  const frames = frameStations(stations);
  const last = frames[frames.length - 1];
  const shoulder = armhole[0];
  const underarm = armhole[armhole.length - 1];

  const outerRaw = [[shoulder[0], shoulder[1]], ...cap, ...frames.map((f) => f.outer)];
  const innerRaw = [
    ...[...frames].reverse().map((f) => f.inner),
    ...pit,
    [underarm[0], underarm[1]],
  ];
  const outer = withTangents(outerRaw);
  const inner = withTangents(innerRaw);
  const mid = [
    (last.outer[0] + last.inner[0]) / 2 + last.a[0] * hemDrop,
    (last.outer[1] + last.inner[1]) / 2 + last.a[1] * hemDrop,
  ];
  const hem = hemDrop ? [last.outer, mid, last.inner] : [last.outer, last.inner];
  const armholeUp = reverse(armhole);

  if (cuff === undefined) {
    return {
      outer,
      inner,
      hem,
      cuffLine: null,
      path: closedPath(outer, hem, inner, armholeUp),
      cuffPath: null,
      hemPath: openPath(hem),
      frames,
    };
  }
  if (!Number.isInteger(cuff) || cuff < 1 || cuff > frames.length - 2) {
    throw new Error(`buildSleeve: cuff station ${cuff} must be above the hem station`);
  }
  const outerIndex = 1 + cap.length + cuff;
  const innerIndex = frames.length - 1 - cuff;
  const f = frames[cuff];
  const cuffMid = [
    (f.outer[0] + f.inner[0]) / 2 + f.a[0] * hemDrop,
    (f.outer[1] + f.inner[1]) / 2 + f.a[1] * hemDrop,
  ];
  const cuffLine = hemDrop ? [f.outer, cuffMid, f.inner] : [f.outer, f.inner];
  return {
    outer,
    inner,
    hem,
    cuffLine,
    path: closedPath(part(outer, 0, outerIndex), cuffLine, part(inner, innerIndex), armholeUp),
    cuffPath: closedPath(
      part(outer, outerIndex),
      hem,
      part(inner, 0, innerIndex),
      reverse(cuffLine),
    ),
    hemPath: openPath(hem),
    frames,
  };
}

/**
 * Inner-elbow creases: two valleys with a ridge between, angled across the arm.
 * @param {Sleeve} sleeve
 * @param {number} index station at the elbow
 * @param {number} [strength]
 */
export function elbowFolds(sleeve, index, strength = 0.5) {
  const { c, a, n, width } = sleeve.frames[index];
  const at = (along, across) => [
    c[0] + a[0] * along + n[0] * across,
    c[1] + a[1] * along + n[1] * across,
  ];
  const h = width / 2;
  return [
    valley(openPath([at(-18, h * 0.92), at(-6, h * 0.25), at(8, -h * 0.45)]), strength, 16),
    ridge(openPath([at(2, h * 0.9), at(12, h * 0.2), at(26, -h * 0.35)]), strength * 0.7, 14),
    valley(openPath([at(22, h * 0.88), at(34, h * 0.3), at(46, -h * 0.15)]), strength * 0.8, 14),
  ];
}

/**
 * Gathers fanning up from a station (bishop sleeves, puffed cuffs).
 * @param {Sleeve} sleeve
 * @param {number} index station the gathers start from
 * @param {{ count?: number, length?: number, strength?: number }} [options]
 */
export function gatherFolds(sleeve, index, { count = 4, length = 90, strength = 0.45 } = {}) {
  const { c, a, n, width } = sleeve.frames[index];
  const folds = [];
  for (let i = 0; i < count; i += 1) {
    const across = ((i + 0.5) / count - 0.5) * width * 0.8;
    const start = [c[0] + n[0] * across, c[1] + n[1] * across];
    const spread = across * 0.35;
    const lift = length * (0.75 + 0.25 * Math.cos(i * 1.7));
    const end = [start[0] - a[0] * lift + n[0] * spread, start[1] - a[1] * lift + n[1] * spread];
    const bend = [(start[0] + end[0]) / 2 + n[0] * 4, (start[1] + end[1]) / 2 + n[1] * 4];
    folds.push(
      (i % 2 ? ridge : valley)(openPath([start, bend, end]), strength * (i % 2 ? 0.7 : 1), 14),
    );
  }
  return folds;
}
