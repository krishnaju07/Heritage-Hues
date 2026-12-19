import { seasonLabel, toDisplayList } from '../lib/looks.js';

function Block({ label, items }) {
  if (!items.length) return null;
  return (
    <div>
      <h4 className="type-serif text-body font-semibold uppercase tracking-wide">{label}</h4>
      <p className="mt-1 text-body text-ink-muted">{items.join(' · ')}</p>
    </div>
  );
}

/**
 * The text half of a lookbook spread: "LOOK 01 — THE PINK CAPE", description, FABRIC and
 * DETAILS blocks and the season tag in gold, as on the PDF pages.
 *
 * @param {object} props
 * @param {string} props.number          '01'
 * @param {string} props.title
 * @param {string} props.headingId
 * @param {string} [props.description]
 * @param {string|string[]} [props.fabric]
 * @param {string|string[]} [props.details]
 * @param {string|null} [props.season]
 * @param {import('react').ReactNode} [props.children]   actions under the text
 */
export function LookCopy({
  number,
  title,
  headingId,
  description,
  fabric,
  details,
  season,
  children,
}) {
  const label = seasonLabel(season);
  return (
    <div className="grid content-start gap-6">
      <div>
        <h3
          id={headingId}
          className="type-serif text-heading uppercase tracking-wide text-headline"
        >
          Look {number} — {title}
        </h3>
        {description ? (
          <p className="mt-4 max-w-prose text-lede text-ink-muted">{description}</p>
        ) : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Block label="Fabric" items={toDisplayList(fabric)} />
        <Block label="Details" items={toDisplayList(details)} />
      </div>
      {label ? (
        <p className="type-serif text-body uppercase tracking-wide text-accent-text">{label}</p>
      ) : null}
      {children ? <div className="flex flex-wrap gap-3">{children}</div> : null}
    </div>
  );
}
