import { useMemo, useState } from 'react';
import { GARMENTS, PREVIEW_TONES, buildGarmentPreviewSvg } from '@/assets/garments';

const BAND_TONES = ['#6b1e2e', '#a8823f', '#2f6b4f', '#3c4f7a', '#8a3b12', '#5b2a6e'];
const MODES = [
  { id: 'regions', label: 'Regions' },
  { id: 'original', label: 'Original' },
];

/** Region-partition colours: every region id of a garment gets its own tone. */
function toneMaps(garment) {
  const colors = Object.fromEntries(
    garment.regions.map((r, i) => [r.id, PREVIEW_TONES[i % PREVIEW_TONES.length]]),
  );
  const borderColors = Object.fromEntries(
    garment.borders.map((b, i) => [b.id, BAND_TONES[i % BAND_TONES.length]]),
  );
  return { colors, borderColors };
}

function Plate({ garment, mode, folds }) {
  const svgs = useMemo(() => {
    const options =
      mode === 'regions'
        ? { ...toneMaps(garment), borders: 'all', folds, background: '#f4efe6' }
        : { borders: 'defaults', folds, background: '#f4efe6' };
    return ['front', 'back'].map((viewId) => ({
      viewId,
      svg: buildGarmentPreviewSvg(garment, viewId, options),
    }));
  }, [garment, mode, folds]);

  return (
    <article className="rounded-md border border-line bg-surface p-4 shadow-hairline">
      <header className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="type-serif text-heading">{garment.name}</h2>
        <p className="type-eyebrow text-ink-subtle">{garment.category}</p>
      </header>
      <div className="grid grid-cols-2 gap-3">
        {svgs.map(({ viewId, svg }) => (
          <figure key={viewId} className="m-0">
            <div
              className="overflow-hidden rounded-sm border border-line [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
            <figcaption className="mt-1.5 text-label text-ink-muted capitalize">
              {viewId}
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-3 text-label text-ink-muted">{garment.description}</p>
    </article>
  );
}

/** Lab: all garments, front and back, with region tones or the original design. */
export default function GarmentsGalleryView() {
  const params = new URLSearchParams(window.location.search);
  const [mode, setMode] = useState(params.get('mode') === 'original' ? 'original' : 'regions');
  const [folds, setFolds] = useState(params.get('folds') !== '0');

  return (
    <main className="min-h-dvh bg-app px-8 py-10 text-ink">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="type-eyebrow text-accent-text">Garment library · {GARMENTS.length} flats</p>
          <h1 className="type-serif text-title">Technical flats</h1>
        </div>
        <div className="flex items-center gap-4">
          <div
            role="group"
            aria-label="Colouring"
            className="flex rounded-sm border border-line bg-sunken p-0.5"
          >
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                onClick={() => setMode(m.id)}
                className="rounded-xs px-3 py-1.5 text-label text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus aria-pressed:bg-raised aria-pressed:text-ink aria-pressed:shadow-hairline"
              >
                {m.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-label text-ink-muted">
            <input
              type="checkbox"
              checked={folds}
              onChange={(e) => setFolds(e.target.checked)}
              className="accent-primary"
            />
            Fold lines
          </label>
        </div>
      </header>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 2xl:grid-cols-3">
        {GARMENTS.map((g) => (
          <Plate key={g.id} garment={g} mode={mode} folds={folds} />
        ))}
      </div>
    </main>
  );
}
