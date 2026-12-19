import { useCallback, useMemo } from 'react';
import { getGarment } from '@/assets/garments';
import { useToast } from '@/components/common';
import { recolourWithStory } from '@/components/inspector/lib/colorStory.js';
import { getBorderStyle } from '@/model';
import { projectActions, useEditorStore, useProjectStore } from '@/stores';

const undo = () => ({ label: 'Undo', onClick: () => useProjectStore.getState().undo() });
const project = () => useProjectStore.getState().project;
const select = (selection) => useEditorStore.getState().select(selection);

/** Several edits as one undo step. */
function asOneStep(run) {
  const store = useProjectStore.getState();
  store.beginGesture();
  try {
    run();
  } finally {
    store.endGesture();
  }
}

/**
 * The regions and border slots a frame draws on its front (the studio shows
 * the front only): the field and, on frames with a window, the panel.
 * @param {object|null} garment  frame GarmentDef
 */
export function frameTargets(garment) {
  const front = garment?.views?.front;
  const drawnRegions = new Set(front?.regions.map((r) => r.id) ?? []);
  const drawnBorders = new Set(front?.borders.map((b) => b.id) ?? []);
  return {
    regions: (garment?.regions ?? []).filter((r) => drawnRegions.has(r.id)),
    borders: (garment?.borders ?? []).filter((b) => drawnBorders.has(b.id)),
  };
}

/**
 * What the frame studio's building blocks do to the open keepsake. Every
 * action is one undo step, selects what it changed so the inspector follows,
 * and confirms with an Undo toast.
 */
export function useFrameBlockActions() {
  const toast = useToast();

  const applyStory = useCallback(
    (story) => {
      const changed = useProjectStore.getState().apply(recolourWithStory, story.colors, { motifs: true });
      if (changed) toast.success(`Recoloured with ${story.name}`, { action: undo() });
      return changed;
    },
    [toast],
  );

  const applyPrint = useCallback(
    (preset, regionId) => {
      const current = project();
      if (!preset || !current?.regions?.[regionId]) return false;
      asOneStep(() => {
        projectActions.applyPrintPreset(regionId, preset.id);
        if (!project().regions[regionId].visible) projectActions.setRegionVisible(regionId, true);
      });
      const label = getGarment(current.garmentId)?.regions.find((r) => r.id === regionId)?.label ?? 'frame';
      select({ type: 'region', id: regionId });
      toast.success(`${preset.name} on the ${label.toLowerCase()}`, { action: undo() });
      return true;
    },
    [toast],
  );

  const applyBorder = useCallback(
    (preset, slotId) => {
      const current = project();
      if (!preset || !current?.borders?.[slotId]) return false;
      asOneStep(() => {
        projectActions.applyBorderPreset(slotId, preset.id);
        if (!getBorderStyle(project(), slotId)?.visible) projectActions.setBorderVisible(slotId, true);
      });
      select({ type: 'border', id: slotId });
      toast.success(`${preset.name} added`, { action: undo() });
      return true;
    },
    [toast],
  );

  const removeBorder = useCallback(
    (slotId) => {
      const changed = projectActions.setBorderVisible(slotId, false);
      if (changed) {
        select({ type: 'none' });
        toast.success('Border removed', { action: undo() });
      }
      return changed;
    },
    [toast],
  );

  return useMemo(
    () => ({ applyStory, applyPrint, applyBorder, removeBorder }),
    [applyStory, applyPrint, applyBorder, removeBorder],
  );
}
