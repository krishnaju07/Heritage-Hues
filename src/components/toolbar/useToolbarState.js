import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useEditorStore } from '@/stores';

const select = (s) => ({
  tool: s.tool,
  zoom: s.zoom,
  fitZoom: s.fitZoom,
  view: s.view,
  mode: s.mode,
  compare: s.compare,
  loupe: s.loupe,
  grid: s.grid,
  snapGuides: s.guides.snap,
});

/**
 * Editor state the floating toolbar shows, and the actions it performs.
 * @returns {{ state: ReturnType<typeof select>, actions: object }}
 */
export function useToolbarState() {
  const state = useEditorStore(useShallow(select));
  const actions = useMemo(() => {
    const store = () => useEditorStore.getState();
    return {
      setTool: (tool) => store().setTool(tool),
      setView: (view) => store().setView(view),
      setCompare: (active) => store().setCompare({ active }),
      setLoupe: (active) => store().setLoupe(active),
      setGrid: (patch) => store().setGrid(patch),
      setSnapGuides: (snap) => store().setGuides({ snap }),
      togglePreview: () => store().setMode(store().mode === 'edit' ? 'preview' : 'edit'),
    };
  }, []);
  return { state, actions };
}
