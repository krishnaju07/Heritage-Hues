import { useEffect, useMemo } from 'react';
import { createResolvers } from '@/engine/motif';
import { useLibraryStore } from '@/stores';
import { reportError } from '@/utils';

/**
 * Engine resolvers backed by the user library (uploads), so renders can draw
 * uploaded motifs. Loads the library once if nobody has yet. The returned
 * object changes only when the uploads change, which is what tells renders to
 * refresh.
 * @returns {object} Resolvers (§8.3)
 */
export function useLibraryResolvers() {
  const assets = useLibraryStore((s) => s.assets);
  const status = useLibraryStore((s) => s.status);

  useEffect(() => {
    if (status !== 'idle') return;
    Promise.resolve(useLibraryStore.getState().load()).catch((error) => reportError(error, 'library load'));
  }, [status]);

  return useMemo(() => {
    const byId = new Map((assets ?? []).map((asset) => [asset.id, asset]));
    return createResolvers({ getAsset: (id) => byId.get(id) ?? null });
  }, [assets]);
}
