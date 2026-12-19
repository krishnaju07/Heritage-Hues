/*
 * What the canvas context menu offers for the thing under the pointer. Pure:
 * returns item descriptors; the component renders them with the UI kit's
 * ContextMenu and `run(id)` performs them (useCanvasCommands).
 */

/**
 * @typedef {{ kind: 'item', id: string, label: string, icon?: string, shortcut?: string, disabled?: boolean, tone?: 'danger' }
 *   | { kind: 'separator' } | { kind: 'label', label: string }} MenuEntry
 */

const sep = { kind: 'separator' };
const item = (id, label, extra = {}) => ({ kind: 'item', id, label, ...extra });

/**
 * @param {object} input
 * @param {{ type: string, id?: string }} input.hit          what was right-clicked
 * @param {object[]} input.selectedMotifs                       selected instances (current view)
 * @param {{ regionLabel?: string, borderLabel?: string }} input.labels
 * @param {{ motifs: boolean, regionStyle: boolean, borderStyle: boolean }} input.clipboard  what can be pasted
 * @param {{ borderVisible?: boolean, regionHasPrints?: boolean, canGroup?: boolean, canUngroup?: boolean }} [input.flags]
 * @returns {MenuEntry[]}
 */
export function buildContextMenu({ hit, selectedMotifs, labels = {}, clipboard, flags = {} }) {
  if (hit.type === 'motif' && selectedMotifs.length) {
    const many = selectedMotifs.length > 1;
    const allLocked = selectedMotifs.every((m) => m.locked);
    const anyUnlocked = selectedMotifs.some((m) => !m.locked);
    const noun = many ? `${selectedMotifs.length} motifs` : (selectedMotifs[0].name || 'Motif');
    return [
      { kind: 'label', label: noun },
      item('copy', 'Copy', { icon: 'copy', shortcut: 'mod+c' }),
      item('paste', 'Paste', { icon: 'paste', shortcut: 'mod+v', disabled: !clipboard.motifs }),
      item('duplicate', 'Duplicate', { icon: 'duplicate', shortcut: 'mod+d' }),
      sep,
      item('bringToFront', 'Bring to front', { icon: 'front', shortcut: 'mod+shift+]' }),
      item('bringForward', 'Bring forward', { icon: 'forward', shortcut: 'mod+]' }),
      item('sendBackward', 'Send backward', { icon: 'backward', shortcut: 'mod+[' }),
      item('sendToBack', 'Send to back', { icon: 'back', shortcut: 'mod+shift+[' }),
      sep,
      item('flipX', 'Flip horizontal', { icon: 'flipX', disabled: !anyUnlocked }),
      item('flipY', 'Flip vertical', { icon: 'flipY', disabled: !anyUnlocked }),
      item(allLocked ? 'unlock' : 'lock', allLocked ? 'Unlock' : 'Lock', { icon: allLocked ? 'unlock' : 'lock', shortcut: 'mod+l' }),
      item('hide', 'Hide', { icon: 'hide' }),
      ...(flags.canGroup ? [item('group', 'Group', { icon: 'group', shortcut: 'mod+g' })] : []),
      ...(flags.canUngroup ? [item('ungroup', 'Ungroup', { icon: 'ungroup', shortcut: 'mod+shift+g' })] : []),
      sep,
      item('saveToLibrary', many ? 'Save first to my library' : 'Save to my library', { icon: 'save' }),
      item('delete', 'Delete', { icon: 'delete', shortcut: 'delete', tone: 'danger' }),
    ];
  }
  if (hit.type === 'region') {
    const name = labels.regionLabel ?? 'region';
    return [
      { kind: 'label', label: name },
      item('selectRegion', `Select ${name}`, { icon: 'select' }),
      sep,
      item('copyRegionStyle', 'Copy style', { icon: 'copy' }),
      item('pasteRegionStyle', 'Paste style', { icon: 'paste', disabled: !clipboard.regionStyle }),
      sep,
      item('clearPrints', 'Clear prints', { icon: 'clear', disabled: !flags.regionHasPrints }),
      item('resetRegion', 'Reset to original', { icon: 'reset' }),
      ...(clipboard.motifs ? [sep, item('paste', 'Paste motifs here', { icon: 'paste', shortcut: 'mod+v' })] : []),
    ];
  }
  if (hit.type === 'border') {
    const name = labels.borderLabel ?? 'border';
    return [
      { kind: 'label', label: `${name} border` },
      item('selectBorder', `Select ${name} border`, { icon: 'select' }),
      sep,
      item('copyBorderStyle', 'Copy style', { icon: 'copy' }),
      item('pasteBorderStyle', 'Paste style', { icon: 'paste', disabled: !clipboard.borderStyle }),
      sep,
      item('hideBorder', 'Hide border', { icon: 'hide', disabled: flags.borderVisible === false }),
      item('resetBorder', 'Reset to original', { icon: 'reset' }),
    ];
  }
  return [
    item('paste', 'Paste motifs here', { icon: 'paste', shortcut: 'mod+v', disabled: !clipboard.motifs }),
    item('selectAll', 'Select all motifs', { icon: 'select', shortcut: 'mod+a' }),
    sep,
    item('fit', 'Fit to screen', { icon: 'fit', shortcut: 'mod+0' }),
  ];
}
