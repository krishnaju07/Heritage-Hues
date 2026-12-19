import { useEffect } from 'react';
import { TITLE_SUFFIX } from '@/config/brand.js';

/**
 * Format a page title: "Projects — Heritage Hues by Nilaya Creative". With no title, the
 * suffix alone (used by Home).
 * @param {string|null|undefined} title
 */
export function formatDocumentTitle(title) {
  const clean = typeof title === 'string' ? title.trim() : '';
  return clean ? `${clean} — ${TITLE_SUFFIX}` : TITLE_SUFFIX;
}

/** Keep document.title in step with the page. */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = formatDocumentTitle(title);
  }, [title]);
}
