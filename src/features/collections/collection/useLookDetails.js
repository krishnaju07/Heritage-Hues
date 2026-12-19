import { useCallback, useState } from 'react';
import { useToast } from '@/components/common';
import { updateLook } from '@/model';
import { projectRepo } from '@/services';
import { useCollectionStore, useProjectStore } from '@/stores';
import { AppError, reportError } from '@/utils';
import { useSavedProject } from '@/features/projects/projects/useSavedProject.js';

/**
 * Apply LookMeta changes through the model's updateLook (which sanitises and clamps them) and
 * save. If the design is still the studio's open project, the change goes through the project
 * store (one undo step, saved now) so a later autosave cannot overwrite it; otherwise it is read
 * from and written back to the project repository.
 * @param {string} projectId
 * @param {object} patch   { description, fabric, details, season, notes }
 * @returns {Promise<object>} the saved project
 */
export async function saveLookMeta(projectId, patch) {
  const studio = useProjectStore.getState();
  if (studio.project?.id === projectId) {
    studio.apply(updateLook, patch);
    return (await useProjectStore.getState().saveNow()) ?? useProjectStore.getState().project;
  }
  const project = await projectRepo.get(projectId);
  if (!project) throw new AppError('look/missing', 'This look no longer exists on this device.');
  const next = updateLook(project, patch);
  return next === project ? project : projectRepo.save(next);
}

/**
 * State for the look-details dialog: which look is open, its current LookMeta, and save().
 * After saving, the collection store reloads so lists show the new season and edit time.
 */
export function useLookDetails() {
  const toast = useToast();
  const load = useCollectionStore((s) => s.load);
  const [editing, setEditing] = useState(null); // ProjectMeta
  const { project } = useSavedProject(editing);

  const save = useCallback(
    async (patch) => {
      if (!editing) return false;
      try {
        await saveLookMeta(editing.id, patch);
        await load();
        toast.success('Look details saved');
        return true;
      } catch (error) {
        reportError(error, 'save look details');
        toast.error(error);
        return false;
      }
    },
    [editing, load, toast],
  );

  return {
    editing,
    look: editing ? (project?.look ?? null) : null,
    open: (meta) => setEditing(meta),
    close: () => setEditing(null),
    save,
  };
}
