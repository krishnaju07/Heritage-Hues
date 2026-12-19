import { useEffect, useState } from 'react';
import { checkPersistence } from '@/services';
import { reportError } from '@/utils';

/**
 * Whether designs survive a reload: true (IndexedDB), false (in-memory fallback, e.g. private
 * browsing) or null while unknown.
 * @returns {boolean|null}
 */
export function useStoragePersistence() {
  const [persistent, setPersistent] = useState(null);
  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => checkPersistence())
      .then((value) => {
        if (active) setPersistent(Boolean(value));
      })
      .catch((error) => reportError(error, 'storage persistence check'));
    return () => {
      active = false;
    };
  }, []);
  return persistent;
}
