import { useCallback, useState } from 'react';
import { cn } from '@/utils';

const DRAG_TYPE = 'application/x-hues-inspector-row';

const isTextField = (element) => element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;

/**
 * Top-first list whose rows reorder by drag (pointer) and by Alt+Arrow keys
 * (keyboard). Every move is announced through a polite live region. A row
 * whose text field has focus (an inline rename) is not draggable, so the
 * pointer selects text instead of picking the row up.
 *
 * @param {object} props
 * @param {string} props.label                       accessible name of the list
 * @param {Array<{ id: string, name: string }>} props.items   top-first rows
 * @param {(draggedId: string, targetId: string, position: 'above'|'below') => void} props.onDrop
 * @param {(id: string, direction: 'up'|'down') => void} props.onMove
 * @param {(item: object, state: { isDragging: boolean, onKeyDown: (e: KeyboardEvent) => void }) => import('react').ReactNode} props.renderRow
 *        renders the row content; spread `onKeyDown` on the row's primary control
 * @param {string} [props.className]
 */
export function ReorderableList({ label, items, onDrop, onMove, renderRow, className }) {
  const [dragId, setDragId] = useState(null);
  const [dropHint, setDropHint] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const [editingId, setEditingId] = useState(null);

  const nameOf = useCallback((id) => items.find((i) => i.id === id)?.name ?? 'Layer', [items]);

  const handleKeyDown = useCallback(
    (item, index) => (event) => {
      if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
      event.preventDefault();
      const up = event.key === 'ArrowUp';
      if ((up && index === 0) || (!up && index === items.length - 1)) {
        setAnnouncement(`${item.name} is already at the ${up ? 'top' : 'bottom'}.`);
        return;
      }
      onMove(item.id, up ? 'up' : 'down');
      setAnnouncement(`${item.name} moved ${up ? 'up' : 'down'}, position ${index + (up ? 0 : 2)} of ${items.length}.`);
      // Keep focus on the moved row's control after React re-orders the DOM.
      const control = event.currentTarget;
      requestAnimationFrame(() => control?.isConnected && control.focus());
    },
    [items.length, onMove],
  );

  const positionFor = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return event.clientY < rect.top + rect.height / 2 ? 'above' : 'below';
  };

  // Every focus move inside the list settles which row (if any) is being edited.
  // A field removed while focused fires no blur, but focus then returns to its row.
  const trackEditing = (event) =>
    setEditingId(isTextField(event.target) ? (event.target.closest('li')?.dataset.rowId ?? null) : null);

  const finishDrag = () => {
    setDragId(null);
    setDropHint(null);
  };

  return (
    <>
      <ul
        aria-label={label}
        className={cn('grid grid-cols-1 gap-px', className)}
        onFocus={trackEditing}
        onBlur={(event) => {
          if (isTextField(event.target)) setEditingId(null);
        }}
      >
        {items.map((item, index) => {
          const hint = dropHint?.id === item.id ? dropHint.position : null;
          return (
            <li
              key={item.id}
              data-row-id={item.id}
              draggable={editingId !== item.id}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData(DRAG_TYPE, item.id);
                setDragId(item.id);
              }}
              onDragOver={(event) => {
                if (!dragId || dragId === item.id) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                const position = positionFor(event);
                setDropHint((h) => (h?.id === item.id && h.position === position ? h : { id: item.id, position }));
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setDropHint(null);
              }}
              onDrop={(event) => {
                event.preventDefault();
                const dragged = event.dataTransfer.getData(DRAG_TYPE) || dragId;
                const position = positionFor(event);
                if (dragged && dragged !== item.id) {
                  onDrop(dragged, item.id, position);
                  setAnnouncement(`${nameOf(dragged)} moved ${position} ${item.name}.`);
                }
                finishDrag();
              }}
              onDragEnd={finishDrag}
              className={cn(
                'relative rounded-sm transition-opacity duration-150',
                dragId === item.id && 'opacity-40',
                hint === 'above' && 'before:absolute before:inset-x-1 before:-top-px before:h-0.5 before:rounded-full before:bg-accent',
                hint === 'below' && 'after:absolute after:inset-x-1 after:-bottom-px after:h-0.5 after:rounded-full after:bg-accent',
              )}
            >
              {renderRow(item, { isDragging: dragId === item.id, onKeyDown: handleKeyDown(item, index) })}
            </li>
          );
        })}
      </ul>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </>
  );
}
