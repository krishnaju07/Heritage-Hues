/* Stores (ARCHITECTURE §11): zustand v5 stores, action wrappers and stable selector hooks. */
export { useProjectStore } from './projectStore.js';
export { projectActions } from './projectActions.js';
export { onProjectSaved } from './projectSaves.js';
export { MERGE_WINDOW_MS } from './history.js';
export {
  useEditorStore,
  normalizeSelection,
  isSameSelection,
  ZOOM_LIMITS,
  GRID_LIMITS,
  LIBRARY_TABS,
  INSPECTOR_TABS,
  TOOLS,
  MODES,
  CLIPBOARD_KINDS,
} from './editorStore.js';
export { useLibraryStore, getLibraryAsset, MAX_FILES_PER_UPLOAD } from './libraryStore.js';
export { useCollectionStore } from './collectionStore.js';
export { looksOf, unfiledProjects, reconcileCollections } from './collectionMembership.js';
export { useSettingsStore, THEMES, readStoredTheme } from './settingsStore.js';
export {
  useProject,
  useProjectStatus,
  useProjectError,
  useSaveState,
  useCanUndo,
  useCanRedo,
  useRegionStyle,
  useBorderStyle,
  useCurrentView,
  useSelection,
  useHover,
  useViewMotifs,
  useSelectedMotifIds,
  useSelectedMotifs,
  useSelectedRegion,
  useSelectedBorder,
  useLibraryAsset,
  useCollection,
  useCollectionLooks,
  useUnfiledProjects,
  useTheme,
} from './hooks.js';
