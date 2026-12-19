import { Link } from 'react-router-dom';
import { BrandLockup } from '@/components/brand';
import { LOOKBOOK_PATH } from './lib/experienceUrls.js';

/**
 * The only chrome of the visitor flow: the Heritage Hues / Nilaya Creative lockup top-left and
 * a small "Lookbook" link top-right, to the editorial Home. It floats over every step and
 * scrolls with the page.
 */
export function ExperienceHeader() {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 pt-4 sm:px-8 sm:pt-6">
      <span className="pointer-events-auto">
        <BrandLockup size="sm" />
      </span>
      <nav aria-label="Site" className="pointer-events-auto">
        <Link
          to={LOOKBOOK_PATH}
          className="type-eyebrow -mr-2 inline-flex h-11 items-center rounded-sm px-2 text-ink-muted underline decoration-transparent underline-offset-[6px] transition-[color,text-decoration-color] duration-150 ease-out-quint hover:text-ink hover:decoration-line-strong"
        >
          Lookbook
        </Link>
      </nav>
    </header>
  );
}
