import { SEASONS } from '@/constants';
import { cn } from '@/utils';

/** Splits a free-text list ("Silk · Cotton-linen", "Silk, linen") into display items. */
export function splitList(text) {
  return String(text ?? '')
    .split(/\s*(?:·|•|\n|;|,)\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function Block({ label, text }) {
  const items = splitList(text);
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="type-serif text-label font-semibold uppercase tracking-[0.14em] text-ink">
        {label}
      </h3>
      <p className="type-serif mt-1 text-body text-ink-muted">{items.join(' · ')}</p>
    </div>
  );
}

/**
 * The lookbook text column of Present mode, modelled on the collection's pages:
 * "LOOK 01 — THE NAME" in Playfair caps, the description, FABRIC and DETAILS
 * blocks, the palette and the season in gold.
 *
 * @param {object} props
 * @param {object} props.project
 * @param {object} props.garment
 * @param {string|null} props.lookNumber    two digits when the design sits in a collection
 * @param {string|null} props.collectionName
 * @param {string} props.titleId
 * @param {boolean} [props.compact]          single-view slides show the heading only
 */
export function PresentLookText({
  project,
  garment,
  lookNumber,
  collectionName,
  titleId,
  compact = false,
}) {
  const look = project.look ?? {};
  const season = SEASONS.find((s) => s.id === look.season)?.label ?? null;
  const palette = Array.isArray(project.palette) ? project.palette : [];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <p className="type-eyebrow text-accent-text">
        {collectionName ?? `${garment.name} · Atelier study`}
      </p>
      <h2 id={titleId} className="type-serif mt-3 text-title uppercase tracking-[0.04em] text-ink">
        {lookNumber ? (
          <>
            Look {lookNumber} <span className="text-ink-subtle">—</span> {project.name}
          </>
        ) : (
          project.name
        )}
      </h2>

      {!compact ? (
        <div className="scrollbar-thin mt-6 min-h-0 flex-1 space-y-6 overflow-y-auto pr-1">
          {look.description ? (
            <p className="type-serif max-w-[46ch] text-lede text-ink">{look.description}</p>
          ) : (
            <p className="type-serif max-w-[46ch] text-lede text-ink-muted">
              A {garment.name.toLowerCase()} from the Atelier. Add a description, fabric and details
              in the inspector to tell its story here.
            </p>
          )}
          <Block label="Fabric" text={look.fabric} />
          <Block label="Details" text={look.details} />
          {palette.length > 0 ? (
            <div>
              <h3 className="type-serif text-label font-semibold uppercase tracking-[0.14em] text-ink">
                Palette
              </h3>
              <ul className="mt-2 flex flex-wrap gap-2" aria-label="Palette">
                {palette.map((color, i) => (
                  <li key={`${color}-${i}`} className="flex items-center gap-1.5">
                    <span
                      aria-hidden
                      className="size-6 rounded-xs border border-line shadow-hairline"
                      style={{ backgroundColor: color }}
                    />
                    <span className="tabular text-micro uppercase text-ink-subtle">{color}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {season ? (
        <p
          className={cn(
            'type-serif mt-auto pt-6 text-right text-lede uppercase tracking-[0.12em] text-accent-text',
          )}
        >
          {season}
        </p>
      ) : null}
    </div>
  );
}
