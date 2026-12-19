import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { IconButton } from '@/components/common';
import { getBorderStyle } from '@/model';
import { PanelHeader } from '../PanelHeader.jsx';
import { BorderBandSection } from './BorderBandSection.jsx';
import { BorderLayerEditor } from './BorderLayerEditor.jsx';
import { BorderLayersSection } from './BorderLayersSection.jsx';
import { BorderLinesSection } from './BorderLinesSection.jsx';
import { BorderPresetsSection } from './BorderPresetsSection.jsx';

/**
 * Inspector for a selected border slot: band, edge lines, decorative layers,
 * presets and reset. Keyed by slot id by the caller.
 * @param {{ slotId: string, ctx: object, actions: object, gesture: object }} props
 */
export function BorderPanel({ slotId, ctx, actions, gesture }) {
  const border = getBorderStyle(ctx.project, slotId);
  const meta = ctx.garment?.borders.find((b) => b.id === slotId);
  const [activeId, setActiveId] = useState(() => border?.layers.at(-1)?.id ?? null);

  if (!border || !meta) return null;
  const activeLayer = border.layers.find((l) => l.id === activeId) ?? border.layers.at(-1) ?? null;

  return (
    <div className="grid grid-cols-1 content-start">
      <PanelHeader
        eyebrow={`${ctx.garment.name} · border`}
        title={meta.label}
        description={border.visible ? undefined : 'Hidden. Switch it on or apply a preset to see it on the garment.'}
        actions={
          <IconButton
            icon={RotateCcw}
            size="sm"
            label="Reset to the original design"
            onClick={() => actions.resetBorder(slotId, meta.label)}
          />
        }
      />
      <BorderBandSection slotId={slotId} border={border} swatches={ctx.swatches} actions={actions} gesture={gesture} />
      <BorderLinesSection slotId={slotId} border={border} swatches={ctx.swatches} actions={actions} gesture={gesture} />
      <BorderLayersSection
        slotId={slotId}
        border={border}
        activeLayerId={activeLayer?.id ?? null}
        onActivate={setActiveId}
        lookups={ctx.lookups}
        actions={actions}
      />
      {activeLayer ? (
        <BorderLayerEditor key={activeLayer.id} slotId={slotId} layer={activeLayer} ctx={ctx} actions={actions} gesture={gesture} />
      ) : null}
      <BorderPresetsSection
        presetId={border.presetId}
        onApply={(preset) => {
          actions.applyBorderPreset(slotId, preset);
          setActiveId(null);
        }}
      />
    </div>
  );
}
