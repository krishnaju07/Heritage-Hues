import { useCallback, useMemo } from 'react';
import { FABRIC_SWATCHES } from '@/assets/palettes.js';
import { getGarment } from '@/assets/garments';
import { getMotif } from '@/assets/motifs';
import { getSilhouetteBounds } from '@/engine/garment';
import { useEditorStore, useLibraryStore, useProjectStore } from '@/stores';
import { uniqueColors } from '../lib/palette.js';

/**
 * Everything the inspector reads: the open project, its garment definition
 * and silhouette bounds (align to garment), the current view and selection,
 * uploads and saved motifs, and the swatch list every colour field offers
 * (the project's colour story first, then the fabric swatches).
 */
export function useInspectorContext() {
  const project = useProjectStore((s) => s.project);
  const view = useEditorStore((s) => s.view);
  const selection = useEditorStore((s) => s.selection);
  const assets = useLibraryStore((s) => s.assets);
  const savedMotifs = useLibraryStore((s) => s.savedMotifs);
  const clipboard = useEditorStore((s) => s.clipboard);

  const garmentId = project?.garmentId;
  const garment = useMemo(() => (garmentId ? getGarment(garmentId) : null), [garmentId]);

  const assetMap = useMemo(() => new Map((assets ?? []).map((a) => [a.id, a])), [assets]);
  const getAsset = useCallback((id) => assetMap.get(id) ?? null, [assetMap]);
  const lookups = useMemo(() => ({ getMotif, getAsset }), [getAsset]);

  const palette = project?.palette;
  const swatches = useMemo(
    () => uniqueColors([...(palette ?? []), ...FABRIC_SWATCHES]),
    [palette],
  );

  const garmentBounds = useMemo(() => (garment ? getSilhouetteBounds(garment, view) : null), [garment, view]);

  return {
    project,
    garment,
    garmentBounds,
    view,
    selection,
    clipboard,
    getAsset,
    lookups,
    swatches,
    assets: assets ?? [],
    savedMotifs: savedMotifs ?? [],
  };
}
