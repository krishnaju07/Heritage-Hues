import { AngleDial, Field, SegmentedControl } from '@/components/common';
import { BORDER_ARRANGEMENTS, LIMITS } from '@/constants';
import { InspectorSection } from '../InspectorSection.jsx';
import { LimitSlider } from '../controls/LimitSlider.jsx';
import { SlotColorFields } from '../controls/SlotColorFields.jsx';
import { SourcePicker } from '../controls/SourcePicker.jsx';
import { getSourceName } from '../lib/sources.js';

const MODES = [
  { value: 'motif', label: 'Motifs' },
  { value: 'strip', label: 'Strip' },
];
const ARRANGEMENTS = BORDER_ARRANGEMENTS.map((a) => ({ value: a.id, label: a.label }));

/**
 * Settings of one decorative border layer: motifs walked along the edge or an
 * artwork strip tiled along it, with artwork, colours, size, spacing,
 * rotation, position across the band, arrangement and opacity.
 * @param {{ slotId: string, layer: object, ctx: object, actions: object, gesture: object }} props
 */
export function BorderLayerEditor({ slotId, layer, ctx, actions, gesture }) {
  const change = (patch, mergeKey) => actions.updateBorderLayer(slotId, layer.id, patch, mergeKey);
  const key = (field) => `border-layer-${field}:${layer.id}`;
  const motifMode = layer.mode === 'motif';

  return (
    <InspectorSection id="border-layer" title="Layer settings" summary={getSourceName(layer.source, ctx.lookups)}>
      <Field
        label="Layer type"
        description={motifMode ? 'Motifs follow the curve of the edge.' : 'Artwork stretches to the band height and tiles along it.'}
      >
        <SegmentedControl value={layer.mode} options={MODES} fullWidth onChange={(mode) => change({ mode })} />
      </Field>
      <SourcePicker
        label={motifMode ? 'Motif' : 'Strip artwork'}
        source={layer.source}
        colors={layer.colors}
        lookups={ctx.lookups}
        assets={ctx.assets}
        savedMotifs={ctx.savedMotifs}
        onOpenUploads={actions.openUploads}
        onChange={(source, colors) => change(colors ? { source, colors: { ...colors } } : { source, colors: null })}
      />
      <SlotColorFields
        source={layer.source}
        colors={layer.colors}
        lookups={ctx.lookups}
        swatches={ctx.swatches}
        gesture={gesture}
        onChange={(colors) => change({ colors }, key('colors'))}
      />
      <LimitSlider
        label={motifMode ? 'Motif height' : 'Strip height'}
        description="As a share of the band width."
        limit={LIMITS.borderMotifSize}
        scale="percent"
        value={layer.size}
        gesture={gesture}
        onChange={(size) => change({ size }, key('size'))}
      />
      <LimitSlider
        label="Spacing"
        limit={LIMITS.borderMotifSpacing}
        value={layer.spacing}
        gesture={gesture}
        onChange={(spacing) => change({ spacing }, key('spacing'))}
      />
      {motifMode ? (
        <AngleDial
          label="Rotation"
          value={layer.rotation}
          min={LIMITS.printRotation.min}
          max={LIMITS.printRotation.max}
          onChange={(rotation) => change({ rotation }, key('rotation'))}
          onChangeStart={gesture.onChangeStart}
          onChangeEnd={gesture.onChangeEnd}
        />
      ) : null}
      <LimitSlider
        label="Position across band"
        description="Negative moves toward the outer edge."
        limit={LIMITS.borderMotifOffset}
        scale="percent"
        value={layer.offset}
        gesture={gesture}
        onChange={(offset) => change({ offset }, key('offset'))}
      />
      <Field label="Arrangement" description="Alternate flips every other motif; mirror rows adds a reflected row.">
        <SegmentedControl
          value={layer.arrangement}
          options={ARRANGEMENTS}
          fullWidth
          onChange={(arrangement) => change({ arrangement })}
        />
      </Field>
      <LimitSlider
        label="Opacity"
        limit={LIMITS.opacity}
        scale="percent"
        value={layer.opacity}
        gesture={gesture}
        onChange={(opacity) => change({ opacity }, key('opacity'))}
      />
    </InspectorSection>
  );
}
