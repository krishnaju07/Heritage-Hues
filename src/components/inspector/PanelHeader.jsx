/**
 * Title block at the top of an inspector panel: earth-tone eyebrow, serif
 * headline, an optional short hint beside it (e.g. "wearer’s left"), an
 * optional one-line description and a row of header actions.
 * @param {object} props
 * @param {string} props.eyebrow
 * @param {string} props.title
 * @param {string|null} [props.hint]
 * @param {string} [props.description]
 * @param {import('react').ReactNode} [props.actions]
 */
export function PanelHeader({ eyebrow, title, hint, description, actions }) {
  return (
    <header className="flex items-start gap-2 px-4 pt-4 pb-3">
      <div className="min-w-0 flex-1">
        <p className="type-eyebrow text-accent-text">{eyebrow}</p>
        <div className="mt-1 flex min-w-0 flex-wrap items-baseline gap-x-2">
          <h2 className="type-serif min-w-0 truncate text-heading text-headline">{title}</h2>
          {hint ? <span className="shrink-0 text-label text-ink-muted">{hint}</span> : null}
        </div>
        {description ? <p className="mt-1 text-label text-ink-muted">{description}</p> : null}
      </div>
      {actions ? <div className="-mr-1 flex shrink-0 items-center gap-0.5 pt-0.5">{actions}</div> : null}
    </header>
  );
}
