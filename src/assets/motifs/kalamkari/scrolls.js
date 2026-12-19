/*
 * Kalamkari running scrolls, 240 × 120 and seamless along x (one full wave per tile), for borders
 * in motif mode at spacing 0 and for striped rows in prints.
 */
import {
  DYES,
  circle,
  defineMotif,
  fill,
  inked,
  leaf,
  line,
  petal,
  rotation,
  spiralPoints,
  stroke,
  transform,
} from '../_build/index.js';
import { FINE, PEN, bloom, bud, leafShapes, stem } from './parts.js';

const W = 240;
const waveY = (x, amp, mid = 60) => mid + amp * Math.sin((2 * Math.PI * x) / W);
const waveSlope = (x, amp) => ((amp * 2 * Math.PI) / W) * Math.cos((2 * Math.PI * x) / W);
const waveAngle = (x, amp) => (Math.atan(waveSlope(x, amp)) * 180) / Math.PI;
const wavePoints = (amp) => Array.from({ length: 15 }, (_, i) => [-30 + i * 21.43, waveY(-30 + i * 21.43, amp)]);

export const kalamkariFloweringVine = defineMotif({
  id: 'kalamkari-flowering-vine',
  name: 'Flowering vine',
  category: 'kalamkari',
  tags: ['vine', 'bel', 'creeper', 'flowers', 'border', 'running', 'continuous'],
  continuous: true,
  size: [240, 120],
  defaultColors: DYES.kalamkari,
  origin: 'The bel, a meandering creeper, runs along every Kalamkari border between flower and bud.',
  shapes: (() => {
    const amp = 24;
    const leavesAt = (x, up) => {
      const y = waveY(x, amp);
      const a = 90 - waveAngle(x, amp);
      return [
        ...leafShapes({ x, y, length: 26, width: 12, angle: up ? a - 140 : a - 40, bend: up ? 0.12 : -0.12, veins: 2 }),
        ...leafShapes({ x, y, length: 22, width: 10, angle: up ? a + 140 - 180 : a + 40 - 180, bend: up ? -0.12 : 0.12, veins: 2 }),
      ];
    };
    return [
      stem(wavePoints(amp), 4.4),
      stem([[60, waveY(60, amp)], [57, 66], [60, 46]], 3),
      stem([[180, waveY(180, amp)], [183, 54], [180, 74]], 3),
      ...leavesAt(0, true),
      ...leavesAt(240, true),
      ...leavesAt(120, false),
      ...bud(30, waveY(30, amp) - 2, 20, -30),
      ...bud(150, waveY(150, amp) + 2, 20, 150),
      ...bud(90, waveY(90, amp) + 2, 18, 160),
      ...bud(210, waveY(210, amp) - 2, 18, -20),
      ...bloom(60, 34, 17, { petals: 8, tip: 'sharp' }),
      ...bloom(180, 88, 15, { petals: 6, angle: 30 }),
    ];
  })(),
});

/** One volute: a tendril leaving the wave tangentially and winding into a tapering spiral. */
function volute(amp) {
  const x0 = 12;
  const spiral = spiralPoints(68, 37, { from: 23, to: 2.6, turns: 1.55, start: 180, dir: -1, steps: 26 });
  const path = [[x0, waveY(x0, amp)], [36, waveY(36, amp) - 7], ...spiral];
  return stroke(path, { width: 4.4, taper: 'end', minWidth: 0.22, samples: 70 });
}

export const kalamkariTendrilScroll = defineMotif({
  id: 'kalamkari-tendril-scroll',
  name: 'Tendril scroll',
  category: 'kalamkari',
  tags: ['tendril', 'scroll', 'spiral', 'volute', 'curl', 'border', 'running', 'continuous'],
  continuous: true,
  size: [240, 120],
  defaultColors: DYES.kalamkari,
  origin: 'Spiralling tendrils, drawn in one breath of the kalam, fill the margins of temple cloths.',
  shapes: (() => {
    const amp = 26;
    const turn = (c) => transform(c, rotation(180, 120, 60));
    const half = (t) => [
      inked(t(volute(amp)), 'secondary', PEN * 0.7),
      inked(t(leaf({ x: 98, y: waveY(98, amp), length: 30, width: 13, angle: 32, bend: 0.12 }).outline), 'secondary', PEN),
      line(t(leaf({ x: 98, y: waveY(98, amp), length: 30, width: 13, angle: 32, bend: 0.12 }).midrib), 'ink', FINE),
      inked(t(leaf({ x: 44, y: waveY(44, amp) - 6, length: 18, width: 8, angle: -18, bend: 0.1 }).outline), 'accent', PEN),
      inked(t(petal({ x: 64, y: 58, length: 13, width: 7, angle: 160 })), 'primary', PEN),
      fill(t(circle(68, 37, 2.4)), 'ink'),
    ];
    return [stem(wavePoints(amp), 5, 'primary'), ...half((c) => c), ...half(turn)];
  })(),
});
