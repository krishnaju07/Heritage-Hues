import { ArrowRight } from 'lucide-react';
import { AjrakhMark, Button } from '@/components/common';
import { SITE_CONTAINER } from '@/components/layout/site';
import { BRAND } from '@/config/brand.js';
import { clsx as cn } from 'clsx';
import { SitePage } from './SitePage.jsx';

/** Route "*": a missing page, with the three ways back in. */
export default function NotFoundPage() {
  return (
    <SitePage title="Page not found">
      <div className={cn(SITE_CONTAINER, 'grid gap-10 py-20 md:grid-cols-12 md:py-28')}>
        <div className="md:col-span-4">
          <AjrakhMark className="size-24 text-accent" />
          <p className="type-serif mt-6 text-display leading-none text-headline">404</p>
        </div>
        <div className="md:col-span-7 md:col-start-6">
          <p className="type-eyebrow text-ink-subtle">Page not found</p>
          <h1 className="type-serif mt-3 text-title text-headline">
            This thread leads <em>nowhere</em>
          </h1>
          <p className="mt-4 max-w-prose text-lede text-ink-muted">
            The page may have moved, or the link is incomplete. Designs and collections live in this
            browser, so a link to one only opens on the device where it was made.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button variant="primary" to="/" iconRight={ArrowRight}>
              Back to the {BRAND.studio}
            </Button>
            <Button to="/projects">Your projects</Button>
            <Button variant="ghost" to="/collections">
              Collections
            </Button>
          </div>
        </div>
      </div>
    </SitePage>
  );
}
