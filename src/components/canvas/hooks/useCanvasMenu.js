import { useCallback, useMemo, useState } from 'react';
import { getBorderMeta, getRegionMeta } from '@/assets/garments';
import { useEditorStore } from '@/stores';
import { buildContextMenu } from '../lib/contextMenuModel.js';
import { hitTestCanvas } from '../lib/hitTest.js';
import { selectedMotifIds, selectionOnMotifPress } from '../lib/selection.js';
import { screenToGarment } from '../lib/viewportMath.js';

const fromSelection = (selection) => {
  if (selection?.type === 'motifs' && selection.ids.length) return { type: 'motif', id: selection.ids[0] };
  if (selection?.type === 'region' || selection?.type === 'border') return { type: selection.type, id: selection.id };
  return { type: 'none' };
};

/**
 * The canvas context menu: works out what was right-clicked (or, from the
 * keyboard, what is selected) when the menu opens, selects a right-clicked
 * motif like design tools do, and builds the entries for it.
 *
 * @param {{ container: HTMLElement|null, stageRef: object, viewport: object, model: object, commands: object }} input
 * @returns {{ onOpenChange: (open: boolean, event?: Event) => void, entries: object[], run: (id: string) => void }}
 */
export function useCanvasMenu({ container, stageRef, viewport, model, commands }) {
  const [target, setTarget] = useState({ hit: { type: 'none' }, point: null });
  const { getLatest, selection, clipboard, project, garment, motifs } = model;

  const onOpenChange = useCallback(
    (open, event) => {
      if (!open) return;
      const latest = getLatest();
      if (event?.type !== 'contextmenu' || !container) {
        setTarget({ hit: fromSelection(latest.selection), point: null });
        return;
      }
      const rect = container.getBoundingClientRect();
      const local = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      const point = screenToGarment(local, viewport.get());
      const hit = hitTestCanvas({ stage: stageRef.current, point: local, garmentPoint: point, garment: latest.garment, view: latest.view, project: latest.project });
      if (hit.type === 'motif' && !selectedMotifIds(latest.selection).includes(hit.id)) {
        const press = selectionOnMotifPress({ selectedIds: [], hitId: hit.id, instances: latest.motifs, additive: false });
        useEditorStore.getState().select({ type: 'motifs', ids: press.ids });
      }
      setTarget({ hit: hit.type === 'transformer' ? fromSelection(latest.selection) : hit, point });
    },
    [container, getLatest, stageRef, viewport],
  );

  const entries = useMemo(() => {
    const ids = new Set(selectedMotifIds(selection));
    const selectedMotifs = motifs.filter((m) => ids.has(m.id));
    const groups = new Set(selectedMotifs.map((m) => m.groupId).filter(Boolean));
    const hit = target.hit;
    return buildContextMenu({
      hit,
      selectedMotifs,
      labels: {
        regionLabel: hit.type === 'region' ? getRegionMeta(garment?.id, hit.id)?.label : undefined,
        borderLabel: hit.type === 'border' ? getBorderMeta(garment?.id, hit.id)?.label : undefined,
      },
      clipboard: {
        motifs: clipboard?.kind === 'motifs',
        regionStyle: clipboard?.kind === 'region-style',
        borderStyle: clipboard?.kind === 'border-style',
      },
      flags: {
        canGroup: selectedMotifs.length >= 2 && !(groups.size === 1 && selectedMotifs.every((m) => m.groupId)),
        canUngroup: groups.size > 0,
        regionHasPrints: hit.type === 'region' && (project?.regions?.[hit.id]?.prints?.length ?? 0) > 0,
        borderVisible: hit.type === 'border' ? project?.borders?.[hit.id]?.visible !== false : undefined,
      },
    });
  }, [target, selection, motifs, clipboard, project, garment]);

  const run = useCallback((id) => commands.runMenu(id, target, viewport), [commands, target, viewport]);

  return { onOpenChange, entries, run };
}
