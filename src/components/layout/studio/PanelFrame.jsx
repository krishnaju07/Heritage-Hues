import { cn } from '@/utils';

/**
 * Docked studio panel chrome: a paper-like column with a hairline on its inner
 * edge, an optional header, a thin-scrollbar scroll area and an optional footer.
 * The panel is a labelled landmark (`aside` by default) so screen-reader users
 * can jump between the library and the inspector.
 *
 * @param {object} props
 * @param {'aside'|'section'|'div'} [props.as='aside']
 * @param {string} [props.label]            accessible name (or use labelledBy)
 * @param {string} [props.labelledBy]       id of the visible panel title
 * @param {'left'|'right'|'none'} [props.side='left']  edge the panel docks to (hairline goes on the other edge)
 * @param {import('react').ReactNode} [props.header]
 * @param {import('react').ReactNode} [props.footer]
 * @param {boolean} [props.scroll=true]     wrap children in the scroll area
 * @param {string} [props.className]
 * @param {string} [props.bodyClassName]
 * @param {import('react').ReactNode} props.children
 * @param {import('react').Ref<HTMLElement>} [props.ref]
 * @param {import('react').Ref<HTMLDivElement>} [props.bodyRef]  the scroll area (e.g. to reset its scroll)
 */
export function PanelFrame({
  as: Tag = 'aside',
  label,
  labelledBy,
  side = 'left',
  header,
  footer,
  scroll = true,
  className,
  bodyClassName,
  children,
  ref,
  bodyRef,
  ...rest
}) {
  return (
    <Tag
      ref={ref}
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      className={cn(
        'flex h-full min-h-0 flex-col bg-surface text-ink',
        side === 'left' && 'border-r border-line',
        side === 'right' && 'border-l border-line',
        className,
      )}
      {...rest}
    >
      {header}
      {scroll ? (
        <div
          ref={bodyRef}
          className={cn(
            'scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain',
            bodyClassName,
          )}
        >
          {children}
        </div>
      ) : (
        <div className={cn('flex min-h-0 flex-1 flex-col', bodyClassName)}>{children}</div>
      )}
      {footer ? <div className="shrink-0 border-t border-line">{footer}</div> : null}
    </Tag>
  );
}
