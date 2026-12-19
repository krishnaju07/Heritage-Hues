import { useState } from 'react';
import { ClipboardCopy, ClipboardPaste, RotateCcw } from 'lucide-react';
import { IconButton } from '@/components/common';
import { getRegionStyle } from '@/model';
import { PanelHeader } from '../PanelHeader.jsx';
import { wearerSideHint } from '../lib/wearerSide.js';
import { PrintLayerEditor } from './PrintLayerEditor.jsx';
import { PrintLayersSection } from './PrintLayersSection.jsx';
import { PrintPresetsSection } from './PrintPresetsSection.jsx';
import { RegionClothSection } from './RegionClothSection.jsx';

/**
 * Inspector for a selected garment region: cloth, print layers (list and the
 * open layer's settings), print presets, copy / paste style and reset.
 * Keyed by region id by the caller, so local state resets per region.
 * @param {{ regionId: string, ctx: object, actions: object, gesture: object }} props
 */
export function RegionPanel({ regionId, ctx, actions, gesture }) {
  const region = getRegionStyle(ctx.project, regionId);
  const meta = ctx.garment?.regions.find((r) => r.id === regionId);
  const [activeId, setActiveId] = useState(() => region?.prints.at(-1)?.id ?? null);

  if (!region || !meta) return null;
  const activeLayer = region.prints.find((l) => l.id === activeId) ?? region.prints.at(-1) ?? null;

  return (
    <div className="grid grid-cols-1 content-start">
      <PanelHeader
        eyebrow={`${ctx.garment.name} · piece`}
        title={meta.label}
        hint={wearerSideHint(regionId, ctx.view)}
        actions={
          <>
            <IconButton icon={ClipboardCopy} size="sm" label="Copy style" onClick={() => actions.copyRegionStyle(regionId)} />
            <IconButton
              icon={ClipboardPaste}
              size="sm"
              label="Paste style"
              disabled={ctx.clipboard?.kind !== 'region-style'}
              onClick={() => actions.pasteRegionStyle(regionId)}
            />
            <IconButton
              icon={RotateCcw}
              size="sm"
              label="Reset to the original design"
              onClick={() => actions.resetRegion(regionId, meta.label)}
            />
          </>
        }
      />
      <RegionClothSection regionId={regionId} region={region} swatches={ctx.swatches} actions={actions} gesture={gesture} />
      <PrintLayersSection
        regionId={regionId}
        region={region}
        activeLayerId={activeLayer?.id ?? null}
        onActivate={setActiveId}
        lookups={ctx.lookups}
        actions={actions}
      />
      {activeLayer ? (
        <PrintLayerEditor key={activeLayer.id} regionId={regionId} layer={activeLayer} ctx={ctx} actions={actions} gesture={gesture} />
      ) : null}
      <PrintPresetsSection
        regionLabel={meta.label}
        onApply={(preset) => {
          actions.applyPrintPreset(regionId, preset);
          setActiveId(null);
        }}
      />
    </div>
  );
}
