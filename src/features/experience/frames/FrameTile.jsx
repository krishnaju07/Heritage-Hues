import { Link } from 'react-router-dom';
import { FrameOutline } from './FrameOutline.jsx';

/**
 * One frame in the chooser: a link into the frame studio (a push navigation, so the room
 * transition walks through the doorframe). Its name is the format's; the size is read out in
 * words ("2 by 6 inches") rather than as "2 × 6 in".
 *
 * @param {object} props
 * @param {import('../lib/frameChoices.js').FrameChoice} props.choice
 * @param {import('../lib/printSwatch.js').PrintSwatch|null} props.swatch
 * @param {boolean} props.filled
 */
export function FrameTile({ choice, swatch, filled }) {
  return (
    <Link
      to={choice.href}
      data-frame={choice.id}
      className="group -m-2 flex flex-col gap-3 rounded-md p-2 text-ink-subtle transition-colors duration-150 ease-out-quint hover:text-headline focus-visible:text-headline active:opacity-80"
    >
      <span className="block transition-transform duration-200 ease-out-quint group-hover:-translate-y-0.5 motion-reduce:transform-none">
        <FrameOutline choice={choice} swatch={swatch} filled={filled} />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-body font-medium text-ink">{choice.name}</span>
        <span aria-hidden="true" className="tabular text-label text-ink-subtle">
          {choice.size}
        </span>
        <span className="sr-only">, {choice.spokenSize}</span>
      </span>
    </Link>
  );
}
