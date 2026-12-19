import { createDefaultBorders, createDefaultRegions, isDeepEqual } from '@/model';

const IGNORE_IDS = new Set(['id']);

/**
 * What switching garment would throw away. changeGarment keeps the styles of
 * regions and border slots both garments share; the others restart from the
 * new garment's defaults. Only styles the person actually changed count as a
 * loss (an untouched default region is not worth a confirmation).
 *
 * @param {object} project          the open Project
 * @param {object} currentGarment   GarmentDef of project.garmentId
 * @param {object} nextGarment      GarmentDef being switched to
 * @returns {{ regions: string[], borders: string[], count: number }} labels of the customised parts that would be reset
 */
export function garmentSwitchLosses(project, currentGarment, nextGarment) {
  if (!project || !currentGarment || !nextGarment || currentGarment.id === nextGarment.id) {
    return { regions: [], borders: [], count: 0 };
  }
  const keepRegions = new Set(nextGarment.regions.map((r) => r.id));
  const keepBorders = new Set(nextGarment.borders.map((b) => b.id));
  const defaultRegions = createDefaultRegions(currentGarment);
  const defaultBorders = createDefaultBorders(currentGarment);

  const customised = (styles, defaults, id) =>
    Object.hasOwn(styles ?? {}, id) && !isDeepEqual(styles[id], defaults[id], IGNORE_IDS);

  const regions = currentGarment.regions
    .filter((r) => !keepRegions.has(r.id) && customised(project.regions, defaultRegions, r.id))
    .map((r) => r.label);
  const borders = currentGarment.borders
    .filter((b) => !keepBorders.has(b.id) && customised(project.borders, defaultBorders, b.id))
    .map((b) => b.label);
  return { regions, borders, count: regions.length + borders.length };
}

/** "Front body, Collar and 2 more" for the confirmation text. */
export function summariseLabels(labels, max = 3) {
  if (labels.length <= max) {
    return labels.length > 1
      ? `${labels.slice(0, -1).join(', ')} and ${labels.at(-1)}`
      : (labels[0] ?? '');
  }
  return `${labels.slice(0, max).join(', ')} and ${labels.length - max} more`;
}
