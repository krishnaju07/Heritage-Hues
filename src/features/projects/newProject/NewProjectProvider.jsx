import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { NewProjectDialog } from './NewProjectDialog.jsx';

const NewProjectContext = createContext(null);

/**
 * Hosts one NewProjectDialog for a page, so the header button and any in-page call to action
 * ("Open the Atelier", "New look") open the same dialog.
 * @param {{ children: import('react').ReactNode }} props
 */
export function NewProjectProvider({ children }) {
  const [state, setState] = useState({ open: false, collectionId: null, garmentId: null });

  const openNewProject = useCallback((options = {}) => {
    setState({
      open: true,
      collectionId: options.collectionId ?? null,
      garmentId: options.garmentId ?? null,
    });
  }, []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  const value = useMemo(() => ({ openNewProject }), [openNewProject]);

  return (
    <NewProjectContext.Provider value={value}>
      {children}
      <NewProjectDialog
        open={state.open}
        onClose={close}
        defaultCollectionId={state.collectionId}
        defaultGarmentId={state.garmentId}
      />
    </NewProjectContext.Provider>
  );
}

/**
 * Open the new-design dialog: `openNewProject({ collectionId?, garmentId? })`.
 * @returns {{ openNewProject: (options?: { collectionId?: string|null, garmentId?: string|null }) => void }}
 */
export function useNewProject() {
  const context = useContext(NewProjectContext);
  if (!context)
    throw new Error('useNewProject() must be used inside <SitePage> or <NewProjectProvider>.');
  return context;
}
