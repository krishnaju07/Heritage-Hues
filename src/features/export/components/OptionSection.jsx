import { useId } from 'react';
import { cn } from '@/utils';

/**
 * A titled group of export choices: small-caps eyebrow, hairline rule, content.
 * The heading id is passed to `children` when it is a function, so radio groups can be
 * labelled by the section title.
 * @param {{ title: string, aside?: import('react').ReactNode, className?: string,
 *           children: import('react').ReactNode | ((headingId: string) => import('react').ReactNode) }} props
 */
export function OptionSection({ title, aside, className, children }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={cn('border-b border-line py-5 last:border-b-0', className)}>
      <div className="mb-3 flex items-center gap-3">
        <h3 id={headingId} className="type-eyebrow shrink-0 text-ink-muted">
          {title}
        </h3>
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
        {aside}
      </div>
      {typeof children === 'function' ? children(headingId) : children}
    </section>
  );
}
