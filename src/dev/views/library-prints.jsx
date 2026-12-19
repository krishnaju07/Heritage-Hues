import { useEffect, useRef, useState } from 'react';
import { getMotif } from '@/assets/motifs';
import { ARCHIVE_PRINT_PRESETS, PRINT_PRESETS } from '@/assets/prints';
import { SAMPLE_COLLECTION } from '@/assets/lookbook';
import { createResolvers, loadSourceImage } from '@/engine/motif';
import { paintPrintLayer } from '@/engine/pattern';
import { getErrorMessage, reportError } from '@/utils';

/*
 * Library lab: every print preset rendered by the real pattern engine on a 600 × 600-unit swatch.
 * Print Archive presets sit beside the lookbook's swatch of the same pattern for comparison.
 *   /lab.html?view=library-prints[&theme=dark][&only=archive]
 */

const SWATCH_UNITS = 600;
const resolvers = createResolvers();

/** Paint a preset's base colour and layers onto a canvas showing SWATCH_UNITS garment units. */
function usePrintSwatch(preset, cssSize) {
  const ref = useRef(null);
  const [state, setState] = useState({ status: 'loading', message: '' });
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    let cancelled = false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const scale = (cssSize / SWATCH_UNITS) * dpr;
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);
    Promise.all(preset.prints.map((layer) => loadSourceImage(layer.source, layer.colors, layer.size * scale, resolvers)))
      .then((images) => {
        if (cancelled) return;
        const ctx = canvas.getContext('2d');
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.fillStyle = preset.color;
        ctx.fillRect(0, 0, SWATCH_UNITS, SWATCH_UNITS);
        const bounds = { x: 0, y: 0, width: SWATCH_UNITS, height: SWATCH_UNITS };
        preset.prints.forEach((layer, i) => paintPrintLayer(ctx, { layer, bounds, grain: 0, scale, image: images[i] }));
        setState({ status: 'ready', message: '' });
      })
      .catch((error) => {
        if (cancelled) return;
        reportError(error, `library-prints ${preset.id}`);
        setState({ status: 'error', message: getErrorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [preset, cssSize]);
  return [ref, state];
}

function Plate({ label, children, size }) {
  return (
    <figure className="m-0">
      <div className="relative overflow-hidden rounded-xs shadow-hairline" style={{ width: size, height: size }}>
        {children}
      </div>
      <figcaption className="type-eyebrow mt-2 text-ink-subtle">{label}</figcaption>
    </figure>
  );
}

function PrintSwatch({ preset, size }) {
  const [ref, state] = usePrintSwatch(preset, size);
  return (
    <>
      <canvas ref={ref} style={{ width: size, height: size }} role="img" aria-label={`${preset.name}, rendered by the pattern engine`} />
      {state.status === 'loading' && <span className="type-eyebrow absolute inset-0 grid place-items-center bg-sunken text-ink-subtle">Rendering</span>}
      {state.status === 'error' && <span className="absolute inset-0 grid place-items-center bg-danger-soft p-4 text-label text-danger">{state.message}</span>}
    </>
  );
}

function LayerList({ preset }) {
  return (
    <ul className="mt-3 grid gap-1">
      {preset.prints.map((layer, i) => (
        <li key={i} className="flex items-baseline gap-2 text-label text-ink-muted">
          <span className="tabular text-micro text-ink-subtle">L{i + 1}</span>
          <span>{getMotif(layer.source.motifId)?.name ?? layer.source.motifId}</span>
          <span className="text-micro text-ink-subtle">
            {layer.repeat} · {layer.size}u{layer.rotation ? ` · ${layer.rotation}°` : ''}
          </span>
        </li>
      ))}
    </ul>
  );
}

function ArchiveEntry({ preset, plate }) {
  const source = SAMPLE_COLLECTION.archive.find((a) => a.printPresetId === preset.id);
  return (
    <article className="grid gap-4 border-t border-line pt-6">
      <header className="flex items-baseline gap-4">
        <span className="type-serif text-title text-accent-text">{preset.archiveNumber}</span>
        <div>
          <h3 className="type-serif text-heading">{preset.name.replace(/^Print Archive \d+ · /, '')}</h3>
          <p className="text-micro text-ink-subtle">{preset.id}{preset.borderPresetId ? ` · border: ${preset.borderPresetId}` : ''}</p>
        </div>
      </header>
      <div className="flex flex-wrap gap-4">
        <Plate label="Recreated · vector repeat" size={plate}>
          <PrintSwatch preset={preset} size={plate} />
        </Plate>
        {source && (
          <Plate label="Lookbook · Rupa V" size={plate}>
            <img src={source.image.src} alt={source.image.alt} width={plate} height={plate} className="h-full w-full object-cover" />
          </Plate>
        )}
      </div>
      <p className="max-w-[62ch] text-body text-ink-muted">{preset.description}</p>
      <LayerList preset={preset} />
    </article>
  );
}

function PresetCard({ preset, plate }) {
  return (
    <article>
      <Plate label={preset.family} size={plate}>
        <PrintSwatch preset={preset} size={plate} />
      </Plate>
      <h3 className="type-serif mt-1 text-lede leading-tight">{preset.name}</h3>
      <p className="text-micro text-ink-subtle">{preset.id}</p>
      <p className="mt-2 text-label text-ink-muted">{preset.description}</p>
      <LayerList preset={preset} />
    </article>
  );
}

export default function LibraryPrintsView() {
  const only = new URLSearchParams(window.location.search).get('only');
  const others = PRINT_PRESETS.filter((p) => p.family !== 'archive');
  return (
    <main className="min-h-dvh bg-app px-10 pb-16 text-ink">
      <header className="border-b border-line pb-8 pt-12">
        <p className="type-eyebrow text-accent-text">Heritage Hues Atelier · Library</p>
        <h1 className="type-serif mt-3 text-display">
          The Print <em>Archive</em>, recreated
        </h1>
        <p className="mt-4 max-w-[64ch] text-lede text-ink-muted">
          {PRINT_PRESETS.length} print presets drawn by the pattern engine on a 600-unit swatch. The ten archive patterns are
          rebuilt from library motifs and shown beside Rupa V’s original swatches.
        </p>
      </header>
      <section className="mt-10">
        <h2 className="type-eyebrow text-ink-subtle">I · The Print Archive</h2>
        <div className="mt-6 grid gap-x-12 gap-y-10 xl:grid-cols-2">
          {ARCHIVE_PRINT_PRESETS.map((preset) => (
            <ArchiveEntry key={preset.id} preset={preset} plate={300} />
          ))}
        </div>
      </section>
      {only !== 'archive' && (
        <section className="mt-16 border-t border-line pt-10">
          <h2 className="type-eyebrow text-ink-subtle">II · Looks and classic prints</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-8 gap-y-12 md:grid-cols-3 xl:grid-cols-4">
            {others.map((preset) => (
              <PresetCard key={preset.id} preset={preset} plate={300} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
