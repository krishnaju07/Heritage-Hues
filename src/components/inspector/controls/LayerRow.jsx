import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, GripVertical, MoreHorizontal, PencilLine, Trash2 } from 'lucide-react';
import { IconButton, Menu, MenuItem, MenuSeparator } from '@/components/common';
import { cn } from '@/utils';
import { useRowRename } from '../hooks/useRowRename.js';
import { RenameField } from './RenameField.jsx';

/**
 * One row of a print-layer or border-layer list: drag grip, thumbnail, name,
 * visibility toggle and an options menu (rename, duplicate, move, remove).
 * Rename (double click, F2 or the menu) is offered only when `rename` is given.
 *
 * @param {object} props
 * @param {string} props.name
 * @param {string} props.meta                  second line, e.g. "Half-drop · 72 px"
 * @param {import('react').ReactNode} props.thumb
 * @param {boolean} props.active               this layer is open in the editor below
 * @param {boolean} props.visible
 * @param {boolean} props.isFirst              top of the list
 * @param {boolean} props.isLast               bottom of the list
 * @param {boolean} [props.canDuplicate]
 * @param {string} props.kind                  'print' | 'border layer' (used in labels)
 * @param {{ label: string, placeholder: string, maxLength: number, onCommit: (raw: string) => void }} [props.rename]
 *        accessible field name, text shown when cleared, cap, and the raw-text commit
 * @param {(e: KeyboardEvent) => void} props.onKeyDown   Alt+Arrow reordering from ReorderableList
 * @param {() => void} props.onActivate
 * @param {() => void} props.onToggleVisible
 * @param {() => void} props.onDuplicate
 * @param {(direction: 'up'|'down') => void} props.onMove
 * @param {() => void} props.onRemove
 */
export function LayerRow({
  name,
  meta,
  thumb,
  active,
  visible,
  isFirst,
  isLast,
  canDuplicate = true,
  kind,
  rename,
  onKeyDown,
  onActivate,
  onToggleVisible,
  onDuplicate,
  onMove,
  onRemove,
}) {
  const { renaming, start, finish, triggerRef } = useRowRename();
  const canRename = Boolean(rename);

  return (
    <div
      className={cn(
        'group flex items-center gap-0.5 rounded-sm pr-1 transition-colors duration-150',
        active ? 'bg-primary-soft' : 'hover:bg-sunken',
      )}
    >
      {renaming ? (
        <div className="flex min-h-11 min-w-0 flex-1 items-center gap-2 py-1 pr-1 pl-1">
          <span aria-hidden="true" className="size-3.5 shrink-0" />
          {thumb}
          <RenameField
            label={rename.label}
            initial={name}
            placeholder={rename.placeholder}
            maxLength={rename.maxLength}
            onCommit={rename.onCommit}
            onFinish={finish}
          />
        </div>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={onActivate}
          onDoubleClick={canRename ? start : undefined}
          onKeyDown={(event) => {
            if (canRename && event.key === 'F2') {
              event.preventDefault();
              start();
              return;
            }
            onKeyDown(event);
          }}
          aria-current={active ? 'true' : undefined}
          title={`Edit ${name}.${canRename ? ' Double-click or F2 renames.' : ''} Alt + arrow keys reorder.`}
          className="flex min-h-11 min-w-0 flex-1 cursor-grab items-center gap-2 rounded-sm py-1 pr-1 pl-1 text-left active:cursor-grabbing"
        >
          <GripVertical
            aria-hidden="true"
            className="size-3.5 shrink-0 text-ink-subtle opacity-40 transition-opacity duration-150 group-hover:opacity-100"
          />
          {thumb}
          <span className="min-w-0 flex-1">
            <span className={cn('block truncate text-body', visible ? 'text-ink' : 'text-ink-subtle')}>
              {name}
            </span>
            <span className="tabular block truncate text-micro text-ink-subtle">{meta}</span>
          </span>
        </button>
      )}
      <IconButton
        icon={visible ? Eye : EyeOff}
        label={visible ? `Hide ${kind}` : `Show ${kind}`}
        size="sm"
        active={!visible}
        onClick={onToggleVisible}
      />
      <Menu trigger={<IconButton icon={MoreHorizontal} label={`${name} options`} size="sm" />}>
        {canRename ? (
          <MenuItem icon={PencilLine} onSelect={start}>
            Rename
          </MenuItem>
        ) : null}
        <MenuItem icon={Copy} disabled={!canDuplicate} onSelect={onDuplicate}>
          Duplicate
        </MenuItem>
        <MenuItem icon={ArrowUp} disabled={isFirst} onSelect={() => onMove('up')}>
          Move up
        </MenuItem>
        <MenuItem icon={ArrowDown} disabled={isLast} onSelect={() => onMove('down')}>
          Move down
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={Trash2} tone="danger" onSelect={onRemove}>
          Remove {kind}
        </MenuItem>
      </Menu>
    </div>
  );
}
