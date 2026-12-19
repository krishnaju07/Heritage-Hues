import { useMemo } from 'react';
import { Select } from '@/components/common';
import { LIMITS } from '@/constants';
import { InspectorSection } from '../InspectorSection.jsx';
import { BlendSelect } from '../controls/BlendSelect.jsx';
import { LimitSlider } from '../controls/LimitSlider.jsx';
import { SlotColorFields } from '../controls/SlotColorFields.jsx';
import { sharedValue } from '../lib/selection.js';
import { getSourceSlots, sameSource } from '../lib/sources.js';
import { wearerSideHint } from '../lib/wearerSide.js';

/** Union of the slots every selected motif's artwork paints (first spec wins). */
function unionSlots(motifs, lookups) {
  const bySlot = new Map();
  for (const motif of motifs) {
    for (const spec of getSourceSlots(motif.source, lookups)) if (!bySlot.has(spec.slot)) bySlot.set(spec.slot, spec);
  }
  return [...bySlot.values()];
}

/**
 * Opacity, blend, recolour and clipping of the selected motifs. With several
 * selected, every change applies to all of them.
 * @param {{ view: string, motifs: object[], ctx: object, actions: object, gesture: object }} props
 */
export function MotifAppearanceSection({ view, motifs, ctx, actions, gesture }) {
  const ids = motifs.map((m) => m.id);
  const many = motifs.length > 1;
  const first = motifs[0];
  const update = (patch, mergeKey) => actions.updateMotifs(view, ids, patch, mergeKey && `${mergeKey}:${ids.join()}`);

  const sameArtwork = motifs.every((m) => sameSource(m.source, first.source));
  const slots = useMemo(
    () => (sameArtwork ? undefined : unionSlots(motifs, ctx.lookups)),
    [sameArtwork, motifs, ctx.lookups],
  );

  const clipOptions = useMemo(() => {
    const viewRegionIds = new Set(ctx.garment?.views[ctx.view]?.regions.map((r) => r.id) ?? []);
    return [
      { value: 'garment', label: 'Inside the garment' },
      { value: 'none', label: 'Free, not clipped' },
      ...(ctx.garment?.regions ?? [])
        .filter((r) => viewRegionIds.has(r.id))
        .map((r) => {
          const hint = wearerSideHint(r.id, ctx.view);
          return { value: r.id, label: `Inside ${r.label.toLowerCase()}${hint ? ` (${hint})` : ''}` };
        }),
    ];
  }, [ctx.garment, ctx.view]);

  const opacity = sharedValue(motifs, (m) => m.opacity) ?? first.opacity;
  const blend = sharedValue(motifs, (m) => m.blend);
  const clip = sharedValue(motifs, (m) => m.clip);

  return (
    <InspectorSection id="motif-appearance" title="Appearance">
      <SlotColorFields
        title={many ? 'Colours, applied to all' : 'Colours'}
        source={first.source}
        slots={slots}
        colors={first.colors}
        lookups={ctx.lookups}
        swatches={ctx.swatches}
        gesture={gesture}
        onChange={(colors) => update({ colors }, 'motif-colors')}
      />
      <LimitSlider
        label="Opacity"
        limit={LIMITS.opacity}
        scale="percent"
        value={opacity}
        gesture={gesture}
        onChange={(value) => update({ opacity: value }, 'motif-opacity')}
      />
      <BlendSelect value={blend ?? ''} onChange={(value) => update({ blend: value })} />
      <Select
        label="Clip"
        description="Where the motif is allowed to show."
        value={clip ?? ''}
        placeholder="Mixed"
        options={clipOptions}
        onChange={(value) => update({ clip: value })}
      />
    </InspectorSection>
  );
}
