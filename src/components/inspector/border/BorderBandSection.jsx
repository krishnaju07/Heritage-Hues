import { ColorField, Switch } from '@/components/common';
import { LIMITS } from '@/constants';
import { InspectorSection } from '../InspectorSection.jsx';
import { LimitSlider } from '../controls/LimitSlider.jsx';
import { formatValue } from '../lib/units.js';

/**
 * The border band itself: on/off, thickness, ground colour (or transparent so
 * the cloth shows through) and opacity.
 * @param {{ slotId: string, border: object, swatches: string[], actions: object, gesture: object }} props
 */
export function BorderBandSection({ slotId, border, swatches, actions, gesture }) {
  const update = (patch, mergeKey) => actions.updateBorder(slotId, patch, mergeKey);
  const transparent = border.background == null;

  return (
    <InspectorSection id="border-band" title="Band" summary={formatValue(border.width)}>
      <Switch label="Show this border" checked={border.visible} onCheckedChange={(visible) => update({ visible })} />
      <LimitSlider
        label="Width"
        limit={LIMITS.borderWidth}
        value={border.width}
        gesture={gesture}
        onChange={(width) => update({ width }, `border-width:${slotId}`)}
      />
      <ColorField
        label="Ground colour"
        description={transparent ? 'Transparent: the cloth shows between the motifs.' : 'Choose No colour to let the cloth show through.'}
        value={border.background}
        allowNone
        placeholder="Transparent"
        swatches={swatches}
        swatchesLabel="Colour story"
        onChange={(background) => update({ background }, `border-ground:${slotId}`)}
        onChangeStart={gesture.onChangeStart}
        onChangeEnd={gesture.onChangeEnd}
      />
      <LimitSlider
        label="Opacity"
        limit={LIMITS.opacity}
        scale="percent"
        value={border.opacity}
        gesture={gesture}
        onChange={(opacity) => update({ opacity }, `border-opacity:${slotId}`)}
      />
    </InspectorSection>
  );
}
