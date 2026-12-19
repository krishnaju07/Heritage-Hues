import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/common';
import { BrandLockup } from '@/components/brand';
import { BRAND } from '@/config/brand.js';
import { cn } from '@/utils';
import { MobileMenu } from './MobileMenu.jsx';
import { SiteNavLinks } from './SiteNavLinks.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import { CREATE_PATH, SITE_CONTAINER } from './siteNav.js';

/**
 * Site header: lockup (home link), main navigation, theme switch and the "Start creating"
 * call to action. Below 768 px the nav collapses into MobileMenu.
 *
 * @param {{ onStartDesigning?: () => void }} props  opens the new-design dialog; without it the
 *   button links to the keepsake flow at /create (docs/EXPERIENCE.md §0).
 */
export function SiteHeader({ onStartDesigning }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-app">
      <div className={cn(SITE_CONTAINER, 'flex h-topbar items-center gap-4')}>
        <Link
          to="/"
          className="-ml-1 flex items-center rounded-sm p-1"
          aria-label={`${BRAND.product} ${BRAND.lockup}, home`}
        >
          <BrandLockup size="sm" />
        </Link>
        <nav aria-label="Main" className="ml-auto hidden md:block">
          <SiteNavLinks layout="bar" />
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-2">
          <ThemeToggle className="hidden md:inline-flex" />
          {onStartDesigning ? (
            <Button
              variant="primary"
              size="sm"
              iconRight={ArrowRight}
              onClick={onStartDesigning}
              className="hidden sm:inline-flex"
            >
              Start creating
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              iconRight={ArrowRight}
              to={CREATE_PATH}
              className="hidden sm:inline-flex"
            >
              Start creating
            </Button>
          )}
          <div className="md:hidden">
            <MobileMenu onStartDesigning={onStartDesigning} />
          </div>
        </div>
      </div>
    </header>
  );
}
