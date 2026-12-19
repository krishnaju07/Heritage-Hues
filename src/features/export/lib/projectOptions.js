/*
 * Read-only views of a project + garment that the export choices are built from.
 * Pure functions over the documented data model (docs/ARCHITECTURE.md §4–§5).
 */

/** @param {object} garment @param {'front'|'back'} viewId */
function viewRegionIds(garment, viewId) {
  return new Set((garment?.views?.[viewId]?.regions ?? []).map((region) => region.id));
}

/** @param {object} garment @param {'front'|'back'} viewId */
function viewBorderIds(garment, viewId) {
  return new Set((garment?.views?.[viewId]?.borders ?? []).map((border) => border.id));
}

/** Garment views a region or border slot appears in, front first. */
function viewsOf(garment, id, pick) {
  return ['front', 'back'].filter((viewId) => pick(garment, viewId).has(id));
}

/**
 * Regions that carry at least one print layer, in garment order.
 * @param {object} project
 * @param {object} garment
 * @param {(source: object) => string} [describeSource]  readable name for a layer's source
 * @returns {Array<{ id: string, label: string, views: string[], layers: Array<{ index: number, id: string, label: string, visible: boolean }> }>}
 */
export function listPrintRegions(project, garment, describeSource = () => 'Print') {
  if (!project || !garment) return [];
  return (garment.regions ?? [])
    .map((meta) => {
      const prints = project.regions?.[meta.id]?.prints ?? [];
      return {
        id: meta.id,
        label: meta.label,
        views: viewsOf(garment, meta.id, viewRegionIds),
        layers: prints.map((layer, index) => ({
          index,
          id: layer.id,
          label: `Layer ${index + 1} · ${describeSource(layer.source)}`,
          visible: layer.visible !== false,
        })),
      };
    })
    .filter((region) => region.layers.length > 0);
}

/** A border style that would draw something: visible, and with a band, a line or a layer. */
export function borderHasArtwork(style) {
  if (!style || style.visible === false) return false;
  const hasLayer = (style.layers ?? []).some((layer) => layer.visible !== false);
  const hasLine = Boolean(style.lines?.outer?.visible || style.lines?.inner?.visible);
  return hasLayer || hasLine || Boolean(style.background);
}

/**
 * Border slots whose style draws something.
 * @returns {Array<{ id: string, label: string, views: string[], width: number }>}
 */
export function listBorderSlots(project, garment) {
  if (!project || !garment) return [];
  return (garment.borders ?? [])
    .filter((meta) => borderHasArtwork(project.borders?.[meta.id]))
    .map((meta) => ({
      id: meta.id,
      label: meta.label,
      views: viewsOf(garment, meta.id, viewBorderIds),
      width: project.borders[meta.id].width,
    }));
}

/**
 * Motifs placed on the garment, front view first, top-most first within a view.
 * @returns {Array<{ id: string, label: string, viewId: 'front'|'back', source: object, colors: object, width: number, height: number, aspect: number }>}
 */
export function listPlacedMotifs(project) {
  if (!project?.motifs) return [];
  const viewLabel = { front: 'Front', back: 'Back' };
  return ['front', 'back'].flatMap((viewId) =>
    [...(project.motifs[viewId] ?? [])].reverse().map((instance) => ({
      id: instance.id,
      label: `${instance.name || 'Motif'} · ${viewLabel[viewId]}`,
      viewId,
      source: instance.source,
      colors: instance.colors ?? {},
      width: Math.max(1, Number(instance.width) || 1),
      height: Math.max(1, Number(instance.height) || 1),
      aspect: instance.height > 0 ? instance.width / instance.height : 1,
    })),
  );
}

/** Regions with prints that appear in the given view (keepsake "feature a print" choice). */
export function printRegionsInView(regions, viewId) {
  return regions.filter((region) => region.views.includes(viewId));
}

/** Border slots that appear in the given view. */
export function borderSlotsInView(slots, viewId) {
  return slots.filter((slot) => slot.views.includes(viewId));
}
