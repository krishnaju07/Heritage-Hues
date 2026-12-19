import { CAPS } from '@/constants';
import { reportError } from '@/utils';
import { throwIfAborted } from './abort.js';

/** Look number as printed on the sheet: "01", "02" … */
export const lookNumber = (index) => String(index + 1).padStart(2, '0');

/**
 * Look sheet text the presentation cannot infer: the look's number in this presentation and
 * its title. Description, FABRIC, DETAILS and the season come from the project's own look
 * details inside the engine (resolveLookMeta), so private notes never reach a sheet.
 * @param {object} project
 * @param {number} index  position in the presentation
 */
export function lookSheetMeta(project, index) {
  return { number: lookNumber(index), title: project.name };
}

/**
 * The collection a presentation is drawn for: the project's collection, or, for a design
 * that is not filed, a stand-in named after the design (only its look sheet is kept).
 * @param {object | null} collection  Collection document (§4.6)
 * @param {object} project
 */
export function presentationCollection(collection, project) {
  return collection ?? { name: project.name, description: '', season: project.look?.season ?? null };
}

/**
 * The looks a presentation is built from, in collection order: every project of the
 * collection (the open one taken from the editor, so unsaved changes are included), or only
 * the open project when it is not filed in a collection. Looks that cannot be loaded or whose
 * garment is unknown are skipped (and logged) rather than failing the whole presentation.
 * @param {object} input
 * @param {{ projectIds: string[] } | null} input.collection
 * @param {object} input.currentProject
 * @param {(id: string) => Promise<object|null>} input.loadProject
 * @param {(garmentId: string) => object|null} input.getGarment
 * @param {AbortSignal} [input.signal]
 * @returns {Promise<Array<{ project: object, garment: object, meta: ReturnType<typeof lookSheetMeta> }>>}
 */
export async function loadPresentationLooks({ collection, currentProject, loadProject, getGarment, signal }) {
  const ids = collection?.projectIds?.length ? collection.projectIds.slice(0, CAPS.collectionLooks) : [currentProject.id];
  const looks = [];
  for (const id of ids) {
    throwIfAborted(signal);
    let project = id === currentProject.id ? currentProject : null;
    if (!project) {
      try {
        project = await loadProject(id);
      } catch (error) {
        reportError(error, `presentation look ${id}`);
        project = null;
      }
    }
    const garment = project ? getGarment(project.garmentId) : null;
    if (!project || !garment) continue;
    looks.push({ project, garment, meta: lookSheetMeta(project, looks.length) });
  }
  return looks;
}
