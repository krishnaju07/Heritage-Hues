import { useCallback } from 'react';
import { Plus, Spline } from 'lucide-react';
import { Button, EmptyState, IconButton } from '@/components/common';
import { CAPS } from '@/constants';
import { InspectorSection } from '../InspectorSection.jsx';
import { LayerStackList } from '../controls/LayerStackList.jsx';
import { getSourceName } from '../lib/sources.js';

const MODE_LABEL = { motif: 'Motifs along the edge', strip: 'Artwork strip' };
const metaOf = (layer) => MODE_LABEL[layer.mode] ?? layer.mode;

/**
 * Decorative layers of a border band (top of the list = painted last).
 * @param {{ slotId: string, border: object, activeLayerId: string|null, onActivate: (id: string) => void,
 *           lookups: object, actions: object }} props
 */
export function BorderLayersSection({ slotId, border, activeLayerId, onActivate, lookups, actions }) {
  const layers = border.layers;
  const atCap = layers.length >= CAPS.borderLayers;
  const nameOf = useCallback((layer) => getSourceName(layer.source, lookups), [lookups]);

  const addLayer = () => {
    const id = actions.addBorderLayer(slotId);
    if (id) onActivate(id);
  };

  return (
    <InspectorSection
      id="border-layers"
      title="Decoration"
      summary={`${layers.length} of ${CAPS.borderLayers}`}
      actions={
        <IconButton
          icon={Plus}
          size="sm"
          label={atCap ? `Up to ${CAPS.borderLayers} layers per border` : 'Add decorative layer'}
          disabled={atCap}
          onClick={addLayer}
        />
      }
    >
      {layers.length === 0 ? (
        <EmptyState
          size="sm"
          titleAs="h4"
          icon={Spline}
          title="A plain band"
          description="Add motifs that walk along the edge, or pick a border preset below."
          action={
            <Button variant="secondary" size="sm" icon={Plus} onClick={addLayer}>
              Add motifs
            </Button>
          }
        />
      ) : (
        <LayerStackList
          label="Border layers, top first"
          kind="layer"
          layers={layers}
          nameOf={nameOf}
          metaOf={metaOf}
          activeLayerId={activeLayerId}
          canDuplicate={!atCap}
          getAsset={lookups.getAsset}
          onActivate={onActivate}
          onToggleVisible={(layer) => actions.updateBorderLayer(slotId, layer.id, { visible: !layer.visible })}
          onDuplicate={(layer) => {
            const id = actions.duplicateBorderLayer(slotId, layer.id);
            if (id) onActivate(id);
          }}
          onRemove={(layer) => actions.removeBorderLayer(slotId, layer.id)}
          onMoveTo={(layerId, toIndex) => actions.moveBorderLayer(slotId, layerId, toIndex)}
        />
      )}
    </InspectorSection>
  );
}
