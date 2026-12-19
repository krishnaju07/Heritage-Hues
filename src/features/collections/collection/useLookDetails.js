import { useCallback, useState } from 'react';
import { useToast } from '@/components/common';
import { useCollectionStore } from '@/stores';
import { reportError } from '@/utils';
import { useSavedProject } from '@/features/projects/projects/useSavedProject.js';

/**
 * Save LookMeta changes (description, fabric, details, season, notes) through the collection
 * store's updateLookMeta: the model's updateLook sanitises and clamps them, a design that is open
 * in the studio changes there (one undo step, saved now), and the store's lists pick up the new
 * season and edit time.
 * @param {string} projectId
 * @param {object} patch   partial LookMeta
 * @returns {Promise<object>} the saved project
 */
export function saveLookMeta(projectId, patch) {
  return useCollectionStore.getState().updateLookMeta(projectId, patch);
}

/** State for the look-details dialog: which look is open, its current LookMeta, and save(). */
export function useLookDetails() {
  const toast = useToast();
  const [editing, setEditing] = useState(null); // ProjectMeta
  const { project } = useSavedProject(editing);

  const save = useCallback(
    async (patch) => {
      if (!editing) return false;
      try {
        await saveLookMeta(editing.id, patch);
        toast.success('Look details saved');
        return true;
      } catch (error) {
        reportError(error, 'save look details');
        toast.error(error);
        return false;
      }
    },
    [editing, toast],
  );

  return {
    editing,
    look: editing ? (project?.look ?? null) : null,
    open: (meta) => setEditing(meta),
    close: () => setEditing(null),
    save,
  };
}
