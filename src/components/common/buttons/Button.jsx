import { Link } from 'react-router-dom';
import { Spinner } from '../display/Spinner.jsx';
import { cx } from '../internal/cx.js';
import { renderIcon } from '../internal/renderIcon.jsx';
import { BUTTON_ICON_SIZES, buttonClasses } from './buttonStyles.js';

const preventActivation = (event) => {
  event.preventDefault();
  event.stopPropagation();
};

/**
 * Text button. Renders a react-router `Link` when `to` is given, an `<a>` for
 * `href`, otherwise a `<button type="button">`.
 *
 * While `loading` it stays focusable (aria-disabled + aria-busy) and ignores
 * activation; the label keeps its width under a centred spinner, or is
 * replaced by `loadingLabel` when one is given.
 *
 * @param {object} props
 * @param {'primary' | 'secondary' | 'ghost' | 'gold' | 'danger'} [props.variant='secondary']
 * @param {'sm' | 'md' | 'lg'} [props.size='md']
 * @param {import('react').ElementType | import('react').ReactElement} [props.icon]      leading icon
 * @param {import('react').ElementType | import('react').ReactElement} [props.iconRight] trailing icon
 * @param {boolean} [props.loading]
 * @param {string} [props.loadingLabel]
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.fullWidth]
 * @param {string | object} [props.to]   in-app route
 * @param {string} [props.href]          external or download link
 * @param {import('react').Ref<HTMLElement>} [props.ref]
 */
export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  loadingLabel,
  disabled = false,
  fullWidth = false,
  to,
  href,
  type = 'button',
  className,
  children,
  onClick,
  ...rest
}) {
  const iconSize = BUTTON_ICON_SIZES[size] ?? BUTTON_ICON_SIZES.md;
  const classes = cx(buttonClasses({ variant, size, fullWidth }), className);
  const inactive = disabled || loading;
  const showLoadingLabel = loading && Boolean(loadingLabel);

  const content = (
    <>
      <span className={cx('inline-flex min-w-0 items-center gap-2', loading && !showLoadingLabel && 'opacity-0')}>
        {showLoadingLabel ? <Spinner size={size === 'lg' ? 'md' : 'sm'} /> : renderIcon(icon, { size: iconSize })}
        {showLoadingLabel ? <span className="truncate">{loadingLabel}</span> : children != null ? <span className="truncate">{children}</span> : null}
        {showLoadingLabel ? null : renderIcon(iconRight, { size: iconSize })}
      </span>
      {loading && !showLoadingLabel ? (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner size={size === 'lg' ? 'md' : 'sm'} />
        </span>
      ) : null}
    </>
  );

  const stateProps = {
    'aria-busy': loading || undefined,
    'data-variant': variant,
  };

  if (to !== undefined || href !== undefined) {
    if (inactive) {
      // A disabled link has no destination; it stays readable but inert.
      return (
        <a role="link" aria-disabled="true" className={classes} onClick={preventActivation} {...stateProps} {...rest}>
          {content}
        </a>
      );
    }
    if (to !== undefined) {
      return (
        <Link to={to} className={classes} onClick={onClick} {...stateProps} {...rest}>
          {content}
        </Link>
      );
    }
    const external = rest.target === '_blank';
    return (
      <a href={href} className={classes} onClick={onClick} rel={external ? 'noopener noreferrer' : rest.rel} {...stateProps} {...rest}>
        {content}
      </a>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled && !loading}
      aria-disabled={loading || undefined}
      onClick={loading ? preventActivation : onClick}
      {...stateProps}
      {...rest}
    >
      {content}
    </button>
  );
}
