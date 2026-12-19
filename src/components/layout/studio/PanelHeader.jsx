import { PanelLeftClose, PanelRightClose } from 'lucide-react';
import { IconButton } from '@/components/common';
import { cn } from '@/utils';

/**
 * Header of a docked studio panel: small-caps eyebrow, a title and an optional
 * collapse button on the panel's outer edge.
 *
 * @param {object} props
 * @param {string} [props.eyebrow]         small-caps label above the title ("Library")
 * @param {import('react').ReactNode} props.title
 * @param {string} [props.titleId]         id for aria-labelledby on the panel
 * @param {'left'|'right'} [props.side]    which edge the panel docks to (sets the collapse icon)
 * @param {() => void} [props.onCollapse]  shows the collapse button when given
 * @param {string} [props.collapseLabel]
 * @param {string} [props.collapseShortcut]
 * @param {import('react').ReactNode} [props.actions] extra header controls, before the collapse button
 * @param {string} [props.className]
 */
export function PanelHeader({
  eyebrow,
  title,
  titleId,
  side = 'left',
  onCollapse,
  collapseLabel = 'Collapse panel',
  collapseShortcut,
  actions,
  className,
}) {
  const CollapseIcon = side === 'left' ? PanelLeftClose : PanelRightClose;
  return (
    <header
      className={cn(
        'flex min-h-13 shrink-0 items-center gap-2 border-b border-line px-4 py-2.5',
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        {eyebrow ? <p className="type-eyebrow text-ink-subtle">{eyebrow}</p> : null}
        <h2 id={titleId} className="type-serif truncate text-lede leading-tight text-headline">
          {title}
        </h2>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
      {onCollapse ? (
        <IconButton
          icon={CollapseIcon}
          label={collapseLabel}
          shortcut={collapseShortcut}
          tooltipSide={side === 'left' ? 'right' : 'left'}
          onClick={onCollapse}
          size="sm"
        />
      ) : null}
    </header>
  );
}
