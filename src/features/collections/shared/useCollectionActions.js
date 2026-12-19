import { useCallback } from 'react';
import { useConfirm, useToast } from '@/components/common';
import { useCollectionStore } from '@/stores';
import { reportError } from '@/utils';

/**
 * Collection create / update / delete with toasts and a confirmation before deleting.
 * `create` resolves to the new collection (or null); the others to true or false.
 */
export function useCollectionActions() {
  const toast = useToast();
  const confirm = useConfirm();
  const createCollection = useCollectionStore((s) => s.createCollection);
  const updateCollection = useCollectionStore((s) => s.updateCollection);
  const removeCollection = useCollectionStore((s) => s.removeCollection);

  const create = useCallback(
    async (values) => {
      try {
        const collection = await createCollection(values);
        toast.success(`Collection “${values.name}” created`);
        return collection ?? null;
      } catch (error) {
        reportError(error, 'create collection');
        toast.error(error);
        return null;
      }
    },
    [createCollection, toast],
  );

  const update = useCallback(
    async (collection, patch) => {
      try {
        await updateCollection(collection.id, patch);
        toast.success('Collection saved');
        return true;
      } catch (error) {
        reportError(error, 'update collection');
        toast.error(error);
        return false;
      }
    },
    [updateCollection, toast],
  );

  const remove = useCallback(
    async (collection) => {
      const count = collection.projectIds?.length ?? 0;
      const ok = await confirm({
        title: `Delete “${collection.name}”?`,
        description: count
          ? `Its ${count} ${count === 1 ? 'look stays' : 'looks stay'} in Projects, no longer filed in a collection.`
          : 'The collection is empty. This cannot be undone.',
        confirmLabel: 'Delete collection',
        tone: 'danger',
      });
      if (!ok) return false;
      try {
        await removeCollection(collection.id);
        toast.success(`“${collection.name}” deleted`);
        return true;
      } catch (error) {
        reportError(error, 'delete collection');
        toast.error(error);
        return false;
      }
    },
    [confirm, removeCollection, toast],
  );

  return { create, update, remove };
}
