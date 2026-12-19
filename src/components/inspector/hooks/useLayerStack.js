import { useMemo } from 'react';
import { reorderByDrop, toStack } from '../lib/layerOrder.js';

/**
 * Top-first rows plus reorder handlers for a bottom-first layer array.
 * `move(layerId, toIndex)` receives a document index (0 = bottom).
 * @param {Array<{ id: string }>} layers
 * @param {(layer: object) => string} nameOf
 * @param {(layerId: string, toIndex: number) => void} move
 */
export function useLayerStack(layers, nameOf, move) {
  const rows = useMemo(
    () => toStack(layers).map(({ item }) => ({ id: item.id, name: nameOf(item), layer: item })),
    [layers, nameOf],
  );

  const moveBy = (layerId, direction) => {
    const index = layers.findIndex((l) => l.id === layerId);
    // On screen "up" is higher in the stack: a larger document index.
    if (index >= 0) move(layerId, direction === 'up' ? index + 1 : index - 1);
  };

  const dropOnto = (draggedId, targetId, position) => {
    const ids = layers.map((l) => l.id);
    const next = reorderByDrop(ids, draggedId, targetId, position);
    if (next !== ids) move(draggedId, next.indexOf(draggedId));
  };

  return { rows, moveBy, dropOnto };
}
