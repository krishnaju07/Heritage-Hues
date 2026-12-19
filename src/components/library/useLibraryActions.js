import { useCallback, useMemo } from 'react';
import { getBorderMeta, getGarment, getRegionMeta, isFrame } from '@/assets/garments';
import { useConfirm, useToast } from '@/components/common';
import { CAPS, LIMITS } from '@/constants';
import { getSilhouetteBounds } from '@/engine/garment';
import { getSourceAspect } from '@/engine/motif';
import { useLibraryResolvers } from '@/components/preview';
import { canAddMotifs, getBorderStyle, getRegionStyle } from '@/model';
import { projectActions, useEditorStore, useProjectStore } from '@/stores';
import { garmentSwitchLosses, summariseLabels } from './garmentSwitch.js';
import { defaultBorderId, defaultRegionId } from './libraryTargets.js';

/** Where a motif added from the library lands: the garment's chest line, centred. */
const CHEST_LINE = 0.38;

function snapshot() {
  const { project } = useProjectStore.getState();
  const { selection, view } = useEditorStore.getState();
  const garment = getGarment(project?.garmentId);
  return {
    project,
    garment,
    selection: selection ?? { type: 'none' },
    view: view === 'back' ? 'back' : 'front',
  };
}

const select = (selection) => useEditorStore.getState().select(selection);

/**
 * What the library can do to the open design. Every action reads the latest
 * store state when it runs (no stale closures), records one undo step through
 * projectActions, selects what it changed so the inspector follows, and
 * explains itself with a toast when it chose a target for the person.
 */
export function useLibraryActions() {
  const toast = useToast();
  const confirm = useConfirm();
  const resolvers = useLibraryResolvers();

  /** Place a motif or upload on the garment, centred on the chest line. */
  const addToGarment = useCallback(
    (source, { colors = null, name } = {}) => {
      const { project, garment, view } = snapshot();
      if (!project || !garment) return false;
      if (!canAddMotifs(project, view)) {
        toast.error(
          `This side already holds ${CAPS.motifsPerView} motifs. Remove some to add more.`,
        );
        return false;
      }
      // A keepsake frame takes the motif in its middle; a garment on its chest line.
      const frame = isFrame(garment) && garment.bounds;
      const bounds = frame ? garment.bounds : getSilhouetteBounds(garment, view);
      const aspect = getSourceAspect(source, resolvers) || 1;
      const long = LIMITS.motifSize.default;
      const width = aspect >= 1 ? long : long * aspect;
      const height = aspect >= 1 ? long / aspect : long;
      const id = projectActions.addMotif(view, {
        source,
        ...(colors ? { colors } : {}),
        ...(name ? { name } : {}),
        x: bounds.x + bounds.width / 2,
        y: bounds.y + bounds.height * (frame ? 0.5 : CHEST_LINE),
        width,
        height,
      });
      if (!id) {
        toast.error('That motif could not be placed. Try another one.');
        return false;
      }
      select({ type: 'motifs', ids: [id] });
      return true;
    },
    [resolvers, toast],
  );

  /** Use a motif as the print of the selected (or main) region. */
  const fillRegion = useCallback(
    (source, { colors = null, regionId: explicit } = {}) => {
      const { project, garment, selection, view } = snapshot();
      if (!project || !garment) return false;
      const regionId =
        explicit ?? (selection.type === 'region' ? selection.id : defaultRegionId(garment, view));
      if (!regionId) return false;
      const style = getRegionStyle(project, regionId);
      const top = style?.prints?.at(-1);
      if (top) projectActions.updatePrintLayer(regionId, top.id, { source, colors, visible: true });
      else projectActions.addPrintLayer(regionId, { source, ...(colors ? { colors } : {}) });
      if (style && !style.visible) projectActions.setRegionVisible(regionId, true);
      select({ type: 'region', id: regionId });
      if (selection.type !== 'region') {
        toast.info(
          `Printed on ${getRegionMeta(project.garmentId, regionId)?.label ?? 'the garment'}. Click another part to choose where.`,
        );
      }
      return true;
    },
    [toast],
  );

  /** Use a motif along the selected (or first) border band. */
  const decorateBorder = useCallback(
    (source, { colors = null, slotId: explicit } = {}) => {
      const { project, garment, selection, view } = snapshot();
      if (!project || !garment) return false;
      const slotId =
        explicit ??
        (selection.type === 'border' ? selection.id : defaultBorderId(project, garment, view));
      if (!slotId) {
        toast.info('This garment has no border on this side. Flip to the other view to add one.');
        return false;
      }
      const style = getBorderStyle(project, slotId);
      const top = style?.layers?.at(-1);
      if (top) projectActions.updateBorderLayer(slotId, top.id, { source, colors, visible: true });
      else
        projectActions.addBorderLayer(slotId, {
          source,
          mode: 'motif',
          ...(colors ? { colors } : {}),
        });
      if (!style?.visible) projectActions.setBorderVisible(slotId, true);
      select({ type: 'border', id: slotId });
      if (selection.type !== 'border') {
        toast.info(
          `Added to the ${getBorderMeta(project.garmentId, slotId)?.label.toLowerCase() ?? 'border'}.`,
        );
      }
      return true;
    },
    [toast],
  );

  /**
   * The tile's main action: fill the selected region, decorate the selected
   * border, or place the motif on the garment when nothing is selected.
   */
  const applySource = useCallback(
    (source, options = {}) => {
      const { selection } = snapshot();
      if (selection.type === 'region') return fillRegion(source, options);
      if (selection.type === 'border') return decorateBorder(source, options);
      return addToGarment(source, options);
    },
    [addToGarment, fillRegion, decorateBorder],
  );

  const applyPrintPreset = useCallback(
    (preset) => {
      const { project, garment, selection, view } = snapshot();
      if (!project || !garment || !preset) return false;
      const regionId = selection.type === 'region' ? selection.id : defaultRegionId(garment, view);
      if (!regionId) return false;
      projectActions.applyPrintPreset(regionId, preset.id);
      select({ type: 'region', id: regionId });
      if (selection.type !== 'region') {
        toast.info(
          `${preset.name} applied to ${getRegionMeta(project.garmentId, regionId)?.label ?? 'the garment'}.`,
        );
      }
      return true;
    },
    [toast],
  );

  const applyBorderPreset = useCallback(
    (preset) => {
      const { project, garment, selection, view } = snapshot();
      if (!project || !garment || !preset) return false;
      const slotId =
        selection.type === 'border' ? selection.id : defaultBorderId(project, garment, view);
      if (!slotId) {
        toast.info('This garment has no border on this side. Flip to the other view to add one.');
        return false;
      }
      projectActions.applyBorderPreset(slotId, preset.id);
      if (!getBorderStyle(useProjectStore.getState().project, slotId)?.visible)
        projectActions.setBorderVisible(slotId, true);
      select({ type: 'border', id: slotId });
      if (selection.type !== 'border') {
        toast.info(
          `${preset.name} applied to the ${getBorderMeta(project.garmentId, slotId)?.label.toLowerCase() ?? 'border'}.`,
        );
      }
      return true;
    },
    [toast],
  );

  const setTexture = useCallback((texture) => {
    if (!texture) return false;
    projectActions.updateFabric({ textureId: texture.id });
    return true;
  }, []);

  /** Switch garment, confirming first when customised parts would be reset. */
  const switchGarment = useCallback(
    async (nextGarment) => {
      const { project, garment } = snapshot();
      if (!project || !garment || !nextGarment || nextGarment.id === garment.id) return false;
      const losses = garmentSwitchLosses(project, garment, nextGarment);
      if (losses.count > 0) {
        const parts = summariseLabels(
          [...losses.regions, ...losses.borders].map((label) => label.toLowerCase()),
        );
        const ok = await confirm({
          title: `Switch to the ${nextGarment.name.toLowerCase()}?`,
          description: `The ${nextGarment.name.toLowerCase()} has no ${parts}, so ${losses.count === 1 ? 'that styling' : 'their styling'} will be reset. Shared parts and placed motifs carry over, and you can undo.`,
          confirmLabel: `Switch to ${nextGarment.name.toLowerCase()}`,
        });
        if (!ok) return false;
      }
      projectActions.changeGarment(nextGarment.id);
      select({ type: 'none' });
      toast.success(`Now designing a ${nextGarment.name.toLowerCase()}.`);
      return true;
    },
    [confirm, toast],
  );

  return useMemo(
    () => ({
      addToGarment,
      fillRegion,
      decorateBorder,
      applySource,
      applyPrintPreset,
      applyBorderPreset,
      setTexture,
      switchGarment,
      resolvers,
    }),
    [
      addToGarment,
      fillRegion,
      decorateBorder,
      applySource,
      applyPrintPreset,
      applyBorderPreset,
      setTexture,
      switchGarment,
      resolvers,
    ],
  );
}
