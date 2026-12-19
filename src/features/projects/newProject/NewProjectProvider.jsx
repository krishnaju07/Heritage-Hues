import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FEATURES } from '@/config/brand.js';
import { buildCreateUrl } from '../lib/studioLinks.js';
import { NewProjectDialog } from './NewProjectDialog.jsx';

const NewProjectContext = createContext(null);

/**
 * Hosts one NewProjectDialog for a page, so the header button and any in-page call to action
 * ("New look", "New design") open the same dialog. With `FEATURES.garmentStudio` off
 * (docs/EXPERIENCE.md §4) there is no garment picking for visitors: the same calls go to the
 * keepsake flow at /create instead, and no dialog is mounted.
 * @param {{ children: import('react').ReactNode }} props
 */
export function NewProjectProvider({ children }) {
  const navigate = useNavigate();
  const [state, setState] = useState({ open: false, collectionId: null, garmentId: null });

  const openNewProject = useCallback(
    (options = {}) => {
      if (!FEATURES.garmentStudio) {
        navigate(buildCreateUrl());
        return;
      }
      setState({
        open: true,
        collectionId: options.collectionId ?? null,
        garmentId: options.garmentId ?? null,
      });
    },
    [navigate],
  );
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  const value = useMemo(() => ({ openNewProject }), [openNewProject]);

  return (
    <NewProjectContext.Provider value={value}>
      {children}
      {FEATURES.garmentStudio ? (
        <NewProjectDialog
          open={state.open}
          onClose={close}
          defaultCollectionId={state.collectionId}
          defaultGarmentId={state.garmentId}
        />
      ) : null}
    </NewProjectContext.Provider>
  );
}

/**
 * Start something new: `openNewProject({ collectionId?, garmentId? })` opens the new-design
 * dialog, or goes to /create when the garment studio is switched off.
 * @returns {{ openNewProject: (options?: { collectionId?: string|null, garmentId?: string|null }) => void }}
 */
export function useNewProject() {
  const context = useContext(NewProjectContext);
  if (!context)
    throw new Error('useNewProject() must be used inside <SitePage> or <NewProjectProvider>.');
  return context;
}
