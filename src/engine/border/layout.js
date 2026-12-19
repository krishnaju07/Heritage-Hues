/*
 * Motif placement along a border segment (§8.5 motif mode). Motifs sit on the
 * band centreline at size + spacing, turn with the tangent, and their top faces
 * the band's inner edge. Open segments centre the run so both ends get the same
 * margin; closed (and periodic) segments divide the length exactly, so a ring
 * or a repeating strip has no visible join.
 */
import { getPointAtLength, samplePath } from '../geometry/index.js';
import { innerSign } from './geometry.js';

const DEG = 180 / Math.PI;
const RAD = Math.PI / 180;

/**
 * Motif box of a border layer: height = size × band width, width from the image aspect.
 * @returns {[number, number]}
 */
export function borderMotifBox(layer, bandWidth, aspect = 1) {
  const height = layer.size * bandWidth;
  const a = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  return [height * a, height];
}

/**
 * Distance between motif centres and where the first one sits.
 * @returns {{ count: number, step: number, start: number }}
 */
export function borderRun(length, footprint, spacing, periodic) {
  const pitch = Math.max(0.01, footprint + spacing);
  if (!(length > 0)) return { count: 0, step: pitch, start: 0 };
  if (periodic) {
    const count = Math.max(1, Math.round(length / pitch));
    const step = length / count;
    return { count, step, start: step / 2 };
  }
  const count = Math.max(1, Math.floor((length + spacing) / pitch + 1e-9));
  const used = count * pitch - spacing;
  return { count, step: pitch, start: (length - used) / 2 + footprint / 2 };
}

/**
 * Placements (garment units) for one border layer along one band segment.
 *
 * @param {{ centerPath: string, length: number, closed: boolean }} segment from buildBorderGeometry
 * @param {object} layer normalised BorderLayer
 * @param {{ width: number, side: string, aspect?: number, periodic?: boolean }} band
 * @returns {Array<{ x: number, y: number, rotation: number, flipX: boolean, flipY: boolean, scale: number }>}
 */
export function computeBorderPlacements(segment, layer, { width, side, aspect = 1, periodic = false }) {
  const [mw, mh] = borderMotifBox(layer, width, aspect);
  const r = layer.rotation * RAD;
  const footprint = Math.abs(mw * Math.cos(r)) + Math.abs(mh * Math.sin(r));
  const run = borderRun(segment.length, footprint, layer.spacing, periodic || segment.closed);
  if (run.count === 0) return [];
  const sign = innerSign(side);
  const turn = sign < 0 ? 180 : 0;
  const shift = layer.offset * width;
  const samples = samplePath(segment.centerPath, run.step, { start: run.start }).slice(0, run.count);
  const out = [];
  samples.forEach((s, index) => {
    // Inner normal = sign × left normal; left normal of tangent (cos a, sin a) is (sin a, −cos a).
    const nx = sign * Math.sin(s.angle);
    const ny = -sign * Math.cos(s.angle);
    const tangentDeg = s.angle * DEG + turn;
    const mirrored = layer.arrangement === 'alternate' && index % 2 === 1;
    out.push({
      x: s.x + nx * shift,
      y: s.y + ny * shift,
      rotation: tangentDeg + (mirrored ? -layer.rotation : layer.rotation),
      flipX: mirrored,
      flipY: false,
      scale: 1,
    });
    if (layer.arrangement === 'mirror') {
      // Reflection across the centreline: the copy sits at −offset and faces the outer edge.
      out.push({
        x: s.x - nx * shift,
        y: s.y - ny * shift,
        rotation: tangentDeg - layer.rotation,
        flipX: false,
        flipY: true,
        scale: 1,
      });
    }
  });
  return out;
}

/** Point, tangent and inner normal at a distance along a segment's centreline. */
export function frameAt(segment, distance, side) {
  const p = getPointAtLength(segment.centerPath, distance);
  if (!p) return null;
  const sign = innerSign(side);
  return { x: p.x, y: p.y, angle: p.angle, nx: sign * Math.sin(p.angle), ny: -sign * Math.cos(p.angle) };
}
