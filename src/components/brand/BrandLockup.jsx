import { cn } from '@/utils';
import { BRAND } from '@/config/brand.js';
import { BrandMark } from './BrandMark.jsx';

const SIZES = {
  sm: { mark: 26, gap: 'gap-2.5', name: 'text-lede', by: 'text-label' },
  md: { mark: 34, gap: 'gap-3', name: 'text-heading', by: 'text-label' },
  lg: { mark: 48, gap: 'gap-4', name: 'text-title', by: 'text-body' },
};

/**
 * Brand lockup: the Nilaya Creative door mark, "Heritage Hues" in Playfair and "by Nilaya
 * Creative" in Inter small caps. Names come from BRAND, never hard-coded; the text is real
 * text, so the lockup reads as the product name and the mark itself stays decorative.
 *
 * @param {object} props
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {boolean} [props.showMark=true]
 * @param {string} [props.className]
 */
export function BrandLockup({ size = 'md', showMark = true, className }) {
  const s = SIZES[size] ?? SIZES.md;
  return (
    <span className={cn('inline-flex items-center text-ink', s.gap, className)}>
      {showMark ? <BrandMark size={s.mark} /> : null}
      <span className="flex flex-col leading-none">
        {/* leading-none after the size: cn lets a later text size reset the line height. */}
        <span className={cn('type-serif whitespace-nowrap', s.name, 'leading-none')}>
          {BRAND.product}
        </span>
        <span
          className={cn(
            'mt-1 whitespace-nowrap font-sans font-medium tracking-wide text-ink-muted [font-variant-caps:all-small-caps]',
            s.by,
          )}
        >
          {BRAND.lockup}
        </span>
      </span>
    </span>
  );
}
