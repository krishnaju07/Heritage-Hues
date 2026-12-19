import { createPortal } from 'react-dom';

/**
 * Render children into document.body (or a given container), outside clipping
 * and stacking contexts. React context and events still flow through.
 * @param {{ children: import('react').ReactNode, container?: Element | null }} props
 */
export function Portal({ children, container }) {
  if (typeof document === 'undefined') return null;
  return createPortal(children, container ?? document.body);
}
