import { cx } from '../internal/cx.js';
import { VisuallyHidden } from './VisuallyHidden.jsx';

const SIZES = { xs: 12, sm: 14, md: 18, lg: 24, xl: 32 };

/**
 * Circular activity indicator in the current text colour. It keeps turning
 * under reduced motion (the global rule exempts .animate-spin) because it
 * conveys progress, not decoration. Give it a `label` when it stands alone
 * (announced politely); inside a button the button's own aria-busy carries
 * the meaning.
 *
 * @param {{ size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl', label?: string, className?: string }} props
 */
export function Spinner({ size = 'md', label, className }) {
  const px = SIZES[size] ?? SIZES.md;
  const svg = (
    <svg
      viewBox="0 0 24 24"
      width={px}
      height={px}
      aria-hidden="true"
      className={cx('shrink-0 animate-spin', className)}
    >
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
      <path d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
  if (!label) return svg;
  return (
    <span role="status" className="inline-flex items-center">
      {svg}
      <VisuallyHidden>{label}</VisuallyHidden>
    </span>
  );
}
