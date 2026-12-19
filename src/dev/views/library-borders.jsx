import { useEffect, useRef, useState } from 'react';
import { getMotif } from '@/assets/motifs';
import { BORDER_PRESETS } from '@/assets/borders';
import { renderBorderStrip } from '@/engine/border';
import { createResolvers, loadSourceImage, peekSourceImage } from '@/engine/motif';
import { getErrorMessage, reportError } from '@/utils';
import { IVORY } from './library-preview.jsx';

/*
 * Library lab: every border preset laid out as a straight strip by the real border engine, on a
 * fabric ground (borders with a transparent band show the cloth through).
 *   /lab.html?view=library-borders[&theme=dark]
 */

const STRIP_UNITS = 1080;
const resolvers = createResolvers();
const FAMILIES = [
  { id: 'ajrakh', label: 'Ajrakh', note: 'Geometric bands in indigo and madder: kangura, stars, chevrons and jaal.' },
  { id: 'kalamkari', label: 'Kalamkari', note: 'Pen-drawn botanical borders: running vines, lotuses, birds and paisley bushes.' },
  { id: 'classic', label: 'Classic', note: 'Finishing edges for every garment: zari, temple, scallop, picot and lehariya.' },
];
const GROUND = { 'kalamkari-paisley-border': '#fdec03', 'classic-zari-line': '#6b1e2e', 'classic-picot': '#233c62' };

function useBorderStrip(preset, cssWidth) {
  const ref = useRef(null);
  const [state, setState] = useState({ status: 'loading', message: '' });
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    let cancelled = false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const scale = (cssWidth / STRIP_UNITS) * dpr;
    const { style } = preset;
    // Decode each layer at the long side it will be drawn at (wide running motifs are wider than tall).
    const longSide = (layer) => {
      const [w, h] = getMotif(layer.source.motifId)?.size ?? [1, 1];
      return layer.size * style.width * scale * Math.max(1, w / h);
    };
    Promise.all(style.layers.map((layer) => loadSourceImage(layer.source, layer.colors, longSide(layer), resolvers)))
      .then(() => {
        if (cancelled) return;
        const strip = renderBorderStrip(style, {
          length: STRIP_UNITS,
          scale,
          getImage: (layer, pixelSize) => peekSourceImage(layer.source, layer.colors, pixelSize),
        });
        canvas.width = strip.width;
        canvas.height = strip.height;
        canvas.getContext('2d').drawImage(strip, 0, 0);
        setState({ status: 'ready', message: '' });
      })
      .catch((error) => {
        if (cancelled) return;
        reportError(error, `library-borders ${preset.id}`);
        setState({ status: 'error', message: getErrorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [preset, cssWidth]);
  return [ref, state];
}

function BorderStrip({ preset, width }) {
  const [ref, state] = useBorderStrip(preset, width);
  const height = (preset.style.width / STRIP_UNITS) * width;
  const ground = GROUND[preset.id] ?? IVORY;
  return (
    <div className="relative rounded-xs py-5 shadow-hairline" style={{ width, background: ground }}>
      <canvas ref={ref} style={{ width, height, display: 'block' }} role="img" aria-label={`${preset.name} border strip`} />
      {state.status === 'loading' && <span className="type-eyebrow absolute inset-0 grid place-items-center text-ink-subtle">Rendering</span>}
      {state.status === 'error' && <span className="absolute inset-0 grid place-items-center bg-danger-soft text-label text-danger">{state.message}</span>}
    </div>
  );
}

function BorderEntry({ preset, width }) {
  const { style } = preset;
  return (
    <article className="grid gap-3 border-t border-line py-6 lg:grid-cols-[16rem_1fr] lg:items-center">
      <div>
        <h3 className="type-serif text-heading leading-tight">{preset.name}</h3>
        <p className="mt-1 text-micro text-ink-subtle">{preset.id}</p>
        <p className="mt-2 text-label text-ink-muted">{preset.description}</p>
        <p className="tabular mt-2 text-micro text-ink-subtle">
          {style.width}u band · {style.layers.map((l) => `${getMotif(l.source.motifId)?.name ?? l.source.motifId} (${l.mode}${l.arrangement !== 'repeat' ? `, ${l.arrangement}` : ''})`).join(' · ')}
        </p>
      </div>
      <BorderStrip preset={preset} width={width} />
    </article>
  );
}

export default function LibraryBordersView() {
  return (
    <main className="min-h-dvh bg-app px-10 pb-16 text-ink">
      <header className="border-b border-line pb-8 pt-12">
        <p className="type-eyebrow text-accent-text">Heritage Hues Atelier · Library</p>
        <h1 className="type-serif mt-3 text-display">
          Borders <em>&amp;</em> bands
        </h1>
        <p className="mt-4 max-w-[64ch] text-lede text-ink-muted">
          {BORDER_PRESETS.length} complete border styles laid straight by the border engine: band ground, layered motifs and the
          inner and outer rules that follow a hem, cuff or neckline.
        </p>
      </header>
      {FAMILIES.map((family, i) => (
        <section key={family.id} className="mt-10">
          <h2 className="type-eyebrow text-ink-subtle">
            {['I', 'II', 'III'][i]} · {family.label}
          </h2>
          <p className="mt-2 max-w-[64ch] text-body text-ink-muted">{family.note}</p>
          <div className="mt-4">
            {BORDER_PRESETS.filter((p) => p.family === family.id).map((preset) => (
              <BorderEntry key={preset.id} preset={preset} width={1000} />
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
