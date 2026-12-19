import { useState } from 'react';
import { Link2, Unlink2 } from 'lucide-react';
import { IconButton } from '@/components/common';
import { LIMITS } from '@/constants';
import { LimitSlider } from './LimitSlider.jsx';

/**
 * Horizontal and vertical spacing with a link toggle: while linked, moving
 * either slider sets both gaps to the same value. Starts linked when the two
 * gaps are already equal.
 * @param {object} props
 * @param {number} props.x
 * @param {number} props.y
 * @param {(patch: { spacingX?: number, spacingY?: number }) => void} props.onChange
 * @param {object} props.gesture
 * @param {[string, string]} [props.labels]   slider labels (default across / down)
 */
export function SpacingPair({ x, y, onChange, gesture, labels = ['Spacing across', 'Spacing down'] }) {
  const [linked, setLinked] = useState(x === y);
  const set = (axis) => (value) =>
    onChange(linked ? { spacingX: value, spacingY: value } : { [axis === 'x' ? 'spacingX' : 'spacingY']: value });

  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-1">
      <div className="grid gap-3">
        <LimitSlider label={labels[0]} limit={LIMITS.printSpacing} value={x} gesture={gesture} onChange={set('x')} />
        <LimitSlider label={labels[1]} limit={LIMITS.printSpacing} value={y} gesture={gesture} onChange={set('y')} />
      </div>
      <div className="flex h-full flex-col items-center justify-center">
        <span aria-hidden="true" className="h-4 w-px bg-line-strong" />
        <IconButton
          icon={linked ? Link2 : Unlink2}
          label={linked ? 'Unlink spacing' : 'Link spacing'}
          size="sm"
          active={linked}
          onClick={() => {
            if (!linked && x !== y) onChange({ spacingY: x });
            setLinked(!linked);
          }}
        />
        <span aria-hidden="true" className="h-4 w-px bg-line-strong" />
      </div>
    </div>
  );
}
