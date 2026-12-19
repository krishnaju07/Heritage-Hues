import { cloneElement, isValidElement } from 'react';

/**
 * Render an icon given as a component (Lucide `Plus`) or an element (`<Plus />`).
 * Icons are decorative: the control carries the accessible name.
 * @param {import('react').ElementType | import('react').ReactElement | null | undefined} icon
 * @param {{ size?: number, className?: string, strokeWidth?: number }} [props]
 */
export function renderIcon(icon, { size = 16, className, strokeWidth = 1.75 } = {}) {
  if (!icon) return null;
  if (isValidElement(icon)) {
    return cloneElement(icon, { 'aria-hidden': true, focusable: 'false', className: icon.props.className ?? className });
  }
  const Icon = icon;
  return <Icon aria-hidden="true" focusable="false" size={size} strokeWidth={strokeWidth} className={className} />;
}
