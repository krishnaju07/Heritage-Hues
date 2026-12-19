import { useId } from 'react';
import { ChoiceCard } from '../components/ChoiceCard.jsx';
import { formatShortSize } from '../lib/keepsakeRequests.js';
import { FormatOutline } from './FormatOutline.jsx';

const GROUPS = [
  { kind: 'print', label: 'Paper sizes' },
  { kind: 'digital', label: 'Screen sizes' },
];

/**
 * Keepsake format choice: paper sizes, then screen sizes, each a card with a
 * true-proportion outline, the name and the size.
 * @param {{ formats: object[], value: string|null, onChange: (id: string) => void, labelledBy: string, disabled?: boolean }} props
 */
export function FormatPicker({ formats, value, onChange, labelledBy, disabled = false }) {
  const name = useId();
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="grid gap-4">
      {GROUPS.map((group) => {
        const items = formats.filter((format) => format.kind === group.kind);
        if (!items.length) return null;
        return (
          <div key={group.kind}>
            <p className="mb-2 text-micro text-ink-subtle">{group.label}</p>
            <div className="grid grid-cols-3 gap-2">
              {items.map((format) => (
                <ChoiceCard
                  key={format.id}
                  name={name}
                  value={format.id}
                  checked={format.id === value}
                  onSelect={onChange}
                  disabled={disabled}
                  className="flex-col items-center gap-1.5 px-1.5 pt-2.5 pb-2 text-center"
                >
                  <FormatOutline format={format} checked={format.id === value} />
                  <span className="text-label font-medium text-ink">{format.name}</span>
                  <span className="tabular text-micro text-ink-subtle">{formatShortSize(format)}</span>
                </ChoiceCard>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
