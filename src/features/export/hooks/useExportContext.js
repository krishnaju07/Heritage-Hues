import { useMemo } from 'react';
import { getGarment } from '@/assets/garments';
import { getKeepsakeGroundChoices, getTemplateLayout, KEEPSAKE_FORMATS, KEEPSAKE_TEMPLATES } from '@/assets/keepsakes';
import { getMotif, MOTIFS } from '@/assets/motifs';
import { FEATURES } from '@/config/brand.js';
import { createResolvers } from '@/engine/motif';
import { useCollectionStore, useEditorStore, useLibraryStore, useProjectStore } from '@/stores';
import { listBorderSlots, listPlacedMotifs, listPrintRegions } from '../lib/projectOptions.js';

const LIBRARY_MOTIFS = MOTIFS.map((motif) => ({ id: motif.id, name: motif.name, size: motif.size, category: motif.category }));

/**
 * Everything the Export Studio needs to know about the open design, derived once per
 * project change: the project and garment, the editor's view, regions with prints,
 * drawn borders, placed motifs, library motifs, its collection (if any), keepsake formats
 * and templates, and resolvers for the engine.
 * @returns {null | (import('../lib/designRequests.js').DesignContext & import('../lib/keepsakeRequests.js').KeepsakeContext & {
 *   resolvers: object, describeSource: (source: object) => string })}
 */
export function useExportContext() {
  const project = useProjectStore((state) => state.project);
  const editorView = useEditorStore((state) => state.view);
  const assets = useLibraryStore((state) => state.assets);
  const collections = useCollectionStore((state) => state.collections);

  return useMemo(() => {
    const garment = project ? getGarment(project.garmentId) : null;
    if (!project || !garment) return null;
    const assetsById = new Map((Array.isArray(assets) ? assets : []).map((asset) => [asset.id, asset]));
    const getAsset = (id) => assetsById.get(id) ?? null;
    const describeSource = (source) => {
      if (source?.kind === 'motif') return getMotif(source.motifId)?.name ?? 'Motif';
      if (source?.kind === 'asset') return getAsset(source.assetId)?.name ?? 'Upload';
      return 'Print';
    };
    const found = project.collectionId ? (collections ?? []).find((c) => c.id === project.collectionId) : null;
    return {
      project,
      garment,
      editorView: editorView === 'back' ? 'back' : 'front',
      regions: listPrintRegions(project, garment, describeSource),
      slots: listBorderSlots(project, garment),
      placedMotifs: listPlacedMotifs(project),
      libraryMotifs: LIBRARY_MOTIFS,
      collection: found
        ? { id: found.id, name: found.name, lookCount: found.projectIds.length, projectIds: found.projectIds, raw: found }
        : null,
      formats: KEEPSAKE_FORMATS,
      templates: KEEPSAKE_TEMPLATES,
      getGroundChoices: getKeepsakeGroundChoices,
      getTemplateLayout,
      features: FEATURES,
      resolvers: createResolvers({ getAsset }),
      describeSource,
    };
  }, [project, editorView, assets, collections]);
}
