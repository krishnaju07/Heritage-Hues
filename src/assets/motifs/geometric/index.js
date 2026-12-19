import { geometricBeadedBand, geometricScallop, geometricTempleSpire } from './edges.js';
import {
  geometricChecker,
  geometricChevronStripe,
  geometricDiamondLattice,
  geometricDot,
  geometricHexagon,
  geometricOgee,
  geometricPinDot,
  geometricStripe,
  geometricZigzag,
} from './tiles.js';

/** Geometric motifs in library display order. */
export const GEOMETRIC_MOTIFS = Object.freeze([
  geometricDiamondLattice,
  geometricChevronStripe,
  geometricDot,
  geometricPinDot,
  geometricOgee,
  geometricHexagon,
  geometricStripe,
  geometricChecker,
  geometricZigzag,
  geometricTempleSpire,
  geometricScallop,
  geometricBeadedBand,
]);
