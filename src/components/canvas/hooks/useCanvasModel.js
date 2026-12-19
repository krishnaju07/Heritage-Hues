import { useCallback, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { getGarment } from '@/assets/garments';
import { useLibraryResolvers } from '@/components/preview';
import { getSilhouetteBounds } from '@/engine/garment';
import { useEditorStore, useProjectStore } from '@/stores';
import { getRegionBounds } from '../lib/regionBounds.js';

const EMPTY = Object.freeze([]);
const DEFAULT_GRID = Object.freeze({ visible: false, snap: false, size: 40 });

const selectEditor = (s) => ({
  view: s.view,
  selection: s.selection,
  hover: s.hover,
  tool: s.tool,
  mode: s.mode,
  compare: s.compare,
  loupe: s.loupe,
  grid: s.grid,
  guides: s.guides,
  clipboard: s.clipboard,
});

/**
 * Everything the canvas reads from the stores, plus derived garment data.
 * `getLatest()` reads straight from the stores for gesture handlers, which
 * must never act on a stale render's values.
 */
export function useCanvasModel() {
  const project = useProjectStore((s) => s.project);
  const editor = useEditorStore(useShallow(selectEditor));
  const resolvers = useLibraryResolvers();
  const garment = useMemo(() => getGarment(project?.garmentId), [project?.garmentId]);
  const view = editor.view === 'back' ? 'back' : 'front';
  const garmentView = garment?.views?.[view] ?? null;
  const motifs = project?.motifs?.[view] ?? EMPTY;

  const getLatest = useCallback(() => {
    const p = useProjectStore.getState().project;
    const e = useEditorStore.getState();
    const g = getGarment(p?.garmentId);
    const v = e.view === 'back' ? 'back' : 'front';
    const gv = g?.views?.[v] ?? null;
    return {
      project: p,
      garment: g,
      garmentView: gv,
      view: v,
      motifs: p?.motifs?.[v] ?? EMPTY,
      selection: e.selection,
      tool: e.tool,
      mode: e.mode,
      grid: e.grid ?? DEFAULT_GRID,
      snapGuides: e.guides?.snap !== false,
      clipboard: e.clipboard,
      regionBounds: getRegionBounds(gv),
      silhouetteBounds: g ? getSilhouetteBounds(g, v) : null,
    };
  }, []);

  return {
    project,
    garment,
    garmentView,
    view,
    motifs,
    resolvers,
    selection: editor.selection ?? { type: 'none' },
    hover: editor.hover ?? null,
    tool: editor.tool,
    mode: editor.mode ?? 'edit',
    compare: editor.compare ?? { active: false, position: 0.5 },
    loupe: editor.loupe ?? { active: false },
    grid: editor.grid ?? DEFAULT_GRID,
    snapGuides: editor.guides?.snap !== false,
    clipboard: editor.clipboard ?? null,
    getLatest,
  };
}
