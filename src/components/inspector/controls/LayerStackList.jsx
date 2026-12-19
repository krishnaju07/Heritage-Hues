import { useLayerStack } from '../hooks/useLayerStack.js';
import { LayerRow } from './LayerRow.jsx';
import { ReorderableList } from './ReorderableList.jsx';
import { SourceThumb } from './SourceThumb.jsx';

/**
 * Reorderable list of print or border layers (top first) with visibility,
 * duplicate, move and remove on every row, and rename where `renameFor` is given.
 *
 * @param {object} props
 * @param {string} props.label                       accessible list name
 * @param {string} props.kind                        'print' | 'layer' (row labels)
 * @param {Array<object>} props.layers               bottom-first PrintLayer[] or BorderLayer[]
 * @param {(layer: object) => string} props.nameOf   stable callback
 * @param {(layer: object) => string} props.metaOf
 * @param {string|null} props.activeLayerId
 * @param {boolean} props.canDuplicate
 * @param {(id: string) => void} props.onActivate
 * @param {(layer: object) => void} props.onToggleVisible
 * @param {(layer: object) => void} props.onDuplicate
 * @param {(layer: object) => void} props.onRemove
 * @param {(layerId: string, toIndex: number) => void} props.onMoveTo   document index
 * @param {(id: string) => object|null} props.getAsset
 * @param {(layer: object) => { label: string, placeholder: string, maxLength: number,
 *          onCommit: (raw: string) => void }} [props.renameFor]   omit when layers cannot be renamed
 */
export function LayerStackList({
  label,
  kind,
  layers,
  nameOf,
  metaOf,
  activeLayerId,
  canDuplicate,
  onActivate,
  onToggleVisible,
  onDuplicate,
  onRemove,
  onMoveTo,
  getAsset,
  renameFor,
}) {
  const { rows, moveBy, dropOnto } = useLayerStack(layers, nameOf, onMoveTo);
  return (
    <ReorderableList
      label={label}
      items={rows}
      onDrop={dropOnto}
      onMove={moveBy}
      renderRow={(row, { onKeyDown }) => {
        const index = rows.indexOf(row);
        const { layer } = row;
        return (
          <LayerRow
            kind={kind}
            name={row.name}
            meta={metaOf(layer)}
            thumb={<SourceThumb source={layer.source} colors={layer.colors} getAsset={getAsset} />}
            active={layer.id === activeLayerId}
            visible={layer.visible}
            isFirst={index === 0}
            isLast={index === rows.length - 1}
            canDuplicate={canDuplicate}
            rename={renameFor?.(layer)}
            onKeyDown={onKeyDown}
            onActivate={() => onActivate(layer.id)}
            onToggleVisible={() => onToggleVisible(layer)}
            onDuplicate={() => onDuplicate(layer)}
            onMove={(direction) => moveBy(layer.id, direction)}
            onRemove={() => onRemove(layer)}
          />
        );
      }}
    />
  );
}
