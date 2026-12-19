import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Rename state of one layer row. `triggerRef` goes on the row's main button;
 * finishing from the keyboard (Enter / Escape) puts focus back on it, while
 * finishing by a blur leaves focus wherever the person moved it.
 */
export function useRowRename() {
  const [renaming, setRenaming] = useState(false);
  const triggerRef = useRef(null);
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (!renaming && restoreFocus.current) {
      restoreFocus.current = false;
      triggerRef.current?.focus();
    }
  }, [renaming]);

  const start = useCallback(() => setRenaming(true), []);
  const finish = useCallback((restore) => {
    restoreFocus.current = restore;
    setRenaming(false);
  }, []);

  return { renaming, start, finish, triggerRef };
}
