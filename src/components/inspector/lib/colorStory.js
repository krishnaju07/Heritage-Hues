import { getGarment } from '@/assets/garments';
import { CAPS } from '@/constants';
import { contrastRatio } from '@/engine/color';
import { operations } from '@/model';
import { planColorStory, slotColorsFor } from './palette.js';

const VIEW_IDS = ['front', 'back'];

/**
 * Pure model operation: recolour a design with a colour story. Sets the
 * palette, dyes every region and border (planColorStory) and, with
 * `motifs: true` (keepsake frames), recolours the placed motifs too so they
 * stay legible on the field. Run it through `useProjectStore.apply` for one
 * undo step, or call it directly on a fresh project.
 *
 * @param {object} project
 * @param {string[]} colors   the story's colours, lead first
 * @param {{ motifs?: boolean }} [options]
 * @returns {object} the next project (the same object when nothing applies)
 */
export function recolourWithStory(project, colors, { motifs = false } = {}) {
  const garment = getGarment(project?.garmentId);
  const plan = planColorStory({ garment, project, colors, contrast: contrastRatio, cap: CAPS.paletteSize });
  if (!plan) return project;
  let next = operations.setPalette(project, plan.palette);
  for (const region of plan.regions) {
    if (!next.regions?.[region.regionId]) continue;
    next = operations.updateRegion(next, region.regionId, { color: region.color });
    for (const print of region.prints) {
      next = operations.updatePrintLayer(next, region.regionId, print.layerId, { colors: print.colors });
    }
  }
  for (const border of plan.borders) {
    if (!next.borders?.[border.slotId]) continue;
    next = operations.updateBorder(next, border.slotId, {
      background: border.background,
      lines: { outer: { color: border.lineColors.outer }, inner: { color: border.lineColors.inner } },
    });
    for (const layer of border.layers) {
      next = operations.updateBorderLayer(next, border.slotId, layer.layerId, { colors: layer.colors });
    }
  }
  if (motifs) {
    const ground = plan.regions[0]?.color ?? plan.palette[0];
    for (const view of VIEW_IDS) {
      (next.motifs?.[view] ?? []).forEach((motif, index) => {
        next = operations.updateMotif(next, view, motif.id, {
          colors: slotColorsFor(ground, plan.palette, index + 1, contrastRatio),
        });
      });
    }
  }
  return next;
}

/** The colour story whose colours the palette matches exactly, if any. */
export function activeStoryId(palette, stories) {
  const lowered = (palette ?? []).map((c) => String(c).toLowerCase());
  return (
    stories.find(
      (story) => story.colors.length === lowered.length && story.colors.every((c, i) => c.toLowerCase() === lowered[i]),
    )?.id ?? null
  );
}
