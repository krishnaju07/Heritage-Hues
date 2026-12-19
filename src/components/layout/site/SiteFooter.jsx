import { Link } from 'react-router-dom';
import { HardDrive } from 'lucide-react';
import { BrandLockup } from '@/components/brand';
import { NILAYA } from '@/assets/brand';
import { BRAND } from '@/config/brand.js';
import { cn } from '@/utils';
import { SITE_CONTAINER, SITE_NAV } from './siteNav.js';
import { useStoragePersistence } from './useStoragePersistence.js';

/**
 * Site footer: lockup and tagline, navigation, the on-device storage note (with a warning
 * when the browser will not keep designs), the collection credit and the Nilaya Creative
 * sign-off with its tagline.
 */
export function SiteFooter() {
  const persistent = useStoragePersistence();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className={cn(SITE_CONTAINER, 'grid gap-10 py-12 md:grid-cols-12 md:gap-8 md:py-16')}>
        <div className="md:col-span-5">
          <BrandLockup size="md" />
          <p className="type-serif mt-5 max-w-sm text-lede italic text-ink-muted">
            {BRAND.tagline}
          </p>
        </div>

        <nav aria-label="Footer" className="md:col-span-2">
          <p className="type-eyebrow text-ink-subtle">Explore</p>
          <ul className="mt-3 grid gap-1">
            {SITE_NAV.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="inline-flex h-8 items-center rounded-xs text-body text-ink-muted transition-colors duration-150 hover:text-ink pointer-coarse:h-11"
                >
                  {item.to === '/' ? `The ${item.label}` : item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <section aria-labelledby="footer-device" className="md:col-span-5">
          <p id="footer-device" className="type-eyebrow text-ink-subtle">
            Your designs stay with you
          </p>
          <div className="mt-3 flex gap-3">
            <HardDrive
              aria-hidden="true"
              size={18}
              strokeWidth={1.5}
              className="mt-0.5 shrink-0 text-accent-text"
            />
            <p className="max-w-prose text-body text-ink-muted">
              The {BRAND.studio} runs entirely in your browser. Designs, uploads and collections are
              saved on this device only; nothing is sent to a server, and there is no account to
              create.
            </p>
          </div>
          {persistent === false ? (
            <p
              role="status"
              className="mt-3 rounded-sm border border-warning/40 bg-sunken px-3 py-2 text-label text-warning"
            >
              This browser is not keeping data between visits (private browsing or storage turned
              off). Your designs will be lost when this tab closes, so download a keepsake of
              anything you want to keep.
            </p>
          ) : null}
        </section>
      </div>

      <div className="border-t border-line">
        <div
          className={cn(
            SITE_CONTAINER,
            'flex flex-col gap-2 py-5 text-label text-ink-subtle sm:flex-row sm:items-center sm:justify-between',
          )}
        >
          <p>
            Collection, photography and prints: {BRAND.designer} — {BRAND.lookbook}
          </p>
          <p>
            © {year} {BRAND.umbrella}
            <span aria-hidden="true"> · </span>
            <span className="sr-only">, </span>
            <span className="type-serif text-body italic text-ink-muted">{NILAYA.tagline}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
