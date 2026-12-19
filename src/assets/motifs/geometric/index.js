import { geometricScallop, geometricTempleSpire } from './edges.js';
import {
  geometricChecker,
  geometricChevronStripe,
  geometricDiamondLattice,
  geometricDot,
  geometricHexagon,
  geometricOgee,
  geometricStripe,
  geometricZigzag,
} from './tiles.js';

/** Geometric motifs in library display order. */
export const GEOMETRIC_MOTIFS = Object.freeze([
  geometricDiamondLattice,
  geometricChevronStripe,
  geometricDot,
  geometricOgee,
  geometricHexagon,
  geometricStripe,
  geometricChecker,
  geometricZigzag,
  geometricTempleSpire,
  geometricScallop,
]);
