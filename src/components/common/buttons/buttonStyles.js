/*
 * Button class recipes (tokens only). Shared by Button, IconButton and any
 * component that must look like a button (file inputs, links).
 */

const BASE =
  'relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-sm font-medium ' +
  'transition-[color,background-color,border-color,box-shadow,opacity,transform] duration-150 ease-out-quint ' +
  'motion-safe:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ' +
  // Loading buttons are aria-disabled too, but must not look disabled.
  '[&[aria-disabled=true]:not([aria-busy=true])]:cursor-not-allowed [&[aria-disabled=true]:not([aria-busy=true])]:opacity-50 ' +
  'motion-safe:aria-disabled:active:scale-100 aria-busy:cursor-progress';

export const BUTTON_VARIANTS = Object.freeze({
  primary: 'bg-primary text-primary-fg shadow-hairline hover:bg-primary-hover disabled:hover:bg-primary aria-disabled:hover:bg-primary',
  secondary:
    'border border-line-strong bg-surface text-ink hover:border-ink-subtle hover:bg-raised ' +
    'disabled:hover:border-line-strong disabled:hover:bg-surface aria-disabled:hover:border-line-strong aria-disabled:hover:bg-surface',
  ghost: 'text-ink-muted hover:bg-ink/6 hover:text-ink disabled:hover:bg-transparent aria-disabled:hover:bg-transparent',
  gold: 'bg-accent text-accent-fg shadow-hairline hover:bg-accent/90 disabled:hover:bg-accent aria-disabled:hover:bg-accent',
  danger: 'bg-danger text-ink-inverse shadow-hairline hover:bg-danger/90 disabled:hover:bg-danger aria-disabled:hover:bg-danger',
});

export const BUTTON_SIZES = Object.freeze({
  sm: 'h-8 px-3 text-label pointer-coarse:h-11 pointer-coarse:px-4',
  md: 'h-9 px-4 text-body pointer-coarse:h-11',
  lg: 'h-11 px-5 text-body tracking-[0.01em]',
});

export const BUTTON_ICON_SIZES = Object.freeze({ sm: 14, md: 16, lg: 18 });

/** Classes for a text button. */
export function buttonClasses({ variant = 'secondary', size = 'md', fullWidth = false } = {}) {
  return [BASE, BUTTON_VARIANTS[variant] ?? BUTTON_VARIANTS.secondary, BUTTON_SIZES[size] ?? BUTTON_SIZES.md, fullWidth ? 'w-full' : '']
    .filter(Boolean)
    .join(' ');
}

const ICON_VARIANTS = {
  ghost: 'text-ink-muted hover:bg-ink/6 hover:text-ink',
  secondary: 'border border-line bg-surface text-ink hover:border-line-strong hover:bg-raised',
  primary: 'bg-primary text-primary-fg hover:bg-primary-hover',
  danger: 'text-danger hover:bg-danger-soft',
};

const ICON_ACTIVE = 'bg-accent-soft text-accent-text hover:bg-accent-soft hover:text-accent-text';
const ICON_DISABLED = 'aria-disabled:hover:bg-transparent aria-disabled:hover:text-ink-muted';

export const ICON_BUTTON_SIZES = Object.freeze({
  sm: 'size-8 pointer-coarse:size-11',
  md: 'size-9 pointer-coarse:size-11',
  lg: 'size-10 pointer-coarse:size-11',
});

export const ICON_BUTTON_ICON_SIZES = Object.freeze({ sm: 16, md: 18, lg: 20 });

/** Classes for a square icon-only button. */
export function iconButtonClasses({ variant = 'ghost', size = 'md', active = false } = {}) {
  return [
    BASE,
    'gap-0 p-0',
    ICON_VARIANTS[variant] ?? ICON_VARIANTS.ghost,
    active ? ICON_ACTIVE : '',
    variant === 'ghost' || variant === 'danger' ? ICON_DISABLED : '',
    ICON_BUTTON_SIZES[size] ?? ICON_BUTTON_SIZES.md,
  ]
    .filter(Boolean)
    .join(' ');
}
