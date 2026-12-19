import { useEffect } from 'react';
import { useCollectionStore, useLibraryStore } from '@/stores';
import { reportError } from '@/utils';

const usesUploads = (project) => {
  const sources = [
    ...Object.values(project.regions ?? {}).flatMap((region) => (region?.prints ?? []).map((layer) => layer?.source)),
    ...Object.values(project.borders ?? {}).flatMap((border) => (border?.layers ?? []).map((layer) => layer?.source)),
    ...(project.motifs?.front ?? []).map((motif) => motif?.source),
    ...(project.motifs?.back ?? []).map((motif) => motif?.source),
  ];
  return sources.some((source) => source?.kind === 'asset');
};

/**
 * Make sure what exports read is loaded when the Export Studio opens outside the editor's
 * usual flow: the collections (so a filed look presents its whole collection) and the
 * upload library (so prints made from uploads can be drawn). Stores that are already
 * loading or loaded are left alone; failures are reported by the stores themselves.
 * @param {object} project
 */
export function useExportPrerequisites(project) {
  const collectionStatus = useCollectionStore((state) => state.status);
  const libraryStatus = useLibraryStore((state) => state.status);
  const needsCollections = Boolean(project?.collectionId);
  const needsLibrary = Boolean(project && usesUploads(project));

  useEffect(() => {
    if (needsCollections && collectionStatus === 'idle') {
      useCollectionStore.getState().load().catch((error) => reportError(error, 'export: collections'));
    }
  }, [needsCollections, collectionStatus]);

  useEffect(() => {
    if (needsLibrary && libraryStatus === 'idle') {
      useLibraryStore.getState().load().catch((error) => reportError(error, 'export: library'));
    }
  }, [needsLibrary, libraryStatus]);
}
