import { Eye, EyeOff, Lock, PencilLine, Unlock } from 'lucide-react';
import { IconButton } from '@/components/common';
import { NAME_LENGTH } from '@/model';
import { cn, sanitizeText } from '@/utils';
import { RenameField } from '../controls/RenameField.jsx';
import { SourceThumb } from '../controls/SourceThumb.jsx';
import { useRowRename } from '../hooks/useRowRename.js';

/**
 * One placed motif in the Layers tab: thumbnail, name (rename with the pencil,
 * F2 or a double click), visibility and lock. Click selects; Shift, Ctrl or
 * Cmd click adds to the selection.
 *
 * @param {object} props
 * @param {object} props.motif                 MotifInstance
 * @param {string} props.name                  display name
 * @param {boolean} props.selected
 * @param {boolean} props.grouped
 * @param {(id: string, additive: boolean) => void} props.onSelect
 * @param {(patch: object) => void} props.onUpdate
 * @param {(e: KeyboardEvent) => void} props.onKeyDown   Alt+Arrow reordering
 * @param {(id: string) => object|null} props.getAsset
 */
export function MotifLayerRow({ motif, name, selected, grouped, onSelect, onUpdate, onKeyDown, getAsset }) {
  const { renaming, start, finish, triggerRef } = useRowRename();

  return (
    <div
      className={cn(
        'group flex items-center gap-0.5 rounded-sm pr-1 transition-colors duration-150',
        selected ? 'bg-primary-soft' : 'hover:bg-sunken',
        grouped && 'ml-3 border-l border-line-strong pl-1',
      )}
    >
      {renaming ? (
        <div className="flex min-h-11 min-w-0 flex-1 items-center gap-2 py-1 pl-1.5">
          <SourceThumb source={motif.source} colors={motif.colors} getAsset={getAsset} className="size-8" />
          <RenameField
            label="Motif name"
            initial={name}
            maxLength={NAME_LENGTH}
            onCommit={(raw) => {
              const clean = sanitizeText(raw, NAME_LENGTH);
              if (clean && clean !== name) onUpdate({ name: clean });
            }}
            onFinish={finish}
          />
        </div>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          aria-pressed={selected}
          aria-label={`${name}${motif.locked ? ', locked' : ''}${motif.visible ? '' : ', hidden'}`}
          title="Click to select. Shift-click adds. F2 renames. Alt + arrow keys reorder."
          onClick={(event) => onSelect(motif.id, event.shiftKey || event.metaKey || event.ctrlKey)}
          onDoubleClick={start}
          onKeyDown={(event) => {
            if (event.key === 'F2') {
              event.preventDefault();
              start();
              return;
            }
            onKeyDown(event);
          }}
          className="flex min-h-11 min-w-0 flex-1 cursor-grab items-center gap-2 rounded-sm py-1 pl-1.5 text-left active:cursor-grabbing"
        >
          <SourceThumb source={motif.source} colors={motif.colors} getAsset={getAsset} className="size-8" />
          <span className={cn('min-w-0 flex-1 truncate text-body', motif.visible ? 'text-ink' : 'text-ink-subtle')}>
            {name}
          </span>
        </button>
      )}
      {renaming ? null : (
        <IconButton
          icon={PencilLine}
          size="sm"
          label={`Rename ${name}`}
          className="opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
          onClick={start}
        />
      )}
      <IconButton
        icon={motif.locked ? Lock : Unlock}
        size="sm"
        label={motif.locked ? `Unlock ${name}` : `Lock ${name}`}
        className={cn(!motif.locked && 'opacity-60 group-hover:opacity-100')}
        onClick={() => onUpdate({ locked: !motif.locked })}
      />
      <IconButton
        icon={motif.visible ? Eye : EyeOff}
        size="sm"
        label={motif.visible ? `Hide ${name}` : `Show ${name}`}
        onClick={() => onUpdate({ visible: !motif.visible })}
      />
    </div>
  );
}
