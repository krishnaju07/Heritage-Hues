import { REPEAT_TYPES } from '@/constants';
import { cn } from '@/utils';
import { ChoiceGrid } from './ChoiceGrid.jsx';

// 24-unit glyphs that diagram each repeat: dots are motifs, the frame is the tile.
const DOT = 1.9;
const GLYPHS = {
  grid: [[6, 6], [12, 6], [18, 6], [6, 12], [12, 12], [18, 12], [6, 18], [12, 18], [18, 18]],
  'half-drop': [[6, 5], [6, 12], [6, 19], [12, 8.5], [12, 15.5], [18, 5], [18, 12], [18, 19]],
  brick: [[5, 6], [12, 6], [19, 6], [8.5, 12], [15.5, 12], [5, 18], [12, 18], [19, 18]],
  diamond: [[5, 5], [19, 5], [12, 12], [5, 19], [19, 19]],
  radial: [[12, 4.5], [17.3, 6.7], [19.5, 12], [17.3, 17.3], [12, 19.5], [6.7, 17.3], [4.5, 12], [6.7, 6.7]],
  single: [[12, 12]],
  scatter: [[5, 6], [11, 4.5], [18, 7], [8, 12], [15, 11], [19.5, 15], [5.5, 18], [12, 19]],
};

/** Mirror repeat: one teardrop reflected across both axes. */
function MirrorGlyph() {
  const drop = 'M5 9.5c0-2.6 1.9-4.5 4.5-4.5-0.6 1.6-0.6 3 0.4 4.4C8.6 10.6 5 11.6 5 9.5z';
  return (
    <g fill="currentColor">
      <path d={drop} />
      <path d={drop} transform="matrix(-1 0 0 1 24 0)" />
      <path d={drop} transform="matrix(1 0 0 -1 0 24)" />
      <path d={drop} transform="matrix(-1 0 0 -1 24 24)" />
    </g>
  );
}

/**
 * Diagram of a repeat layout (decorative; the option label names it).
 * @param {{ repeat: string, className?: string }} props
 */
export function RepeatGlyph({ repeat, className }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('size-6', className)}>
      <rect x="1.5" y="1.5" width="21" height="21" rx="2.5" fill="none" stroke="currentColor" strokeOpacity="0.28" />
      {repeat === 'mirror' ? (
        <MirrorGlyph />
      ) : (
        (GLYPHS[repeat] ?? []).map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={repeat === 'single' ? 3.4 : DOT} fill="currentColor" />
        ))
      )}
      {repeat === 'radial' ? <circle cx="12" cy="12" r="1.2" fill="currentColor" fillOpacity="0.45" /> : null}
    </svg>
  );
}

const SHORT_LABEL = { single: 'Single', scatter: 'Scatter' };

const OPTIONS = REPEAT_TYPES.map((repeat) => ({
  value: repeat.id,
  label: SHORT_LABEL[repeat.id] ?? repeat.label,
  hint: repeat.label,
  visual: <RepeatGlyph repeat={repeat.id} />,
}));

/**
 * Repeat style chooser: a radio grid of the eight repeat layouts, each drawn
 * as a small diagram.
 * @param {{ value: string, onChange: (repeat: string) => void }} props
 */
export function RepeatPicker({ value, onChange }) {
  return <ChoiceGrid legend="Repeat style" layout="stack" columns={4} options={OPTIONS} value={value} onChange={onChange} />;
}
