import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Lock, PencilLine, Unlock } from 'lucide-react';
import { IconButton } from '@/components/common';
import { NAME_LENGTH } from '@/model';
import { cn, sanitizeText } from '@/utils';
import { SourceThumb } from '../controls/SourceThumb.jsx';

function RenameInput({ initial, onCommit, onCancel }) {
  const [value, setValue] = useState(initial);
  const inputRef = useRef(null);
  // Rename starts from an explicit action, so moving focus into the field is expected.
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);
  // `restore` returns focus to the row (keyboard finish); a blur leaves focus where it went.
  const done = useRef(false);
  const commit = (restore) => {
    if (done.current) return;
    done.current = true;
    const clean = sanitizeText(value, NAME_LENGTH);
    if (clean && clean !== initial) onCommit(clean, restore);
    else onCancel(restore);
  };
  return (
    <input
      ref={inputRef}
      aria-label="Motif name"
      value={value}
      maxLength={NAME_LENGTH}
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => commit(false)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          commit(true);
        } else if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          done.current = true;
          onCancel(true);
        }
      }}
      className="h-8 min-w-0 flex-1 rounded-xs border border-focus bg-sunken px-2 text-body text-ink outline-none"
    />
  );
}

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
  const [renaming, setRenaming] = useState(false);
  const buttonRef = useRef(null);
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (!renaming && restoreFocus.current) {
      restoreFocus.current = false;
      buttonRef.current?.focus();
    }
  }, [renaming]);

  const finishRename = (restore) => {
    restoreFocus.current = restore;
    setRenaming(false);
  };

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
          <RenameInput
            initial={name}
            onCommit={(clean, restore) => {
              onUpdate({ name: clean });
              finishRename(restore);
            }}
            onCancel={finishRename}
          />
        </div>
      ) : (
        <button
          ref={buttonRef}
          type="button"
          aria-pressed={selected}
          aria-label={`${name}${motif.locked ? ', locked' : ''}${motif.visible ? '' : ', hidden'}`}
          title="Click to select. Shift-click adds. F2 renames. Alt + arrow keys reorder."
          onClick={(event) => onSelect(motif.id, event.shiftKey || event.metaKey || event.ctrlKey)}
          onDoubleClick={() => setRenaming(true)}
          onKeyDown={(event) => {
            if (event.key === 'F2') {
              event.preventDefault();
              setRenaming(true);
              return;
            }
            onKeyDown(event);
          }}
          className="flex min-h-11 min-w-0 flex-1 cursor-grab items-center gap-2 rounded-sm py-1 pl-1.5 text-left active:cursor-grabbing"
        >
          <SourceThumb source={motif.source} colors={motif.colors} getAsset={getAsset} className="size-8" />
          <span className={cn('min-w-0 flex-1 truncate text-body', motif.visible ? 'text-ink' : 'text-ink-subtle line-through')}>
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
          onClick={() => setRenaming(true)}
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
