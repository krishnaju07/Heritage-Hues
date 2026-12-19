import { useEffect, useRef } from 'react';
import { SiteFooter } from './SiteFooter.jsx';
import { SiteHeader } from './SiteHeader.jsx';
import { useDocumentTitle } from './useDocumentTitle.js';

/* The first page of a visit keeps the browser's natural focus; later route changes move focus
   to the new page's main landmark so screen readers announce it. */
let hasRenderedPage = false;

/**
 * Page frame for Home, Projects and Collections: skip link, header, main landmark, footer and
 * document title. Each route renders it itself (navigation scroll belongs to the app shell's
 * RoomTransition).
 *
 * @param {object} props
 * @param {string} [props.title]               page name for document.title (Home passes none)
 * @param {() => void} [props.onStartDesigning] opens the new-design dialog from the header
 * @param {import('react').ReactNode} props.children
 */
export function SiteLayout({ title, onStartDesigning, children }) {
  const mainRef = useRef(null);
  useDocumentTitle(title);

  useEffect(() => {
    if (hasRenderedPage) mainRef.current?.focus({ preventScroll: true });
    hasRenderedPage = true;
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-app text-ink">
      <a
        href="#main"
        className="fixed left-4 top-3 z-50 -translate-y-24 rounded-sm bg-primary px-4 py-2 text-body font-medium text-primary-fg shadow-pop transition-transform duration-150 focus-visible:translate-y-0"
      >
        Skip to content
      </a>
      <SiteHeader onStartDesigning={onStartDesigning} />
      <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
