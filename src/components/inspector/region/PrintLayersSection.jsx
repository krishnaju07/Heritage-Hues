import { useCallback } from 'react';
import { Layers, Plus } from 'lucide-react';
import { Button, EmptyState, IconButton } from '@/components/common';
import { CAPS, REPEAT_TYPES } from '@/constants';
import { InspectorSection } from '../InspectorSection.jsx';
import { LayerStackList } from '../controls/LayerStackList.jsx';
import { LAYER_NAME_LENGTH, layerDisplayName, renameLayerPatch } from '../lib/layerName.js';
import { getSourceName } from '../lib/sources.js';

const repeatLabel = (id) => REPEAT_TYPES.find((r) => r.id === id)?.label ?? id;
const repeatMeta = (layer) => `${repeatLabel(layer.repeat)} · ${Math.round(layer.size)} px`;

/**
 * The print layers stacked on a region (top of the list = painted last).
 * Rows show the layer's own name, or its artwork's name until renamed.
 * @param {object} props
 * @param {string} props.regionId
 * @param {object} props.region                RegionStyle
 * @param {string|null} props.activeLayerId
 * @param {(id: string) => void} props.onActivate
 * @param {object} props.lookups                { getMotif, getAsset }
 * @param {object} props.actions
 */
export function PrintLayersSection({ regionId, region, activeLayerId, onActivate, lookups, actions }) {
  const prints = region.prints;
  const atCap = prints.length >= CAPS.printLayersPerRegion;
  const artworkName = useCallback((layer) => getSourceName(layer.source, lookups), [lookups]);
  const nameOf = useCallback((layer) => layerDisplayName(layer, artworkName(layer)), [artworkName]);
  // A renamed layer keeps its artwork visible on the second line.
  const metaOf = (layer) => {
    const artwork = artworkName(layer);
    return nameOf(layer) === artwork ? repeatMeta(layer) : `${artwork} · ${repeatMeta(layer)}`;
  };

  const addPrint = () => {
    const id = actions.addPrintLayer(regionId);
    if (id) onActivate(id);
  };

  return (
    <InspectorSection
      id="region-prints"
      title="Prints"
      summary={`${prints.length} of ${CAPS.printLayersPerRegion}`}
      actions={
        <IconButton
          icon={Plus}
          size="sm"
          label={atCap ? `Up to ${CAPS.printLayersPerRegion} prints per piece` : 'Add print'}
          disabled={atCap}
          onClick={addPrint}
        />
      }
    >
      {prints.length === 0 ? (
        <EmptyState
          size="sm"
          titleAs="h4"
          icon={Layers}
          title="No prints yet"
          description="Add a print to repeat a motif across this piece, or start from a preset below."
          action={
            <Button variant="secondary" size="sm" icon={Plus} onClick={addPrint}>
              Add print
            </Button>
          }
        />
      ) : (
        <LayerStackList
          label="Print layers, top first"
          kind="print"
          layers={prints}
          nameOf={nameOf}
          metaOf={metaOf}
          activeLayerId={activeLayerId}
          canDuplicate={!atCap}
          getAsset={lookups.getAsset}
          onActivate={onActivate}
          onToggleVisible={(layer) => actions.updatePrintLayer(regionId, layer.id, { visible: !layer.visible })}
          onDuplicate={(layer) => {
            const id = actions.duplicatePrintLayer(regionId, layer.id);
            if (id) onActivate(id);
          }}
          onRemove={(layer) => actions.removePrintLayer(regionId, layer.id)}
          onMoveTo={(layerId, toIndex) => actions.movePrintLayer(regionId, layerId, toIndex)}
          renameFor={(layer) => ({
            label: 'Print layer name',
            placeholder: artworkName(layer),
            maxLength: LAYER_NAME_LENGTH,
            onCommit: (raw) => {
              const patch = renameLayerPatch(layer, raw, artworkName(layer));
              if (patch) actions.updatePrintLayer(regionId, layer.id, patch);
            },
          })}
        />
      )}
    </InspectorSection>
  );
}
