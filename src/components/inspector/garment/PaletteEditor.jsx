import { useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Trash2 } from 'lucide-react';
import { swatchName } from '@/assets/palettes.js';
import { Button, ColorPicker, IconButton, Popover } from '@/components/common';
import { CAPS } from '@/constants';
import { cn } from '@/utils';
import { moveItem } from '../lib/layerOrder.js';

const DRAG_TYPE = 'application/x-hues-swatch';

function describe(color, index) {
  const name = swatchName(color);
  return `Swatch ${index + 1}, ${name ? `${name}, ` : ''}${color}`;
}

function SwatchChip({ color, index, count, onChange, onMove, onRemove, dragHandlers, dropHint }) {
  return (
    <Popover
      label={`Edit swatch ${index + 1}`}
      side="left"
      className="p-0"
      trigger={
        <button
          type="button"
          aria-label={`${describe(color, index)}. Alt + arrow keys reorder.`}
          onKeyDown={(event) => {
            if (!event.altKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
            event.preventDefault();
            onMove(index, index + (event.key === 'ArrowLeft' ? -1 : 1), event.currentTarget);
          }}
          draggable
          {...dragHandlers}
          className={cn(
            'relative aspect-square w-full rounded-xs border border-line-strong shadow-hairline',
            'transition-transform duration-150 hover:-translate-y-0.5',
            dropHint === 'before' && 'before:absolute before:inset-y-0 before:-left-1 before:w-0.5 before:rounded-full before:bg-accent',
            dropHint === 'after' && 'after:absolute after:inset-y-0 after:-right-1 after:w-0.5 after:rounded-full after:bg-accent',
          )}
          style={{ background: color }}
        />
      }
    >
      {({ close }) => (
        <div className="grid w-64 gap-3 p-3">
          <ColorPicker value={color} onChange={(next) => onChange(index, next)} />
          <div className="flex items-center gap-1 border-t border-line pt-2">
            <IconButton icon={ArrowLeft} size="sm" label="Move left" disabled={index === 0} onClick={() => onMove(index, index - 1)} />
            <IconButton icon={ArrowRight} size="sm" label="Move right" disabled={index === count - 1} onClick={() => onMove(index, index + 1)} />
            <Button
              variant="ghost"
              size="sm"
              icon={Trash2}
              className="ml-auto"
              onClick={() => {
                close();
                onRemove(index);
              }}
            >
              Remove
            </Button>
          </div>
        </div>
      )}
    </Popover>
  );
}

/**
 * The project's own colour story: up to CAPS.paletteSize swatches, edited in
 * a picker, reordered by drag or Alt+Arrow, added and removed.
 * @param {{ palette: string[], suggestions: string[], actions: object }} props
 *        suggestions: colours offered when adding (fabric swatches not yet used)
 */
export function PaletteEditor({ palette, suggestions, actions }) {
  const [drag, setDrag] = useState(null);
  const [hint, setHint] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const full = palette.length >= CAPS.paletteSize;

  const move = (from, to, focusTarget) => {
    if (to < 0 || to >= palette.length) return;
    actions.setPalette(moveItem(palette, from, to));
    setAnnouncement(`Swatch moved to position ${to + 1} of ${palette.length}.`);
    if (focusTarget) {
      requestAnimationFrame(() => focusTarget.closest('[data-swatches]')?.querySelectorAll('button')[to]?.focus());
    }
  };

  const handlersFor = (index) => ({
    onDragStart: (event) => {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData(DRAG_TYPE, String(index));
      setDrag(index);
    },
    onDragOver: (event) => {
      if (drag === null || drag === index) return;
      event.preventDefault();
      const rect = event.currentTarget.getBoundingClientRect();
      setHint({ index, side: event.clientX < rect.left + rect.width / 2 ? 'before' : 'after' });
    },
    onDrop: (event) => {
      event.preventDefault();
      if (drag !== null && hint) {
        const target = hint.side === 'before' ? hint.index : hint.index + 1;
        move(drag, target > drag ? target - 1 : target);
      }
      setDrag(null);
      setHint(null);
    },
    onDragEnd: () => {
      setDrag(null);
      setHint(null);
    },
  });

  return (
    <div className="grid gap-2">
      <div data-swatches role="group" aria-label="Your colour story" className="grid grid-cols-6 gap-1.5">
        {palette.map((color, index) => (
          <SwatchChip
            key={`${color}-${index}`}
            color={color}
            index={index}
            count={palette.length}
            onChange={(i, next) => actions.updatePaletteColor(i, next, `palette-${i}`)}
            onMove={move}
            onRemove={(i) => actions.removePaletteColor(i)}
            dragHandlers={handlersFor(index)}
            dropHint={hint?.index === index ? hint.side : null}
          />
        ))}
        <IconButton
          icon={Plus}
          size="sm"
          variant="secondary"
          label={full ? `Up to ${CAPS.paletteSize} swatches` : 'Add swatch'}
          disabled={full}
          className="aspect-square h-auto w-full"
          onClick={() => actions.addPaletteColor(suggestions[0] ?? palette.at(-1))}
        />
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
