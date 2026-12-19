/**
 * Title block at the top of an inspector panel: gold eyebrow, serif title,
 * optional one-line description and a row of header actions.
 * @param {object} props
 * @param {string} props.eyebrow
 * @param {string} props.title
 * @param {string} [props.description]
 * @param {import('react').ReactNode} [props.actions]
 */
export function PanelHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="flex items-start gap-2 px-4 pt-4 pb-3">
      <div className="min-w-0 flex-1">
        <p className="type-eyebrow text-accent-text">{eyebrow}</p>
        <h2 className="type-serif mt-1 truncate text-heading text-ink">{title}</h2>
        {description ? <p className="mt-1 text-label text-ink-muted">{description}</p> : null}
      </div>
      {actions ? <div className="-mr-1 flex shrink-0 items-center gap-0.5 pt-0.5">{actions}</div> : null}
    </header>
  );
}
