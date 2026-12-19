import { createContext, useCallback, useContext, useMemo, useState } from 'react';

/*
 * Dialog state for the studio (Export Studio, New project, Shortcuts). It is
 * page-local UI, so it lives in a context rather than editorStore: the top bar,
 * the phone tab bar, shortcuts and coach marks all open the same dialogs.
 */

const EditorUiContext = createContext(null);

/** @typedef {'keepsakes'|'files'} ExportTab */

/**
 * @typedef {object} EditorUi
 * @property {{ open: boolean, tab: ExportTab }} exportDialog
 * @property {boolean} newProjectOpen
 * @property {boolean} shortcutsOpen
 * @property {(tab?: ExportTab) => void} openExport
 * @property {() => void} closeExport
 * @property {() => void} openNewProject
 * @property {() => void} closeNewProject
 * @property {() => void} openShortcuts
 * @property {() => void} closeShortcuts
 * @property {() => void} toggleShortcuts
 * @property {boolean} anyDialogOpen
 */

/** Provides EditorUi to the studio tree. */
export function EditorUiProvider({ children }) {
  const [exportDialog, setExportDialog] = useState({ open: false, tab: 'keepsakes' });
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const openExport = useCallback((tab = 'keepsakes') => {
    setShortcutsOpen(false);
    setExportDialog({ open: true, tab: tab === 'files' ? 'files' : 'keepsakes' });
  }, []);
  const closeExport = useCallback(() => setExportDialog((d) => ({ ...d, open: false })), []);
  const openNewProject = useCallback(() => setNewProjectOpen(true), []);
  const closeNewProject = useCallback(() => setNewProjectOpen(false), []);
  const openShortcuts = useCallback(() => setShortcutsOpen(true), []);
  const closeShortcuts = useCallback(() => setShortcutsOpen(false), []);
  const toggleShortcuts = useCallback(() => setShortcutsOpen((open) => !open), []);

  const value = useMemo(
    () => ({
      exportDialog,
      newProjectOpen,
      shortcutsOpen,
      openExport,
      closeExport,
      openNewProject,
      closeNewProject,
      openShortcuts,
      closeShortcuts,
      toggleShortcuts,
      anyDialogOpen: exportDialog.open || newProjectOpen || shortcutsOpen,
    }),
    [
      exportDialog,
      newProjectOpen,
      shortcutsOpen,
      openExport,
      closeExport,
      openNewProject,
      closeNewProject,
      openShortcuts,
      closeShortcuts,
      toggleShortcuts,
    ],
  );

  return <EditorUiContext.Provider value={value}>{children}</EditorUiContext.Provider>;
}

/** @returns {EditorUi} */
export function useEditorUi() {
  const value = useContext(EditorUiContext);
  if (!value) throw new Error('useEditorUi must be used inside <EditorUiProvider>');
  return value;
}
