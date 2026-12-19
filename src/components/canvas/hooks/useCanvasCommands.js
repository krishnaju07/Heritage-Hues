import { useMemo } from 'react';
import { getRegionMeta, getBorderMeta } from '@/assets/garments';
import { getMotif } from '@/assets/motifs';
import { useToast } from '@/components/common';
import { createResolvers, getSourceAspect } from '@/engine/motif';
import { getLibraryAsset, projectActions, useEditorStore, useLibraryStore } from '@/stores';
import { AppError } from '@/utils';
import { placeDroppedSource } from '../lib/dropPlacement.js';
import { selectedMotifIds } from '../lib/selection.js';
import { snapPointToGrid } from '../lib/snapping.js';
import { runMenuCommand } from '../menuCommands.js';
import { commitViewportToEditor } from './useEditorViewportSync.js';

const editor = () => useEditorStore.getState();
// Reads the library store directly, so a file uploaded a moment ago already resolves.
const liveResolvers = createResolvers({ getAsset: getLibraryAsset });

/**
 * Every write the canvas makes: editor UI state (selection, hover, viewport,
 * compare position) and document edits (moves, transforms, nudges, placing
 * dropped motifs and uploads, context-menu commands). Document edits go
 * through projectActions, so each gesture is one undo step.
 *
 * @param {ReturnType<import('./useCanvasModel.js').useCanvasModel>} model
 */
export function useCanvasCommands(model) {
  const toast = useToast();
  const { getLatest } = model;

  return useMemo(() => {
    const view = () => getLatest().view;

    const placeAt = (source, garmentPoint, name) => {
      const latest = getLatest();
      const point = snapPointToGrid(garmentPoint, latest.grid);
      const box = placeDroppedSource({ point, aspect: getSourceAspect(source, liveResolvers) });
      const id = projectActions.addMotif(latest.view, { source, name, ...box });
      if (!id) {
        toast.error(new AppError('canvas/motif-limit', 'This side of the garment already holds the most motifs it can. Remove one to add another.'));
        return null;
      }
      editor().select({ type: 'motifs', ids: [id] });
      return id;
    };

    return {
      editor: {
        setViewport: commitViewportToEditor,
        setFitZoom: (zoom) => editor().setFitZoom(zoom),
        setComparePosition: (position) => editor().setCompare({ position }),
      },

      pointer: {
        select: (selection) => editor().select(selection),
        hover: (target) => editor().setHover(target),
        moveMotifs: (ids, dx, dy) => projectActions.moveMotifsBy(view(), ids, dx, dy),
      },

      clearHover: () => editor().setHover(null),

      /** Commit a Transformer resize / rotate as one step. */
      commitTransform: (changes) => projectActions.updateMotifsBatch(view(), changes),

      /** Arrow-key nudges merge into one undo step while the same motifs keep moving. */
      nudge: (ids, dx, dy) => projectActions.moveMotifsBy(view(), ids, dx, dy, { mergeKey: `canvas.nudge:${ids.join(',')}` }),

      selectionHasMovable: () => {
        const latest = getLatest();
        const ids = new Set(selectedMotifIds(latest.selection));
        return latest.motifs.some((m) => ids.has(m.id) && !m.locked);
      },

      /** Library tile dropped at a garment point. */
      placeSource: (source, garmentPoint) => {
        if (source.kind === 'motif') {
          const motif = getMotif(source.motifId);
          if (!motif) return toast.error(new AppError('canvas/unknown-motif', 'That motif is not in the library.'));
          return placeAt(source, garmentPoint, motif.name);
        }
        const asset = useLibraryStore.getState().assets.find((a) => a.id === source.assetId);
        if (!asset) return toast.error(new AppError('canvas/unknown-upload', 'That upload is no longer in your library.'));
        return placeAt(source, garmentPoint, asset.name);
      },

      /** Image files dropped: upload them to the library, then place the first at the drop point. */
      placeFiles: async (files, garmentPoint) => {
        try {
          const added = await useLibraryStore.getState().upload(files, { onError: (error) => toast.error(error) });
          if (!added.length) return;
          placeAt({ kind: 'asset', assetId: added[0].id }, garmentPoint, added[0].name);
          toast.success(added.length === 1 ? `Added “${added[0].name}” to your uploads` : `Added ${added.length} images to your uploads`);
        } catch (error) {
          toast.error(error);
        }
      },

      notifyInvalidDrop: () => toast.error(new AppError('canvas/invalid-drop', 'That item cannot be placed on the garment.')),

      /** Chip text for the hovered target. */
      labelFor: (target) => {
        const latest = getLatest();
        if (!target || !latest.garment) return null;
        if (target.type === 'region') return { label: getRegionMeta(latest.garment.id, target.id)?.label ?? target.id, detail: 'Region' };
        if (target.type === 'border') return { label: getBorderMeta(latest.garment.id, target.id)?.label ?? target.id, detail: 'Border' };
        if (target.type === 'motifs') {
          const motif = latest.motifs.find((m) => m.id === target.ids?.[0]);
          return motif ? { label: motif.name || 'Motif', detail: motif.locked ? 'Locked' : 'Motif' } : null;
        }
        return null;
      },

      /** Run a context-menu command for the target the menu opened on. */
      runMenu: (id, target, viewport) => runMenuCommand(id, { target, latest: getLatest(), viewport, toast }),
    };
  }, [getLatest, toast]);
}
