/*
 * Fixture border styles for the engine-print borders lab, used until
 * '@/assets/borders' presets exist. Built from library motifs (falling back to
 * the lab's fixture star), coloured from the lookbook's dye palette.
 */
import { FIXTURE_STAR } from './engine-print-kit.jsx';

const MADDER = '#9c2f2a';
const INDIGO = '#1f2a44';
const GOLD = '#d9a441';
const IVORY = '#efe3cc';

const line = (width, color, inset) => ({ visible: true, width, color, inset });

/**
 * @param {{ getMotif: (id: string) => object | null }} library
 * @returns {Array<{ id: string, name: string, style: object }>}
 */
export function FIXTURE_BORDERS(library) {
  const pick = (id) => ({ kind: 'motif', motifId: library.getMotif(id) ? id : FIXTURE_STAR.id });
  const layer = (over) => ({
    id: `lyr_${over.motif}`,
    visible: true,
    mode: 'motif',
    source: pick(over.motif),
    colors: over.colors,
    size: 0.62,
    spacing: 12,
    rotation: 0,
    offset: 0,
    arrangement: 'repeat',
    opacity: 1,
    ...over,
  });
  return [
    {
      id: 'fixture-star-band',
      name: 'Ajrakh star band',
      style: {
        visible: true,
        width: 56,
        background: INDIGO,
        opacity: 1,
        lines: { outer: line(3, GOLD, 3), inner: line(1.5, GOLD, 3) },
        layers: [layer({ motif: 'ajrakh-eight-point-star', colors: { primary: MADDER, secondary: IVORY, accent: GOLD, ink: INDIGO } })],
      },
    },
    {
      id: 'fixture-kangura-strip',
      name: 'Kangura battlement · strip',
      style: {
        visible: true,
        width: 56,
        background: MADDER,
        opacity: 1,
        lines: { outer: line(2.5, GOLD, 2), inner: line(2.5, GOLD, 2) },
        layers: [layer({ motif: 'ajrakh-kangura', mode: 'strip', size: 0.78, spacing: 0, colors: { primary: INDIGO, secondary: IVORY, accent: GOLD, ink: INDIGO } })],
      },
    },
    {
      id: 'fixture-vine-strip',
      name: 'Kalamkari vine · strip',
      style: {
        visible: true,
        width: 56,
        background: IVORY,
        opacity: 1,
        lines: { outer: line(3, MADDER, 0), inner: line(1, MADDER, 4) },
        layers: [
          layer({ motif: 'kalamkari-flowering-vine', mode: 'strip', size: 0.8, spacing: 0, colors: { primary: MADDER, secondary: '#2f6b4f', accent: GOLD, ink: '#211c1a' } }),
        ],
      },
    },
    {
      id: 'fixture-mango-alternate',
      name: 'Mango leaf · alternate',
      style: {
        visible: true,
        width: 56,
        background: '#24372d',
        opacity: 1,
        lines: { outer: line(2, GOLD, 4), inner: line(2, GOLD, 4) },
        layers: [
          layer({ motif: 'kalamkari-mango-leaf', size: 0.66, spacing: 6, rotation: 90, arrangement: 'alternate', colors: { primary: GOLD, secondary: IVORY, accent: MADDER, ink: '#14201a' } }),
        ],
      },
    },
    {
      id: 'fixture-bud-mirror',
      name: 'Bud spray · mirror rows',
      style: {
        visible: true,
        width: 56,
        background: '#6b1e2e',
        opacity: 1,
        lines: { outer: line(1.5, GOLD, 2), inner: line(1.5, GOLD, 2) },
        layers: [
          layer({ motif: 'kalamkari-bud-spray', size: 0.42, spacing: 8, offset: 0.23, arrangement: 'mirror', colors: { primary: GOLD, secondary: IVORY, accent: '#e2557a', ink: '#3d0f1a' } }),
        ],
      },
    },
  ];
}
