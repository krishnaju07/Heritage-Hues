import { Eye, EyeOff } from 'lucide-react';
import { IconButton } from '@/components/common';
import { cn } from '@/utils';

/**
 * A garment piece or border in the Layers tab: colour chip, name, an optional
 * hint such as "wearer’s left", visibility. Click selects it for the Properties tab.
 * @param {{ label: string, hint?: string|null, color?: string|null, visible: boolean, selected: boolean,
 *           kind: string, onSelect: () => void, onToggleVisible: () => void }} props
 */
export function PieceRow({ label, hint, color, visible, selected, kind, onSelect, onToggleVisible }) {
  return (
    <li
      className={cn(
        'group flex items-center gap-0.5 rounded-sm pr-1 transition-colors duration-150',
        selected ? 'bg-primary-soft' : 'hover:bg-sunken',
      )}
    >
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className="flex min-h-10 min-w-0 flex-1 items-center gap-2.5 rounded-sm py-1 pl-2 text-left pointer-coarse:min-h-11"
      >
        <span
          aria-hidden="true"
          className={cn('size-4 shrink-0 rounded-full border border-line-strong', color ? null : 'bg-checker')}
          style={color ? { background: color } : undefined}
        />
        <span className={cn('min-w-0 truncate text-body', hint ? 'shrink' : 'flex-1', visible ? 'text-ink' : 'text-ink-subtle')}>
          {label}
        </span>
        {hint ? (
          <span className="min-w-0 flex-1 truncate text-micro text-ink-muted">
            <span className="sr-only">, </span>
            {hint}
          </span>
        ) : null}
      </button>
      <IconButton
        icon={visible ? Eye : EyeOff}
        size="sm"
        label={visible ? `Hide ${kind} ${label}` : `Show ${kind} ${label}`}
        onClick={onToggleVisible}
      />
    </li>
  );
}
