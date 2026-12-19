import { useCallback } from 'react';
import { useConfirm, useToast } from '@/components/common';
import { useCollectionStore } from '@/stores';
import { reportError } from '@/utils';

/**
 * Store actions on saved designs with the confirmations and toasts people expect. Every action
 * resolves to true on success, false when cancelled or failed (the toast has already said why).
 *
 * @returns {{
 *   rename: (meta: object, name: string) => Promise<boolean>,
 *   duplicate: (meta: object) => Promise<boolean>,
 *   move: (meta: object, collection: { id: string, name: string }|null) => Promise<boolean>,
 *   remove: (meta: object) => Promise<boolean>,
 * }}
 */
export function useDesignActions() {
  const toast = useToast();
  const confirm = useConfirm();
  const renameLook = useCollectionStore((s) => s.renameLook);
  const duplicateLook = useCollectionStore((s) => s.duplicateLook);
  const moveLook = useCollectionStore((s) => s.moveLook);
  const removeLook = useCollectionStore((s) => s.removeLook);

  const run = useCallback(
    async (task, context, success) => {
      try {
        await task();
        if (success) toast.success(success);
        return true;
      } catch (error) {
        reportError(error, context);
        toast.error(error);
        return false;
      }
    },
    [toast],
  );

  const rename = useCallback(
    (meta, name) => run(() => renameLook(meta.id, name), 'rename design', `Renamed to “${name}”`),
    [run, renameLook],
  );

  const duplicate = useCallback(
    (meta) => run(() => duplicateLook(meta.id), 'duplicate design', `“${meta.name}” duplicated`),
    [run, duplicateLook],
  );

  const move = useCallback(
    (meta, collection) =>
      run(
        () => moveLook(meta.id, collection?.id ?? null),
        'move design',
        collection ? `Moved to ${collection.name}` : 'Removed from its collection',
      ),
    [run, moveLook],
  );

  const remove = useCallback(
    async (meta) => {
      const ok = await confirm({
        title: `Delete “${meta.name}”?`,
        description: 'The design is removed from this device. This cannot be undone.',
        confirmLabel: 'Delete design',
        tone: 'danger',
      });
      if (!ok) return false;
      return run(() => removeLook(meta.id), 'delete design', `“${meta.name}” deleted`);
    },
    [confirm, run, removeLook],
  );

  return { rename, duplicate, move, remove };
}
