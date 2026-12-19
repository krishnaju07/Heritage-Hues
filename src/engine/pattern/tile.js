/*
 * Tiling repeats (§8.4). Size s is the motif's long side; the cell is the motif
 * box plus the gaps: w = boxWidth + spacingX, h = boxHeight + spacingY (for a
 * square motif exactly s + gx by s + gy). Placements are tile-local centres in
 * [0, width) × [0, height); motifs that cross an edge are wrapped by renderTile.
 */
import { isTilingRepeat, motifBox, normalizePrintLayer } from './layer.js';

/** @typedef {{ x: number, y: number, rotation: number, flipX: boolean, flipY: boolean, scale: number }} Placement */

const place = (x, y, rotation, flipX = false, flipY = false) => ({ x, y, rotation, flipX, flipY, scale: 1 });

/**
 * One repeat tile of a tiling print layer.
 *
 * @param {object} layer PrintLayer (§4.3); repeat must be grid | half-drop | brick | diamond | mirror
 * @param {{ aspect?: number }} [options] motif width / height (default 1, a square box)
 * @returns {{ width: number, height: number, placements: Placement[], motifWidth: number, motifHeight: number }}
 */
export function computeTile(layer, { aspect = 1 } = {}) {
  const l = normalizePrintLayer(layer);
  if (!isTilingRepeat(l.repeat)) throw new RangeError(`computeTile: "${l.repeat}" is not a tiling repeat`);
  const [motifWidth, motifHeight] = motifBox(l.size, aspect);
  const w = motifWidth + l.spacingX;
  const h = motifHeight + l.spacingY;
  const r = l.rotation;
  const tile = (width, height, placements) => ({ width, height, placements, motifWidth, motifHeight });

  switch (l.repeat) {
    case 'half-drop':
      // Second column drops by half a cell: h/2 + h/2 = h ≡ 0.
      return tile(2 * w, h, [place(w / 2, h / 2, r), place(1.5 * w, 0, r)]);
    case 'brick':
      // Second row shifts by half a cell: w/2 + w/2 = w ≡ 0.
      return tile(w, 2 * h, [place(w / 2, h / 2, r), place(0, 1.5 * h, r)]);
    case 'diamond':
      // Corners (one wrapped motif) plus the centre: a rhombic lattice.
      return tile(w, h, [place(0, 0, r), place(w / 2, h / 2, r)]);
    case 'mirror':
      // A reflection of R(θ)·m is R(−θ)·F·m, so mirrored copies negate the rotation;
      // the doubly flipped copy is a half turn, which keeps it.
      return tile(2 * w, 2 * h, [
        place(w / 2, h / 2, r),
        place(1.5 * w, h / 2, -r, true, false),
        place(w / 2, 1.5 * h, -r, false, true),
        place(1.5 * w, 1.5 * h, r, true, true),
      ]);
    default:
      return tile(w, h, [place(w / 2, h / 2, r)]);
  }
}
