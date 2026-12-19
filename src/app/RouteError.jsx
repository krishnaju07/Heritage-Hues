import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import { useEffect } from 'react';
import { DOOR_MARK } from '@/assets/brand/doorMark.js';
import { BRAND } from '@/config/brand.js';
import { reportError } from '@/utils';

/** Plain-language copy for an error that reached the router; never shows internals. */
function describe(error) {
  if (isRouteErrorResponse(error) && error.status === 404) {
    return { title: 'This room does not exist', body: 'The page you followed has moved or never existed.' };
  }
  const message = error instanceof Error ? error.message : '';
  if (/dynamically imported module|Importing a module script failed|Loading chunk/i.test(message)) {
    return { title: 'A new version is ready', body: 'The studio was updated while you were here. Reload to continue.' };
  }
  return { title: 'Something went wrong in this room', body: 'Your saved designs are safe on this device. Try again, or go back home.' };
}

/**
 * Router error screen: shown instead of a blank page when a route fails to load or render.
 * Built from plain elements so it works even if the UI kit is what failed.
 */
export default function RouteError() {
  const error = useRouteError();
  const copy = describe(error);

  useEffect(() => {
    reportError(error, 'route');
  }, [error]);

  return (
    <main className="grid min-h-dvh place-items-center bg-app px-6 py-16 text-ink">
      <div className="flex max-w-md flex-col items-center text-center">
        <svg viewBox={DOOR_MARK.viewBox} className="h-16 w-16" aria-hidden>
          <path d={DOOR_MARK.frame} className="fill-brand-frame" />
          <path d={DOOR_MARK.threshold} className="fill-brand-frame" />
          <path d={DOOR_MARK.door} className="fill-brand" />
        </svg>
        <p className="type-eyebrow mt-8 text-accent-text">{BRAND.product}</p>
        <h1 className="type-serif mt-3 text-title text-headline">{copy.title}</h1>
        <p className="mt-4 text-lede text-ink-muted">{copy.body}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-11 rounded-md bg-primary px-5 font-medium text-primary-fg transition-colors hover:bg-primary-hover"
          >
            Try again
          </button>
          <Link
            to="/"
            reloadDocument
            className="inline-flex h-11 items-center rounded-md border border-line-strong px-5 font-medium text-ink transition-colors hover:bg-sunken"
          >
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
