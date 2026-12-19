import { beforeEach, describe, expect, it } from 'vitest';
import { isSameSelection, normalizeSelection, useEditorStore, ZOOM_LIMITS } from './editorStore.js';

const editor = () => useEditorStore.getState();

beforeEach(() => editor().reset());

describe('selection', () => {
  it('normalises selections and rejects junk', () => {
    expect(normalizeSelection({ type: 'region', id: 'collar' })).toEqual({
      type: 'region',
      id: 'collar',
    });
    expect(normalizeSelection({ type: 'motifs', ids: ['a', 'a', 5, 'b'] })).toEqual({
      type: 'motifs',
      ids: ['a', 'b'],
    });
    expect(normalizeSelection({ type: 'motifs', ids: [] })).toEqual({ type: 'none' });
    expect(normalizeSelection({ type: 'region' })).toBeNull();
    expect(normalizeSelection({ type: 'evil' })).toBeNull();
    expect(normalizeSelection(null)).toBeNull();
    expect(isSameSelection({ type: 'motifs', ids: ['a'] }, { type: 'motifs', ids: ['a'] })).toBe(
      true,
    );
  });

  it('select actions keep the same reference for identical selections', () => {
    editor().selectRegion('collar');
    const first = editor().selection;
    editor().selectRegion('collar');
    expect(editor().selection).toBe(first);
    editor().selectBorder('bottom-border');
    expect(editor().selection).toEqual({ type: 'border', id: 'bottom-border' });
    editor().select({ type: 'bogus' });
    expect(editor().selection.type).toBe('border');
    editor().selectGarment();
    expect(editor().selection).toEqual({ type: 'garment' });
    editor().clearSelection();
    expect(editor().selection).toEqual({ type: 'none' });
  });

  it('selectMotifs replace / add / toggle', () => {
    editor().selectMotifs(['a', 'b']);
    editor().selectMotifs(['c'], { mode: 'add' });
    expect(editor().selection.ids).toEqual(['a', 'b', 'c']);
    editor().selectMotifs(['b', 'd'], { mode: 'toggle' });
    expect(editor().selection.ids).toEqual(['a', 'c', 'd']);
    editor().selectMotifs(['a', 'c', 'd'], { mode: 'toggle' });
    expect(editor().selection).toEqual({ type: 'none' });
  });

  it('switching view clears motif selection and hover, keeps region selection', () => {
    editor().selectMotifs(['a']);
    editor().setHover({ type: 'region', id: 'collar' });
    editor().setView('back');
    expect(editor()).toMatchObject({ view: 'back', selection: { type: 'none' }, hover: null });
    editor().selectRegion('collar');
    editor().toggleView();
    expect(editor()).toMatchObject({ view: 'front', selection: { type: 'region', id: 'collar' } });
    editor().setView('side');
    expect(editor().view).toBe('front');
  });

  it('hover accepts targets or null, ignores junk', () => {
    editor().setHover({ type: 'border', id: 'hem' });
    const hover = editor().hover;
    editor().setHover({ type: 'border', id: 'hem' });
    expect(editor().hover).toBe(hover);
    editor().setHover({ type: 'junk' });
    expect(editor().hover).toBe(hover);
    editor().setHover(null);
    expect(editor().hover).toBeNull();
  });
});

describe('viewport', () => {
  it('clamps zoom and keeps the anchor point fixed', () => {
    editor().setZoom(100);
    expect(editor().zoom).toBe(ZOOM_LIMITS.max);
    editor().setZoom(NaN);
    expect(editor().zoom).toBe(ZOOM_LIMITS.max);
    editor().reset();
    editor().setPan({ x: 10, y: 20 });
    editor().setZoom(2, { anchor: { x: 110, y: 220 } });
    // garment point under the anchor: (110 - 10) / 1 = 100 → screen 10' + 100 × 2 must equal 110
    expect(editor().pan).toEqual({ x: -90, y: -180 });
    editor().zoomBy(0.5);
    expect(editor().zoom).toBe(1);
    editor().zoomBy(-1);
    expect(editor().zoom).toBe(1);
  });

  it('pan, fit and tools', () => {
    editor().panBy(5, NaN);
    expect(editor().pan).toEqual({ x: 5, y: 0 });
    const pan = editor().pan;
    editor().setPan({ x: 5, y: 0 });
    expect(editor().pan).toBe(pan);
    editor().setFitZoom(0.6);
    editor().setZoom(3);
    editor().fitToScreen();
    expect(editor()).toMatchObject({ zoom: 0.6, pan: { x: 0, y: 0 } });
    editor().setTool('hand');
    editor().setTool('lasso');
    expect(editor().tool).toBe('hand');
    editor().setMode('present');
    editor().setMode('fly');
    expect(editor().mode).toBe('present');
  });
});

describe('modes, panels, library, clipboard', () => {
  it('compare, loupe, grid, guides', () => {
    editor().toggleCompare();
    editor().setCompare({ position: 7 });
    expect(editor().compare).toEqual({ active: true, position: 1 });
    editor().toggleLoupe();
    expect(editor().loupe.active).toBe(true);
    editor().setGrid({ size: 2, snap: true });
    editor().toggleGrid();
    expect(editor().grid).toEqual({ visible: true, snap: true, size: 10 });
    const grid = editor().grid;
    editor().setGrid({ size: 10 });
    expect(editor().grid).toBe(grid);
    editor().setGuides({ snap: false });
    expect(editor().guides.snap).toBe(false);
  });

  it('panels and tabs validate their values', () => {
    editor().togglePanel('library');
    editor().togglePanel('timeline');
    expect(editor().panels).toEqual({ library: false, inspector: true });
    editor().setLibraryTab('kalamkari');
    editor().setLibraryTab('nope');
    expect(editor().libraryTab).toBe('kalamkari');
    editor().setInspectorTab('layers');
    editor().setInspectorTab('nope');
    expect(editor().inspectorTab).toBe('layers');
    editor().setLibrarySearch('lotus \u0000vine ');
    expect(editor().librarySearch).toBe('lotus vine ');
    editor().setLibrarySearch('x'.repeat(500));
    expect(editor().librarySearch).toHaveLength(80);
    editor().setLibrarySearch(42);
    expect(editor().librarySearch).toBe('');
  });

  it('clipboard accepts the three kinds only', () => {
    editor().setClipboard({ kind: 'motifs', items: [{ id: 'mtf_aaaaaa' }] });
    expect(editor().clipboard.kind).toBe('motifs');
    editor().setClipboard({ kind: 'motifs', items: [] });
    editor().setClipboard({ kind: 'html', style: {} });
    expect(editor().clipboard.kind).toBe('motifs');
    editor().setClipboard({ kind: 'region-style', style: { color: '#fff' } });
    expect(editor().clipboard.kind).toBe('region-style');
    editor().setClipboard(null);
    expect(editor().clipboard).toBeNull();
  });

  it('resetForProject keeps layout preferences and clipboard', () => {
    editor().togglePanel('inspector');
    editor().setLibraryTab('borders');
    editor().setClipboard({ kind: 'region-style', style: {} });
    editor().selectRegion('collar');
    editor().setZoom(3);
    editor().setMode('preview');
    editor().resetForProject();
    expect(editor()).toMatchObject({
      selection: { type: 'none' },
      zoom: 1,
      mode: 'edit',
      libraryTab: 'borders',
      panels: { library: true, inspector: false },
      clipboard: { kind: 'region-style' },
    });
  });
});
