import { useEffect } from 'react';
import { useCollectionStore } from '@/stores';
import { reportError } from '@/utils';

/* Set once the first load has finished: later refreshes keep showing the lists they replace. */
let loadedOnce = false;

/**
 * Refresh saved designs and collections from storage whenever a site page mounts (the studio
 * may have saved changes since), and report the state. After the first successful load,
 * `status` stays 'ready' during background refreshes so lists do not flash a skeleton.
 * @returns {{ ready: boolean, status: 'loading'|'ready'|'error', error: unknown }}
 */
export function useCollectionsLoaded() {
  const rawStatus = useCollectionStore((s) => s.status);
  const error = useCollectionStore((s) => s.error);
  const load = useCollectionStore((s) => s.load);

  useEffect(() => {
    Promise.resolve(load()).catch((e) => reportError(e, 'load collections'));
  }, [load]);

  if (rawStatus === 'ready') loadedOnce = true;
  const status =
    rawStatus === 'error' ? 'error' : rawStatus === 'ready' || loadedOnce ? 'ready' : 'loading';
  return { ready: status === 'ready', status, error };
}
