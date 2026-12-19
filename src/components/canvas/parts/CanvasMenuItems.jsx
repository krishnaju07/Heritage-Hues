import {
  BookmarkPlus,
  BringToFront,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Eraser,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Group,
  Lock,
  LockOpen,
  Maximize,
  MousePointer2,
  MoveDown,
  MoveUp,
  RotateCcw,
  SendToBack,
  Trash2,
  Ungroup,
} from 'lucide-react';
import { MenuItem, MenuLabel, MenuSeparator } from '@/components/common';

// Lucide names its flip icons by the mirror axis: FlipVertical2 mirrors left ↔ right.
const ICONS = Object.freeze({
  copy: Copy,
  paste: ClipboardPaste,
  duplicate: CopyPlus,
  front: BringToFront,
  forward: MoveUp,
  backward: MoveDown,
  back: SendToBack,
  flipX: FlipVertical2,
  flipY: FlipHorizontal2,
  lock: Lock,
  unlock: LockOpen,
  hide: EyeOff,
  group: Group,
  ungroup: Ungroup,
  save: BookmarkPlus,
  delete: Trash2,
  select: MousePointer2,
  clear: Eraser,
  reset: RotateCcw,
  fit: Maximize,
});

/**
 * Renders context-menu entries (lib/contextMenuModel.js) as UI-kit menu rows.
 * @param {{ entries: import('../lib/contextMenuModel.js').MenuEntry[], onRun: (id: string) => void }} props
 */
export function CanvasMenuItems({ entries, onRun }) {
  return entries.map((entry, index) => {
    if (entry.kind === 'separator') return <MenuSeparator key={`sep-${index}`} />;
    if (entry.kind === 'label') return <MenuLabel key={`label-${index}`}>{entry.label}</MenuLabel>;
    return (
      <MenuItem
        key={entry.id}
        icon={ICONS[entry.icon]}
        shortcut={entry.shortcut}
        disabled={entry.disabled}
        tone={entry.tone}
        onSelect={() => onRun(entry.id)}
      >
        {entry.label}
      </MenuItem>
    );
  });
}
