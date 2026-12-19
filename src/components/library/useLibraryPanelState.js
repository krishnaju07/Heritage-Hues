import { useCallback, useEffect, useMemo, useState } from 'react';
import { BORDER_PRESETS } from '@/assets/borders';
import { GARMENTS } from '@/assets/garments';
import { MOTIFS } from '@/assets/motifs';
import { PRINT_PRESETS } from '@/assets/prints';
import { TEXTURES } from '@/assets/textures';
import { STORAGE_KEYS } from '@/constants';
import { useLatest, useLocalStorageState } from '@/hooks';
import { useEditorStore, useLibraryStore, useProjectStore } from '@/stores';
import { buildLibraryIndex, countByKind, normalizeSearch, searchLibrary } from './librarySearch.js';
import { pushRecent, resolveRecent, sanitizeRecent } from './recentItems.js';
import { useSourceTargets } from './SourceMenuItems.jsx';
import { paletteSlots } from './thumbRenderers.js';
import { useLibraryActions } from './useLibraryActions.js';
import { useSwatchBase } from './TexturesView.jsx';

const EMPTY = Object.freeze([]);

/**
 * Everything the library panel derives: the search index and results, the
 * recently-used row, actions that remember what was used, the recolour
 * preview and the shared context every tile reads.
 *
 * @param {{ onItemUsed?: (ref: { type: string, id: string }) => void }} [options]
 *   called after an item was used (phones close the sheet so the change shows)
 */
export function useLibraryPanelState({ onItemUsed } = {}) {
  const query = useEditorStore((s) => s.librarySearch ?? '');
  const assets = useLibraryStore((s) => s.assets) ?? EMPTY;
  const savedMotifs = useLibraryStore((s) => s.savedMotifs) ?? EMPTY;
  const libraryStatus = useLibraryStore((s) => s.status);
  const loadLibrary = useLibraryStore((s) => s.load);
  const palette = useProjectStore((s) => s.project?.palette);
  const garmentId = useProjectStore((s) => s.project?.garmentId);
  const textureId = useProjectStore((s) => s.project?.fabric?.textureId);
  const selectedSlot = useEditorStore((s) =>
    s.selection?.type === 'border' ? s.selection.id : null,
  );
  const borderPresetId = useProjectStore((s) =>
    selectedSlot ? (s.project?.borders?.[selectedSlot]?.presetId ?? null) : null,
  );
  const swatchBase = useSwatchBase();
  const targets = useSourceTargets();
  const baseActions = useLibraryActions();
  const [kind, setKind] = useState('all');
  const [colorMode, setColorMode] = useState('original');
  const [storedRecent, setRecent] = useLocalStorageState(STORAGE_KEYS.libraryRecent, EMPTY, {
    validate: Array.isArray,
  });

  useEffect(() => {
    if (libraryStatus === 'idle') loadLibrary();
  }, [libraryStatus, loadLibrary]);

  const onItemUsedRef = useLatest(onItemUsed);
  const remember = useCallback(
    (ref) => {
      setRecent((list) => pushRecent(sanitizeRecent(list), ref));
      onItemUsedRef.current?.(ref);
    },
    [setRecent, onItemUsedRef],
  );
  const clearRecent = useCallback(() => setRecent(EMPTY), [setRecent]);

  const actions = useMemo(() => {
    const track = (fn, type) => (item) => {
      const ok = fn(item);
      if (ok && item?.id) remember({ type, id: item.id });
      return ok;
    };
    return {
      ...baseActions,
      applyPrintPreset: track(baseActions.applyPrintPreset, 'print'),
      applyBorderPreset: track(baseActions.applyBorderPreset, 'border'),
      setTexture: track(baseActions.setTexture, 'texture'),
    };
  }, [baseActions, remember]);

  const index = useMemo(
    () =>
      buildLibraryIndex({
        motifs: MOTIFS,
        borders: BORDER_PRESETS,
        prints: PRINT_PRESETS,
        textures: TEXTURES,
        garments: GARMENTS,
        assets,
        savedMotifs,
      }),
    [assets, savedMotifs],
  );
  const byKey = useMemo(() => new Map(index.map((e) => [e.key, e])), [index]);
  const recent = useMemo(
    () => resolveRecent(sanitizeRecent(storedRecent), byKey),
    [storedRecent, byKey],
  );

  // Punctuation-only input ("?", "—") has no words to match: treat it as no search.
  const searching = normalizeSearch(query) !== '';
  const allResults = useMemo(
    () => (searching ? searchLibrary(index, query) : EMPTY),
    [index, query, searching],
  );
  const counts = useMemo(() => countByKind(allResults), [allResults]);
  const results = kind === 'all' ? allResults : allResults.filter((r) => r.kind === kind);

  const paletteColors = useMemo(() => paletteSlots(palette), [palette]);
  const previewColors = colorMode === 'palette' ? paletteColors : null;

  const context = useMemo(
    () => ({
      actions,
      targets,
      previewColors,
      onUsed: remember,
      assets,
      garmentId,
      textureId,
      swatchBase,
      borderPresetId,
    }),
    [
      actions,
      targets,
      previewColors,
      remember,
      assets,
      garmentId,
      textureId,
      swatchBase,
      borderPresetId,
    ],
  );

  return {
    query,
    searching,
    kind,
    setKind,
    counts,
    results,
    recent,
    clearRecent,
    colorMode,
    setColorMode,
    canPreviewPalette: paletteColors !== null,
    context,
  };
}
