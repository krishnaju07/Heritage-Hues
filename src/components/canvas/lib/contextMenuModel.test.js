import { describe, expect, it } from 'vitest';
import { buildContextMenu } from './contextMenuModel.js';

const ids = (entries) => entries.filter((e) => e.kind === 'item').map((e) => e.id);
const none = { motifs: false, regionStyle: false, borderStyle: false };

describe('buildContextMenu', () => {
  it('offers every motif action, with lock / unlock following the selection', () => {
    const menu = buildContextMenu({ hit: { type: 'motif', id: 'a' }, selectedMotifs: [{ id: 'a', name: 'Lotus', locked: false }], clipboard: none, flags: { canGroup: false } });
    expect(ids(menu)).toEqual([
      'copy', 'paste', 'duplicate', 'bringToFront', 'bringForward', 'sendBackward', 'sendToBack',
      'flipX', 'flipY', 'lock', 'hide', 'saveToLibrary', 'delete',
    ]);
    expect(menu[0]).toEqual({ kind: 'label', label: 'Lotus' });
    expect(menu.find((e) => e.id === 'paste').disabled).toBe(true);
    const locked = buildContextMenu({ hit: { type: 'motif', id: 'a' }, selectedMotifs: [{ id: 'a', locked: true }], clipboard: none });
    expect(ids(locked)).toContain('unlock');
    expect(locked.find((e) => e.id === 'flipX').disabled).toBe(true);
  });

  it('shows group / ungroup only when they apply', () => {
    const sel = [{ id: 'a' }, { id: 'b' }];
    expect(ids(buildContextMenu({ hit: { type: 'motif' }, selectedMotifs: sel, clipboard: none, flags: { canGroup: true } }))).toContain('group');
    expect(ids(buildContextMenu({ hit: { type: 'motif' }, selectedMotifs: sel, clipboard: none, flags: { canUngroup: true } }))).toContain('ungroup');
  });

  it('offers region actions', () => {
    const menu = buildContextMenu({ hit: { type: 'region', id: 'front-body' }, selectedMotifs: [], labels: { regionLabel: 'Front body' }, clipboard: { ...none, regionStyle: true }, flags: { regionHasPrints: true } });
    expect(ids(menu)).toEqual(['selectRegion', 'copyRegionStyle', 'pasteRegionStyle', 'clearPrints', 'resetRegion']);
    expect(menu.find((e) => e.id === 'selectRegion').label).toBe('Select Front body');
    expect(menu.find((e) => e.id === 'pasteRegionStyle').disabled).toBe(false);
  });

  it('offers border actions and an empty-space menu', () => {
    expect(ids(buildContextMenu({ hit: { type: 'border', id: 'hem' }, selectedMotifs: [], clipboard: none }))).toEqual([
      'selectBorder', 'copyBorderStyle', 'pasteBorderStyle', 'hideBorder', 'resetBorder',
    ]);
    expect(ids(buildContextMenu({ hit: { type: 'none' }, selectedMotifs: [], clipboard: none }))).toEqual(['paste', 'selectAll', 'fit']);
  });
});
