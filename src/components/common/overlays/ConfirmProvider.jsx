import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from './ConfirmDialog.jsx';

const ConfirmContext = createContext(null);

/**
 * @typedef {object} ConfirmOptions
 * @property {string} title
 * @property {string} [description]
 * @property {string} [confirmLabel]
 * @property {string} [cancelLabel]
 * @property {'default' | 'danger'} [tone]
 */

/** Accept a plain string as the title; reject anything without one. */
export function normalizeConfirmOptions(input) {
  const options = typeof input === 'string' ? { title: input } : { ...(input ?? {}) };
  if (typeof options.title !== 'string' || options.title.trim() === '') {
    throw new Error('confirm() needs a title.');
  }
  return {
    title: options.title,
    description: options.description,
    confirmLabel: options.confirmLabel ?? 'Confirm',
    cancelLabel: options.cancelLabel ?? 'Cancel',
    tone: options.tone === 'danger' ? 'danger' : 'default',
  };
}

/**
 * Hosts one ConfirmDialog for the app. Requests queue up and are shown one at
 * a time; pending requests resolve `false` if the provider unmounts.
 * @param {{ children: import('react').ReactNode }} props
 */
export function ConfirmProvider({ children }) {
  const [queue, setQueue] = useState([]);
  const queueRef = useRef(queue);
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  const confirm = useCallback((input) => {
    let options;
    try {
      options = normalizeConfirmOptions(input);
    } catch (error) {
      return Promise.reject(error);
    }
    return new Promise((resolve) => {
      const request = { options, resolve, settled: false };
      setQueue((current) => [...current, request]);
    });
  }, []);

  const settle = useCallback((result) => {
    const request = queueRef.current[0];
    // A double click must not settle the next request in the queue.
    if (!request || request.settled) return;
    request.settled = true;
    request.resolve(result);
    setQueue((current) => current.filter((item) => item !== request));
  }, []);

  useEffect(
    () => () => {
      queueRef.current.forEach((request) => request.resolve(false));
    },
    [],
  );

  const active = queue[0] ?? null;
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmDialog
        open={Boolean(active)}
        {...(active?.options ?? { title: '' })}
        onConfirm={() => settle(true)}
        onCancel={() => settle(false)}
      />
    </ConfirmContext.Provider>
  );
}

/**
 * Ask a yes/no question; resolves `true` on confirm and `false` on cancel,
 * Escape or scrim press.
 *
 * ```js
 * const confirm = useConfirm();
 * if (await confirm({ title: 'Delete this look?', description: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' })) remove();
 * ```
 * @returns {(options: ConfirmOptions | string) => Promise<boolean>}
 */
export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm() must be used inside <ConfirmProvider> (see src/app/providers.jsx).');
  return confirm;
}
