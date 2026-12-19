import { useMemo } from 'react';
import { useToast } from '@/components/common';
import { contrastRatio } from '@/engine/color';
import { CAPS } from '@/constants';
import { getRegionStyle } from '@/model';
import { projectActions, useEditorStore, useLibraryStore, useProjectStore } from '@/stores';
import { getErrorMessage, reportError } from '@/utils';
import { recolourWithStory } from '../lib/colorStory.js';
import { planColorStory } from '../lib/palette.js';

/*
 * The inspector's single binding to the stores. Panels call these intents;
 * nothing else in the inspector touches store internals. Every edit goes
 * through projectActions (one history entry each); `mergeKey` collapses a
 * burst of edits to the same control (typing, picker drags, arrow keys) into
 * one undo step, and multi-step edits run inside one gesture.
 */

const project = () => useProjectStore.getState().project;
const editor = () => useEditorStore.getState();

/** Show the library panel on a tab ('garments', 'uploads', a motif category …). */
function openLibrary(tab) {
  const state = editor();
  state.setPanel('library', true);
  state.setLibraryTab(tab);
}

/** Run several edits as one undo step. */
function asOneStep(run) {
  const store = useProjectStore.getState();
  store.beginGesture();
  try {
    run();
  } finally {
    store.endGesture();
  }
}

/** projectActions call with an optional merge key as the trailing options object. */
const act = (name, args, mergeKey) => (mergeKey ? projectActions[name](...args, { mergeKey }) : projectActions[name](...args));

function undoAction() {
  return { label: 'Undo', onClick: () => useProjectStore.getState().undo() };
}

/**
 * @param {ReturnType<import('./useInspectorContext.js').useInspectorContext>} ctx
 */
export function useInspectorActions(ctx) {
  const toast = useToast();
  const garment = ctx.garment;

  return useMemo(() => {
    const confirmUndoable = (message) => toast.success(message, { action: undoAction() });

    return {
      // Editor (UI state only; never in history).
      select: (selection) => editor().select(selection),
      /** Shift / Ctrl / Cmd click in the Layers tab: add or remove one motif. */
      toggleMotifSelection: (id) => editor().selectMotifs([id], { mode: 'toggle' }),
      setInspectorTab: (tab) => editor().setInspectorTab(tab),
      openLibrary,
      openGarmentLibrary: () => openLibrary('garments'),
      openUploads: () => openLibrary('uploads'),

      // Regions.
      updateRegion: (regionId, patch, mergeKey) => act('updateRegion', [regionId, patch], mergeKey),
      /** @returns {string|null} new layer id */
      addPrintLayer: (regionId, partial = {}) => projectActions.addPrintLayer(regionId, partial),
      updatePrintLayer: (regionId, layerId, patch, mergeKey) =>
        act('updatePrintLayer', [regionId, layerId, patch], mergeKey),
      removePrintLayer: (regionId, layerId) => act('removePrintLayer', [regionId, layerId]),
      /** @returns {string|null} id of the copy */
      duplicatePrintLayer: (regionId, layerId) => projectActions.duplicatePrintLayer(regionId, layerId),
      movePrintLayer: (regionId, layerId, toIndex) => act('movePrintLayer', [regionId, layerId, toIndex]),
      applyPrintPreset: (regionId, preset) => {
        act('applyPrintPreset', [regionId, preset.id]);
        confirmUndoable(`${preset.name} applied`);
      },
      copyRegionStyle: (regionId) => {
        const style = projectActions.copyRegionStyle(regionId);
        if (!style) return;
        editor().setClipboard({ kind: 'region-style', style });
        toast.info('Style copied. Select another piece and paste.');
      },
      pasteRegionStyle: (regionId) => {
        const clip = editor().clipboard;
        if (clip?.kind !== 'region-style') return;
        act('pasteRegionStyle', [regionId, clip.style]);
        confirmUndoable('Style pasted');
      },
      resetRegion: (regionId, label) => {
        act('resetRegion', [regionId]);
        confirmUndoable(`${label} reset to the original`);
      },

      // Borders.
      updateBorder: (slotId, patch, mergeKey) => act('updateBorder', [slotId, patch], mergeKey),
      updateBorderLine: (slotId, side, patch, mergeKey) => act('updateBorderLine', [slotId, side, patch], mergeKey),
      /** Adds a layer and shows the border (adding decoration to a hidden band would look broken). */
      addBorderLayer: (slotId, partial = {}) => {
        let id = null;
        asOneStep(() => {
          id = projectActions.addBorderLayer(slotId, partial);
          if (id) act('setBorderVisible', [slotId, true]);
        });
        return id;
      },
      updateBorderLayer: (slotId, layerId, patch, mergeKey) => act('updateBorderLayer', [slotId, layerId, patch], mergeKey),
      removeBorderLayer: (slotId, layerId) => act('removeBorderLayer', [slotId, layerId]),
      /** @returns {string|null} id of the copy */
      duplicateBorderLayer: (slotId, layerId) => projectActions.duplicateBorderLayer(slotId, layerId),
      moveBorderLayer: (slotId, layerId, toIndex) => act('moveBorderLayer', [slotId, layerId, toIndex]),
      applyBorderPreset: (slotId, preset) => {
        asOneStep(() => {
          act('applyBorderPreset', [slotId, preset.id]);
          act('setBorderVisible', [slotId, true]);
        });
        confirmUndoable(`${preset.name} applied`);
      },
      resetBorder: (slotId, label) => {
        act('resetBorder', [slotId]);
        confirmUndoable(`${label} reset to the original`);
      },

      // Placed motifs.
      updateMotifs: (view, ids, patch, mergeKey) => act('updateMotifs', [view, ids, patch], mergeKey),
      updateMotifsBatch: (view, changes, mergeKey) => act('updateMotifsBatch', [view, changes], mergeKey),
      moveMotifsBy: (view, ids, dx, dy, mergeKey) => act('moveMotifsBy', [view, ids, dx, dy], mergeKey),
      flipMotifs: (view, ids, axis) => act('flipMotifs', [view, ids, axis]),
      reorderMotifs: (view, ids, direction) => act('reorderMotifs', [view, ids, direction]),
      moveMotifToIndex: (view, id, toIndex) => act('moveMotifToIndex', [view, id, toIndex]),
      alignMotifs: (view, ids, alignment, bounds) =>
        act('alignMotifs', bounds ? [view, ids, alignment, { bounds }] : [view, ids, alignment]),
      distributeMotifs: (view, ids, axis) => act('distributeMotifs', [view, ids, axis]),
      groupMotifs: (view, ids) => act('groupMotifs', [view, ids]),
      ungroupMotifs: (view, ids) => act('ungroupMotifs', [view, ids]),
      removeMotifs: (view, ids) => {
        act('removeMotifs', [view, ids]);
        editor().select({ type: 'none' });
        confirmUndoable(ids.length === 1 ? 'Motif deleted' : `${ids.length} motifs deleted`);
      },
      saveMotifToLibrary: async (motif, name) => {
        try {
          await useLibraryStore.getState().saveMotif({ name, source: motif.source, colors: motif.colors });
          toast.success(`${name} saved to your motifs`);
        } catch (error) {
          reportError(error, 'inspector: save motif');
          toast.error(getErrorMessage(error, 'That motif could not be saved. Please try again.'));
        }
      },

      // Garment, fabric, stage, palette, look.
      updateFabric: (patch, mergeKey) => act('updateFabric', [patch], mergeKey),
      updateRealism: (patch, mergeKey) => act('updateRealism', [patch], mergeKey),
      updateStage: (patch, mergeKey) => act('updateStage', [patch], mergeKey),
      updateLook: (patch, mergeKey) => act('updateLook', [patch], mergeKey),
      setPalette: (colors) => act('setPalette', [colors]),
      addPaletteColor: (color) => act('addPaletteColor', [color]),
      updatePaletteColor: (index, color, mergeKey) => act('updatePaletteColor', [index, color], mergeKey),
      removePaletteColor: (index) => act('removePaletteColor', [index]),
      /** `motifs: true` (keepsake frames) recolours the placed motifs too. */
      applyColorStory: (colors, storyName, { motifs = false } = {}) => {
        if (motifs) {
          if (useProjectStore.getState().apply(recolourWithStory, colors, { motifs: true })) {
            confirmUndoable(`Recoloured with ${storyName}`);
          }
          return;
        }
        const current = project();
        const plan = planColorStory({ garment, project: current, colors, contrast: contrastRatio, cap: CAPS.paletteSize });
        if (!plan) return;
        asOneStep(() => {
          act('setPalette', [plan.palette]);
          for (const region of plan.regions) {
            if (!getRegionStyle(project(), region.regionId)) continue;
            act('updateRegion', [region.regionId, { color: region.color }]);
            for (const print of region.prints) act('updatePrintLayer', [region.regionId, print.layerId, { colors: print.colors }]);
          }
          for (const border of plan.borders) {
            act('updateBorder', [
              border.slotId,
              {
                background: border.background,
                lines: { outer: { color: border.lineColors.outer }, inner: { color: border.lineColors.inner } },
              },
            ]);
            for (const layer of border.layers) act('updateBorderLayer', [border.slotId, layer.layerId, { colors: layer.colors }]);
          }
        });
        confirmUndoable(`Recoloured with ${storyName}`);
      },
    };
  }, [toast, garment]);
}
