/*
 * Small, stable selector hooks. Selectors return references from the stores;
 * derived lists are memoised on their inputs, so components never receive a
 * new array or object unless the data really changed.
 */
import { useMemo } from 'react';
import { getBorderStyle, getRegionStyle, getViewMotifs } from '@/model';
import { looksOf, unfiledProjects } from './collectionMembership.js';
import { useCollectionStore } from './collectionStore.js';
import { useEditorStore } from './editorStore.js';
import { useLibraryStore } from './libraryStore.js';
import { useProjectStore } from './projectStore.js';
import { useSettingsStore } from './settingsStore.js';

const EMPTY = Object.freeze([]);

/** The open project (or null). */
export const useProject = () => useProjectStore((s) => s.project);
/** 'idle' | 'loading' | 'ready' | 'error'. */
export const useProjectStatus = () => useProjectStore((s) => s.status);
/** Load / open error (AppError) or null. */
export const useProjectError = () => useProjectStore((s) => s.error);
/** Autosave state { status: 'idle'|'saving'|'saved'|'error', savedAt, error }. */
export const useSaveState = () => useProjectStore((s) => s.save);
export const useCanUndo = () => useProjectStore((s) => s.past.length > 0);
export const useCanRedo = () => useProjectStore((s) => s.future.length > 0);

/** RegionStyle of the open project, or null. */
export const useRegionStyle = (regionId) =>
  useProjectStore((s) => getRegionStyle(s.project, regionId));
/** BorderStyle of the open project, or null. */
export const useBorderStyle = (slotId) => useProjectStore((s) => getBorderStyle(s.project, slotId));

/** 'front' | 'back'. */
export const useCurrentView = () => useEditorStore((s) => s.view);
/** Current selection ({ type: 'none' } when nothing is selected). */
export const useSelection = () => useEditorStore((s) => s.selection);
/** Hover target or null. */
export const useHover = () => useEditorStore((s) => s.hover);

/** Motif instances of the current view, bottom → top. */
export function useViewMotifs() {
  const view = useCurrentView();
  return useProjectStore((s) => getViewMotifs(s.project, view));
}

/** Ids of the selected motifs (empty when the selection is not motifs). */
export function useSelectedMotifIds() {
  return useEditorStore((s) => (s.selection.type === 'motifs' ? s.selection.ids : EMPTY));
}

/** Selected MotifInstances of the current view, in z order (missing ids are skipped). */
export function useSelectedMotifs() {
  const motifs = useViewMotifs();
  const ids = useSelectedMotifIds();
  return useMemo(() => {
    if (!ids.length) return EMPTY;
    const wanted = new Set(ids);
    const found = motifs.filter((m) => wanted.has(m.id));
    return found.length ? found : EMPTY;
  }, [motifs, ids]);
}

/** { id, style } of the selected region, or null. */
export function useSelectedRegion() {
  const selection = useSelection();
  const id = selection.type === 'region' ? selection.id : null;
  const style = useRegionStyle(id);
  return useMemo(() => (id && style ? { id, style } : null), [id, style]);
}

/** { id, style } of the selected border slot, or null. */
export function useSelectedBorder() {
  const selection = useSelection();
  const id = selection.type === 'border' ? selection.id : null;
  const style = useBorderStyle(id);
  return useMemo(() => (id && style ? { id, style } : null), [id, style]);
}

/** One uploaded asset by id, or null. */
export function useLibraryAsset(id) {
  return useLibraryStore((s) => s.assets.find((a) => a.id === id) ?? null);
}

/** A collection by id, or null. */
export function useCollection(id) {
  return useCollectionStore((s) => s.collections.find((c) => c.id === id) ?? null);
}

/** ProjectMetas of a collection, in collection order. */
export function useCollectionLooks(collectionId) {
  const collection = useCollection(collectionId);
  const projects = useCollectionStore((s) => s.projects);
  return useMemo(
    () => (collection ? looksOf(collection, projects) : EMPTY),
    [collection, projects],
  );
}

/** ProjectMetas that are in no collection. */
export function useUnfiledProjects() {
  const collections = useCollectionStore((s) => s.collections);
  const projects = useCollectionStore((s) => s.projects);
  return useMemo(() => unfiledProjects(collections, projects), [collections, projects]);
}

/** 'light' | 'dark' | 'system'. */
export const useTheme = () => useSettingsStore((s) => s.theme);
