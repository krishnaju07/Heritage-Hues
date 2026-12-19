import { RotateCcw } from 'lucide-react';
import { Button, ColorField } from '@/components/common';
import { getSourceSlots } from '../lib/sources.js';

/**
 * Recolour fields for the slots a source actually paints (a motif with no
 * accent shows no accent field). Shows the motif's own colour until a slot is
 * overridden; "Original colours" clears every override.
 *
 * @param {object} props
 * @param {object} props.source
 * @param {Record<string, string>} props.colors   current overrides
 * @param {(patch: Record<string, string|null>|null) => void} props.onChange  slot patch; null clears all
 * @param {{ getMotif: Function, getAsset: Function }} props.lookups
 * @param {string[]} props.swatches
 * @param {string} [props.title]                  legend text
 * @param {import('../lib/sources.js').SlotSpec[]} [props.slots]  explicit slots (mixed multi-selections)
 * @param {{ onChangeStart: () => void, onChangeEnd: () => void }} [props.gesture]   picker drags → one undo step
 */
export function SlotColorFields({ source, colors, onChange, lookups, swatches, title = 'Colours', slots: slotsProp, gesture }) {
  const slots = slotsProp ?? getSourceSlots(source, lookups);
  if (slots.length === 0) return null;
  const overridden = slots.some(({ slot }) => colors?.[slot]);

  return (
    <fieldset className="grid gap-2">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <legend className="text-label text-ink-muted">{title}</legend>
        {overridden ? (
          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={() => onChange(null)}>
            Original colours
          </Button>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-x-2 gap-y-2">
        {slots.map(({ slot, label, defaultColor }) => (
          <ColorField
            key={slot}
            label={label}
            value={colors?.[slot] ?? defaultColor}
            // Raster tints have no default: "No colour" keeps the upload's own pixels.
            allowNone={!defaultColor}
            placeholder="Original"
            swatches={swatches}
            swatchesLabel="Colour story"
            onChange={(color) => onChange({ [slot]: color })}
            onChangeStart={gesture?.onChangeStart}
            onChangeEnd={gesture?.onChangeEnd}
          />
        ))}
      </div>
    </fieldset>
  );
}
