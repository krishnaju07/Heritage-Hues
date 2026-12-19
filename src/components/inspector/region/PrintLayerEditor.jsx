import { AngleDial } from '@/components/common';
import { LIMITS, REPEAT_TYPES } from '@/constants';
import { InspectorSection } from '../InspectorSection.jsx';
import { BlendSelect } from '../controls/BlendSelect.jsx';
import { LimitSlider } from '../controls/LimitSlider.jsx';
import { RepeatPicker } from '../controls/RepeatPicker.jsx';
import { SlotColorFields } from '../controls/SlotColorFields.jsx';
import { SourcePicker } from '../controls/SourcePicker.jsx';
import { SpacingPair } from '../controls/SpacingPair.jsx';
import { getSourceName } from '../lib/sources.js';
import { RepeatOptions } from './RepeatOptions.jsx';

// Radial repeats read the gaps as spacing along each ring and between rings.
const SPACING_LABELS = { radial: ['Gap along ring', 'Gap between rings'] };

/**
 * Every setting of one print layer: artwork, colours, repeat, scale, spacing,
 * rotation, pattern angle, offset, opacity and blend, plus the controls of the
 * chosen repeat style.
 *
 * @param {object} props
 * @param {string} props.regionId
 * @param {object} props.layer          PrintLayer
 * @param {object} props.ctx            useInspectorContext() result
 * @param {object} props.actions
 * @param {object} props.gesture
 */
export function PrintLayerEditor({ regionId, layer, ctx, actions, gesture }) {
  const change = (patch, mergeKey) => actions.updatePrintLayer(regionId, layer.id, patch, mergeKey);
  const key = (field) => `print-${field}:${layer.id}`;
  const usesSpacing = layer.repeat !== 'single';
  const name = getSourceName(layer.source, ctx.lookups);

  return (
    <>
      <InspectorSection id="print-artwork" title="Print artwork" summary={name}>
        <SourcePicker
          label="Motif"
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
      </InspectorSection>

      <InspectorSection id="print-repeat" title="Repeat" summary={REPEAT_TYPES.find((r) => r.id === layer.repeat)?.label}>
        <RepeatPicker value={layer.repeat} onChange={(repeat) => change({ repeat })} />
        <LimitSlider
          label="Motif size"
          limit={LIMITS.printSize}
          value={layer.size}
          gesture={gesture}
          onChange={(size) => change({ size }, key('size'))}
        />
        {usesSpacing ? (
          <SpacingPair
            x={layer.spacingX}
            y={layer.spacingY}
            labels={SPACING_LABELS[layer.repeat]}
            gesture={gesture}
            onChange={(patch) => change(patch, key('spacing'))}
          />
        ) : null}
        <RepeatOptions layer={layer} gesture={gesture} onChange={change} />
      </InspectorSection>

      <InspectorSection id="print-transform" title="Rotation & offset" defaultOpen={false}>
        <AngleDial
          label="Motif rotation"
          value={layer.rotation}
          min={LIMITS.printRotation.min}
          max={LIMITS.printRotation.max}
          onChange={(rotation) => change({ rotation }, key('rotation'))}
          onChangeStart={gesture.onChangeStart}
          onChangeEnd={gesture.onChangeEnd}
        />
        <LimitSlider
          label="Pattern angle"
          description="Turns the whole pattern against the grain."
          limit={LIMITS.printAngle}
          scale="degrees"
          value={layer.angle}
          gesture={gesture}
          onChange={(angle) => change({ angle }, key('angle'))}
        />
        <LimitSlider
          label="Offset across"
          limit={LIMITS.printOffset}
          value={layer.offsetX}
          gesture={gesture}
          onChange={(offsetX) => change({ offsetX }, key('offset-x'))}
        />
        <LimitSlider
          label="Offset down"
          limit={LIMITS.printOffset}
          value={layer.offsetY}
          gesture={gesture}
          onChange={(offsetY) => change({ offsetY }, key('offset-y'))}
        />
      </InspectorSection>

      <InspectorSection id="print-blend" title="Ink" defaultOpen={false}>
        <LimitSlider
          label="Opacity"
          limit={LIMITS.opacity}
          scale="percent"
          value={layer.opacity}
          gesture={gesture}
          onChange={(opacity) => change({ opacity }, key('opacity'))}
        />
        <BlendSelect value={layer.blend} onChange={(blend) => change({ blend })} />
      </InspectorSection>
    </>
  );
}
