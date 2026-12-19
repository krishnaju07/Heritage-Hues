import { Blocks, Gift, Layers, LibraryBig, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/utils';

/** Bottom tabs on phones; each opens a sheet (or the Export Studio for Keep). */
export const PHONE_TABS = Object.freeze([
  { id: 'library', label: 'Library', icon: LibraryBig, coach: 'library' },
  { id: 'inspect', label: 'Inspect', icon: SlidersHorizontal },
  { id: 'layers', label: 'Layers', icon: Layers },
  { id: 'keep', label: 'Keep', icon: Gift, coach: 'export' },
]);

/** Frame mode: the building blocks, the inspector and Composition (Keep it is in the top bar). */
export const FRAME_PHONE_TABS = Object.freeze([
  { id: 'library', label: 'Create', icon: Blocks, coach: 'library' },
  { id: 'inspect', label: 'Inspect', icon: SlidersHorizontal },
  { id: 'compose', label: 'Compose', icon: Layers },
]);

/**
 * Phone bottom tab bar (below 768 px). Buttons are 56 px tall, so every
 * target clears the 44 px touch minimum; the open sheet's tab is pressed.
 *
 * @param {object} props
 * @param {string|null} props.activeSheet   'library' | 'inspect' | 'layers' | 'compose'
 * @param {(id: string) => void} props.onSelect
 * @param {ReadonlyArray<{ id: string, label: string, icon: any, coach?: string }>} [props.tabs]
 */
export function PhoneTabBar({ activeSheet, onSelect, tabs = PHONE_TABS }) {
  return (
    <nav
      aria-label="Studio panels"
      className="relative z-20 shrink-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map(({ id, label, icon: Icon, coach }) => {
          const pressed = activeSheet === id;
          const isKeep = id === 'keep';
          return (
            <li key={id}>
              <button
                type="button"
                data-coach={coach}
                aria-pressed={isKeep ? undefined : pressed}
                aria-haspopup="dialog"
                onClick={() => onSelect(id)}
                className={cn(
                  'flex h-14 w-full flex-col items-center justify-center gap-1 text-micro font-medium tracking-wide',
                  'transition-colors duration-150 ease-out-quint active:bg-sunken',
                  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus',
                  pressed ? 'text-primary-text' : 'text-ink-muted hover:text-ink',
                  isKeep && 'text-primary-text',
                )}
              >
                <span
                  className={cn(
                    'grid h-7 w-12 place-items-center rounded-sm transition-colors duration-150',
                    pressed && 'bg-primary-soft',
                    isKeep && 'bg-primary text-primary-fg',
                  )}
                >
                  <Icon aria-hidden size={18} strokeWidth={1.75} />
                </span>
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
