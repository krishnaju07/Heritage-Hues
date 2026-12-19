import { toAriaKeyShortcuts } from '@/hooks';
import { Spinner } from '../display/Spinner.jsx';
import { cx } from '../internal/cx.js';
import { renderIcon } from '../internal/renderIcon.jsx';
import { Tooltip } from '../overlays/Tooltip.jsx';
import { ICON_BUTTON_ICON_SIZES, iconButtonClasses } from './buttonStyles.js';

/**
 * Square icon-only button. `label` is the accessible name and the tooltip;
 * `shortcut` is shown as a key cap in the tooltip and exposed through
 * aria-keyshortcuts. Pass `active` (boolean) for toggles: it sets aria-pressed.
 *
 * Disabled uses aria-disabled so the button stays focusable in toolbars and
 * its tooltip still explains it.
 *
 * @param {object} props
 * @param {import('react').ElementType | import('react').ReactElement} props.icon
 * @param {string} props.label
 * @param {string} [props.shortcut]        e.g. 'mod+z'
 * @param {boolean} [props.active]         pressed / selected tool
 * @param {'top' | 'bottom' | 'left' | 'right'} [props.tooltipSide='top']
 * @param {'ghost' | 'secondary' | 'primary' | 'danger'} [props.variant='ghost']
 * @param {'sm' | 'md' | 'lg'} [props.size='md']  32 / 36 / 40 px (44 px on touch)
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.loading]
 * @param {boolean} [props.tooltip=true]   false inside controls that already show the label
 * @param {import('react').Ref<HTMLButtonElement>} [props.ref]
 */
export function IconButton({
  icon,
  label,
  shortcut,
  active,
  tooltipSide = 'top',
  variant = 'ghost',
  size = 'md',
  disabled = false,
  loading = false,
  tooltip = true,
  className,
  onClick,
  type = 'button',
  ...rest
}) {
  if (!label) throw new Error('IconButton needs a `label` (accessible name).');
  const inactive = disabled || loading;
  const iconSize = ICON_BUTTON_ICON_SIZES[size] ?? ICON_BUTTON_ICON_SIZES.md;

  const button = (
    <button
      type={type}
      aria-label={label}
      aria-pressed={typeof active === 'boolean' ? active : undefined}
      aria-keyshortcuts={shortcut ? toAriaKeyShortcuts(shortcut) : undefined}
      aria-disabled={inactive || undefined}
      aria-busy={loading || undefined}
      data-active={active ? '' : undefined}
      className={cx(iconButtonClasses({ variant, size, active: Boolean(active) }), className)}
      onClick={(event) => {
        if (inactive) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      {...rest}
    >
      {loading ? <Spinner size={size === 'lg' ? 'md' : 'sm'} /> : renderIcon(icon, { size: iconSize })}
    </button>
  );

  if (!tooltip) return button;
  return (
    <Tooltip content={label} shortcut={shortcut} side={tooltipSide} describe={false}>
      {button}
    </Tooltip>
  );
}
