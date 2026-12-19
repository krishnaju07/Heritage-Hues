/*
 * useEditorStore (ARCHITECTURE §11): studio UI state only. Never persisted
 * with the project and never touched by undo / redo. Every action validates
 * its input and skips the update when nothing changes (no needless renders).
 *
 * Pan / zoom convention: screen = pan + garmentPoint × zoom (stage pixels).
 */
import { create } from 'zustand';
import { CAPS, VIEWS } from '@/constants';
import { clamp } from '@/utils';

export const ZOOM_LIMITS = Object.freeze({ min: 0.25, max: 8 });
export const GRID_LIMITS = Object.freeze({ min: 10, max: 300, default: 50 });
export const LIBRARY_TABS = Object.freeze([
  'garments',
  'ajrakh',
  'kalamkari',
  'floral',
  'paisley',
  'geometric',
  'borders',
  'prints',
  'textures',
  'uploads',
]);
export const INSPECTOR_TABS = Object.freeze(['design', 'layers']);
export const TOOLS = Object.freeze(['select', 'hand']);
export const MODES = Object.freeze(['edit', 'preview', 'present']);
export const CLIPBOARD_KINDS = Object.freeze(['motifs', 'region-style', 'border-style']);

const NONE = Object.freeze({ type: 'none' });
const GARMENT = Object.freeze({ type: 'garment' });
const SEARCH_LENGTH = 80;
const isPrintable = (ch) => ch.charCodeAt(0) >= 0x20 && ch.charCodeAt(0) !== 0x7f;

const isId = (value) => typeof value === 'string' && value.length > 0 && value.length <= 80;
const finite = (value, fallback) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

/**
 * A valid selection / hover target, or null when the input is unusable.
 * @returns {{ type: 'none' } | { type: 'garment' } | { type: 'region'|'border', id: string } | { type: 'motifs', ids: string[] } | null}
 */
export function normalizeSelection(input) {
  if (!input || typeof input !== 'object') return null;
  switch (input.type) {
    case 'none':
      return NONE;
    case 'garment':
      return GARMENT;
    case 'region':
    case 'border':
      return isId(input.id) ? { type: input.type, id: input.id } : null;
    case 'motifs': {
      const ids = [...new Set(Array.isArray(input.ids) ? input.ids.filter(isId) : [])].slice(
        0,
        CAPS.motifsPerView,
      );
      return ids.length ? { type: 'motifs', ids } : NONE;
    }
    default:
      return null;
  }
}

/** Structural equality of two selections (ids order-sensitive). */
export function isSameSelection(a, b) {
  if (a === b) return true;
  if (!a || !b || a.type !== b.type) return false;
  if (a.type === 'motifs')
    return a.ids.length === b.ids.length && a.ids.every((id, i) => id === b.ids[i]);
  return a.id === b.id;
}

function initialEditor() {
  return {
    view: 'front',
    selection: NONE,
    hover: null,
    zoom: 1,
    pan: { x: 0, y: 0 },
    fitZoom: 1,
    tool: 'select',
    mode: 'edit',
    compare: { active: false, position: 0.5 },
    loupe: { active: false },
    grid: { visible: false, snap: false, size: GRID_LIMITS.default },
    guides: { snap: true },
    panels: { library: true, inspector: true },
    libraryTab: 'garments',
    librarySearch: '',
    inspectorTab: 'design',
    clipboard: null,
  };
}

export const useEditorStore = create((set, get) => {
  const patch = (key, value) => {
    if (get()[key] !== value) set({ [key]: value });
  };
  const merge = (key, partial, normalize) => {
    const next = normalize({ ...get()[key], ...partial });
    const prev = get()[key];
    if (Object.keys(next).some((k) => next[k] !== prev[k])) set({ [key]: next });
  };
  const setSelection = (input) => {
    const next = normalizeSelection(input);
    if (next && !isSameSelection(next, get().selection)) set({ selection: next });
  };

  return {
    ...initialEditor(),

    /** Switch front/back; motif selections and hover belong to a view, so they clear. */
    setView(view) {
      if (!VIEWS.includes(view) || view === get().view) return;
      set({
        view,
        hover: null,
        selection: get().selection.type === 'motifs' ? NONE : get().selection,
      });
    },
    toggleView() {
      get().setView(get().view === 'front' ? 'back' : 'front');
    },

    select: setSelection,
    selectRegion: (id) => setSelection({ type: 'region', id }),
    selectBorder: (id) => setSelection({ type: 'border', id }),
    selectGarment: () => setSelection(GARMENT),
    clearSelection: () => setSelection(NONE),

    /**
     * Select motifs. mode 'replace' (default), 'add' (union) or 'toggle'
     * (shift / ctrl-click: add missing ids, remove present ones).
     */
    selectMotifs(ids, { mode = 'replace' } = {}) {
      const wanted = Array.isArray(ids) ? ids.filter(isId) : [];
      const currentIds = get().selection.type === 'motifs' ? get().selection.ids : [];
      let next = wanted;
      if (mode === 'add')
        next = [...currentIds, ...wanted.filter((id) => !currentIds.includes(id))];
      if (mode === 'toggle') {
        next = [
          ...currentIds.filter((id) => !wanted.includes(id)),
          ...wanted.filter((id) => !currentIds.includes(id)),
        ];
      }
      setSelection({ type: 'motifs', ids: next });
    },

    /** Hover target (same shapes as selection) or null. */
    setHover(target) {
      const next = target === null ? null : normalizeSelection(target);
      if (next === null && target !== null) return;
      if (!isSameSelection(next, get().hover)) set({ hover: next });
    },

    /**
     * Zoom (clamped 25–800 %). With `anchor` ({ x, y } in stage pixels) the
     * garment point under the anchor stays put.
     */
    setZoom(zoom, { anchor } = {}) {
      const { zoom: prev, pan } = get();
      const next = clamp(finite(zoom, prev), ZOOM_LIMITS.min, ZOOM_LIMITS.max);
      if (next === prev) return;
      if (anchor && Number.isFinite(anchor.x) && Number.isFinite(anchor.y)) {
        const k = next / prev;
        set({
          zoom: next,
          pan: { x: anchor.x - (anchor.x - pan.x) * k, y: anchor.y - (anchor.y - pan.y) * k },
        });
      } else {
        set({ zoom: next });
      }
    },
    zoomBy(factor, options) {
      if (Number.isFinite(factor) && factor > 0) get().setZoom(get().zoom * factor, options);
    },
    setPan({ x, y } = {}) {
      const pan = { x: finite(x, get().pan.x), y: finite(y, get().pan.y) };
      if (pan.x !== get().pan.x || pan.y !== get().pan.y) set({ pan });
    },
    panBy(dx, dy) {
      get().setPan({ x: get().pan.x + finite(dx, 0), y: get().pan.y + finite(dy, 0) });
    },
    /** Zoom level that fits the artboard in the viewport (computed by the canvas). */
    setFitZoom(zoom) {
      patch('fitZoom', clamp(finite(zoom, get().fitZoom), ZOOM_LIMITS.min, ZOOM_LIMITS.max));
    },
    fitToScreen() {
      set({ zoom: get().fitZoom, pan: { x: 0, y: 0 } });
    },

    setTool: (tool) => TOOLS.includes(tool) && patch('tool', tool),
    setMode: (mode) => MODES.includes(mode) && patch('mode', mode),

    setCompare(partial) {
      merge('compare', partial, (c) => ({
        active: Boolean(c.active),
        position: clamp(finite(c.position, 0.5), 0, 1),
      }));
    },
    toggleCompare: () => get().setCompare({ active: !get().compare.active }),
    setLoupe: (active) => merge('loupe', { active }, (l) => ({ active: Boolean(l.active) })),
    toggleLoupe: () => get().setLoupe(!get().loupe.active),

    setGrid(partial) {
      merge('grid', partial, (g) => ({
        visible: Boolean(g.visible),
        snap: Boolean(g.snap),
        size: clamp(
          Math.round(finite(g.size, GRID_LIMITS.default)),
          GRID_LIMITS.min,
          GRID_LIMITS.max,
        ),
      }));
    },
    toggleGrid: () => get().setGrid({ visible: !get().grid.visible }),
    setGuides: (partial) => merge('guides', partial, (g) => ({ snap: Boolean(g.snap) })),

    /** Open or close the 'library' or 'inspector' panel. */
    setPanel(name, open) {
      if (name === 'library' || name === 'inspector')
        merge('panels', { [name]: open }, (p) => ({
          library: Boolean(p.library),
          inspector: Boolean(p.inspector),
        }));
    },
    togglePanel(name) {
      if (name === 'library' || name === 'inspector') get().setPanel(name, !get().panels[name]);
    },

    setLibraryTab: (tab) => LIBRARY_TABS.includes(tab) && patch('libraryTab', tab),
    /** Raw search text (control characters removed, capped); kept as typed so inputs stay controlled. */
    setLibrarySearch(query) {
      const clean =
        typeof query === 'string'
          ? [...query.slice(0, SEARCH_LENGTH * 4)].filter(isPrintable).join('')
          : '';
      patch('librarySearch', clean.slice(0, SEARCH_LENGTH));
    },
    setInspectorTab: (tab) => INSPECTOR_TABS.includes(tab) && patch('inspectorTab', tab),

    /**
     * Studio clipboard: { kind: 'motifs', items } | { kind: 'region-style', style } |
     * { kind: 'border-style', style } | null. Data is pasted through validating operations.
     */
    setClipboard(clip) {
      if (clip === null) return patch('clipboard', null);
      if (!clip || !CLIPBOARD_KINDS.includes(clip.kind)) return undefined;
      if (clip.kind === 'motifs' && !(Array.isArray(clip.items) && clip.items.length))
        return undefined;
      if (clip.kind !== 'motifs' && !(clip.style && typeof clip.style === 'object'))
        return undefined;
      return set({ clipboard: clip });
    },

    /** Fresh studio state for another project; panel layout, tabs, grid, guides and clipboard are kept. */
    resetForProject() {
      const fresh = initialEditor();
      set({
        view: fresh.view,
        selection: fresh.selection,
        hover: fresh.hover,
        zoom: fresh.zoom,
        pan: fresh.pan,
        tool: fresh.tool,
        mode: fresh.mode,
        compare: fresh.compare,
        loupe: fresh.loupe,
        librarySearch: fresh.librarySearch,
      });
    },

    /** Everything back to defaults. */
    reset: () => set(initialEditor()),
  };
});
