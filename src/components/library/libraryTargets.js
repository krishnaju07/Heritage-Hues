/*
 * Where a library item goes when the person has not picked a target: prints
 * land on the main body of the current view, borders on the hem (the band
 * people expect first), else one already showing, else the first band drawn. Shared by the actions and by
 * the menu labels, so what the menu says is what happens.
 */

/** Hem bands across garments: 'hem-border', 'bottom-border'. */
const HEM_SLOT = /^(hem|bottom)-border$/;

/** Region ids drawn in a view, in garment order. */
function regionsInView(garment, view) {
  const drawn = new Set(garment?.views?.[view]?.regions.map((r) => r.id) ?? []);
  return garment?.regions.filter((r) => drawn.has(r.id)) ?? [];
}

/**
 * @param {object|null} garment GarmentDef
 * @param {'front'|'back'} view
 * @returns {string|null} region id
 */
export function defaultRegionId(garment, view) {
  const inView = regionsInView(garment, view);
  return (inView.find((r) => r.group === 'body') ?? inView[0])?.id ?? null;
}

/**
 * @param {object|null} project
 * @param {object|null} garment
 * @param {'front'|'back'} view
 * @returns {string|null} border slot id
 */
export function defaultBorderId(project, garment, view) {
  const ids = [...new Set(garment?.views?.[view]?.borders.map((b) => b.id) ?? [])];
  return (
    ids.find((id) => HEM_SLOT.test(id)) ??
    ids.find((id) => project?.borders?.[id]?.visible) ??
    ids[0] ??
    null
  );
}

/**
 * The region and border a library action would use right now.
 * @param {{ project: object|null, garment: object|null, selection: object, view: 'front'|'back' }} state
 */
export function resolveTargets({ project, garment, selection, view }) {
  return {
    regionId: selection?.type === 'region' ? selection.id : defaultRegionId(garment, view),
    slotId: selection?.type === 'border' ? selection.id : defaultBorderId(project, garment, view),
  };
}
