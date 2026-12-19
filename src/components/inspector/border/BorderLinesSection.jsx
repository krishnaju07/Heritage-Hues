import { ColorField, Switch } from '@/components/common';
import { LIMITS } from '@/constants';
import { InspectorSection } from '../InspectorSection.jsx';
import { LimitSlider } from '../controls/LimitSlider.jsx';

const SIDES = [
  { id: 'outer', label: 'Outer line', hint: 'Along the edge of the garment' },
  { id: 'inner', label: 'Inner line', hint: 'Where the band meets the body' },
];

function LineControls({ slotId, side, line, swatches, actions, gesture }) {
  const update = (patch, field) => actions.updateBorderLine(slotId, side.id, patch, field && `border-line-${field}:${slotId}:${side.id}`);
  return (
    <fieldset className="grid gap-3">
      <legend className="sr-only">{side.label}</legend>
      <Switch label={side.label} description={side.hint} checked={line.visible} onCheckedChange={(visible) => update({ visible })} />
      {line.visible ? (
        <>
          <ColorField
            label="Colour"
            value={line.color}
            swatches={swatches}
            swatchesLabel="Colour story"
            onChange={(color) => update({ color }, 'color')}
            onChangeStart={gesture.onChangeStart}
            onChangeEnd={gesture.onChangeEnd}
          />
          <LimitSlider
            label="Thickness"
            limit={LIMITS.borderLineWidth}
            value={line.width}
            gesture={gesture}
            onChange={(width) => update({ width }, 'width')}
          />
          <LimitSlider
            label="Inset"
            limit={LIMITS.borderLineInset}
            value={line.inset}
            gesture={gesture}
            onChange={(inset) => update({ inset }, 'inset')}
          />
        </>
      ) : null}
    </fieldset>
  );
}

/**
 * Outer and inner edge lines of a border band (zari-style rules).
 * @param {{ slotId: string, border: object, swatches: string[], actions: object, gesture: object }} props
 */
export function BorderLinesSection({ slotId, border, swatches, actions, gesture }) {
  const count = SIDES.filter((s) => border.lines[s.id].visible).length;
  return (
    <InspectorSection id="border-lines" title="Edge lines" summary={count ? `${count} shown` : 'None'} defaultOpen={false}>
      {SIDES.map((side, index) => (
        <div key={side.id} className={index > 0 ? 'border-t border-line pt-3' : undefined}>
          <LineControls
            slotId={slotId}
            side={side}
            line={border.lines[side.id]}
            swatches={swatches}
            actions={actions}
            gesture={gesture}
          />
        </div>
      ))}
    </InspectorSection>
  );
}
