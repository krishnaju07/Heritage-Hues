/*
 * Shared pieces for the engine-print lab views (dev only): library loading with
 * a fixture fallback, image preloading, a DPR-aware canvas, quiet controls and
 * timing helpers. As a view it links the three engine-print labs.
 */
import { useEffect, useRef, useState } from 'react';
import { reportError } from '@/utils';
import { createResolvers, loadSourceImage } from '@/engine/motif';

const motifModules = import.meta.glob('../../assets/motifs/index.js');
const borderModules = import.meta.glob('../../assets/borders/index.js');

function starPath(cx, cy, outer, inner, points) {
  const step = Math.PI / points;
  const pts = Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + i * step;
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${pts.join(' L')} Z`;
}

/** Fixture used only when the motif library is not available. */
export const FIXTURE_STAR = Object.freeze({
  id: 'fixture-eight-point-star',
  name: 'Eight-point star (fixture)',
  category: 'ajrakh',
  tags: ['star'],
  size: [100, 100],
  defaultColors: { primary: '#9c2f2a', secondary: '#f1e6d0', accent: '#1f2a44', ink: '#211c1a' },
  shapes: [
    { d: starPath(50, 50, 48, 30, 8), fill: 'primary' },
    { d: starPath(50, 50, 30, 18, 8), fill: 'secondary' },
    { d: 'M50 38 A12 12 0 1 1 50 62 A12 12 0 1 1 50 38 Z', fill: 'accent' },
  ],
});

/** Colourways drawn from the lookbook and the Print Archive (lab content, raw hex is artwork data). */
export const COLOURWAYS = Object.freeze([
  { id: 'madder', name: 'Madder & indigo', ground: '#1f2a44', colors: { primary: '#b3362f', secondary: '#efe3cc', accent: '#d9a441', ink: '#0f1424' } },
  { id: 'terracotta', name: 'Terracotta bloom', ground: '#e6c7a6', colors: { primary: '#a4492b', secondary: '#f3dcc3', accent: '#7a2f1d', ink: '#5a2415' } },
  { id: 'coral', name: 'Archive 01 coral', ground: '#f4a688', colors: { primary: '#d4553a', secondary: '#fcd9c4', accent: '#e9b24a', ink: '#8a2b1c' } },
  { id: 'ogee', name: 'Archive 02 violet', ground: '#4b1673', colors: { primary: '#d63c7a', secondary: '#35b3aa', accent: '#f2c14e', ink: '#2a0b40' } },
  { id: 'ivory', name: 'Ivory & ink', ground: '#f4efe6', colors: { primary: '#211c1a', secondary: '#a8823f', accent: '#6b1e2e', ink: '#211c1a' } },
]);

/** Library motifs and border presets, or the fixture when the library has not landed. */
export function useLibrary() {
  const [library, setLibrary] = useState(() => ({
    status: 'loading',
    motifs: [FIXTURE_STAR],
    borders: [],
    getMotif: (id) => (id === FIXTURE_STAR.id ? FIXTURE_STAR : null),
  }));
  useEffect(() => {
    let live = true;
    const load = async () => {
      const [motifs, borders] = await Promise.all([
        Object.values(motifModules)[0]?.(),
        Object.values(borderModules)[0]?.(),
      ]);
      if (!live) return;
      const list = motifs?.MOTIFS?.length ? motifs.MOTIFS : [FIXTURE_STAR];
      const byId = new Map(list.map((m) => [m.id, m]));
      setLibrary({
        status: motifs ? 'library' : 'fixture',
        motifs: list,
        borders: borders?.BORDER_PRESETS ?? [],
        getMotif: (id) => byId.get(id) ?? null,
      });
    };
    load().catch((error) => reportError(error, 'lab library'));
    return () => {
      live = false;
    };
  }, []);
  return library;
}

/**
 * Preload source images; returns a version number that changes whenever more images are ready,
 * so canvases can redraw with peekSourceImage.
 * @param {Array<{ source: object, colors: object, pixelSize: number }>} requests
 */
export function useSourceImages(requests, getMotif) {
  const [version, setVersion] = useState(0);
  const key = JSON.stringify(requests);
  useEffect(() => {
    let live = true;
    const resolvers = createResolvers({ getMotif, getAsset: () => null });
    const list = JSON.parse(key);
    Promise.allSettled(list.map((r) => loadSourceImage(r.source, r.colors, r.pixelSize, resolvers))).then((results) => {
      results.filter((r) => r.status === 'rejected').forEach((r) => reportError(r.reason, 'lab image'));
      if (live) setVersion((v) => v + 1);
    });
    return () => {
      live = false;
    };
  }, [key, getMotif]);
  return version;
}

/** Canvas drawn at device resolution. `draw(ctx, { dpr })` runs whenever it changes. */
export function LabCanvas({ width, height, draw, label, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    draw(ctx, { dpr });
  }, [width, height, draw]);
  return <canvas ref={ref} role="img" aria-label={label} className={className} style={{ width, height }} />;
}

export function RangeControl({ label, value, min, max, step = 1, unit = '', onChange }) {
  const id = `lab-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-label text-ink-muted">
          {label}
        </label>
        <span className="tabular text-label text-ink">
          {value}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-8 w-full cursor-pointer accent-primary"
      />
    </div>
  );
}

export function SelectControl({ label, value, options, onChange }) {
  const id = `lab-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-label text-ink-muted">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 rounded-sm border border-line bg-sunken px-2 text-body text-ink hover:border-line-strong"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ToggleControl({ label, checked, onChange }) {
  return (
    <label className="flex h-8 cursor-pointer items-center justify-between gap-3 text-label text-ink-muted">
      {label}
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-primary" />
    </label>
  );
}

/** Two-column lab page: narrow control rail, wide plate area. */
export function LabShell({ eyebrow, title, lede, controls, children }) {
  return (
    <main className="min-h-dvh bg-app text-ink">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-8 py-10 lg:grid-cols-[264px_1fr]">
        <aside className="lg:sticky lg:top-10 lg:self-start">
          <p className="type-eyebrow text-accent-text">{eyebrow}</p>
          <h1 className="type-serif mt-2 text-title">{title}</h1>
          <p className="mt-3 text-body text-ink-muted">{lede}</p>
          <div className="mt-8 grid gap-4 border-t border-line pt-6">{controls}</div>
        </aside>
        <div className="grid min-w-0 gap-12">{children}</div>
      </div>
    </main>
  );
}

export function Section({ eyebrow, title, children, aside }) {
  return (
    <section className="grid gap-5">
      <header className="flex items-end justify-between gap-6 border-b border-line pb-3">
        <div>
          <p className="type-eyebrow text-ink-subtle">{eyebrow}</p>
          <h2 className="type-serif mt-1 text-heading">{title}</h2>
        </div>
        {aside}
      </header>
      {children}
    </section>
  );
}

/**
 * Median duration of `fn` in ms. Canvas work is queued for the GPU, so each batch ends with a
 * 1 px readback of `ctx` that waits for the queued drawing; the batch time is divided by its size.
 */
let probe = null;

export function measureMedian(fn, ctx, { batches = 9, batchSize = 5 } = {}) {
  // Copy one pixel into a CPU-backed probe and read it there: waits for the GPU without
  // repeated readbacks of the measured canvas itself.
  probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const flush = () => {
    probe.drawImage(ctx.canvas, 0, 0, 1, 1, 0, 0, 1, 1);
    probe.getImageData(0, 0, 1, 1);
  };
  fn();
  flush();
  const times = [];
  for (let b = 0; b < batches; b += 1) {
    const start = performance.now();
    for (let i = 0; i < batchSize; i += 1) fn();
    flush();
    times.push((performance.now() - start) / batchSize);
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)];
}

/** Initial lab settings from the URL (?motif=…&rotation=…), so screenshots can pin a state. */
export function queryValue(name, fallback) {
  const raw = new URLSearchParams(window.location.search).get(name);
  if (raw === null) return fallback;
  if (typeof fallback === 'number') {
    const n = Number(raw);
    return Number.isFinite(n) ? n : fallback;
  }
  if (typeof fallback === 'boolean') return raw === '1' || raw === 'true';
  return raw;
}

/** Timing table: label, measured ms, and whether it meets the target. */
export function TimingTable({ rows, target }) {
  if (!rows.length) return <p className="text-label text-ink-subtle">Measuring…</p>;
  return (
    <dl className="grid grid-cols-[1fr_auto_auto] gap-x-6 gap-y-1.5 text-label" data-testid="timings">
      {rows.map((r) => (
        <div key={r.label} className="contents">
          <dt className="text-ink-muted">{r.label}</dt>
          <dd className="tabular text-right text-ink">{r.ms.toFixed(2)} ms</dd>
          <dd className={r.ms < target ? 'text-success' : 'text-danger'}>{r.ms < target ? `< ${target} ms` : `over ${target} ms`}</dd>
        </div>
      ))}
    </dl>
  );
}

const VIEWS = [
  ['engine-print-repeats', 'Repeats', 'All eight repeat types in a mihrab plate, plus 3 × 3 tile mosaics.'],
  ['engine-print-borders', 'Borders', 'Bands along an S-curve hem, a neckline and a straight edge.'],
  ['engine-print-warp', 'Warps', 'Flare and drape remapping of region prints.'],
];

export default function EnginePrintKitView() {
  return (
    <LabShell eyebrow="Engine · print" title="Print engine labs" lede="Visual checks for geometry, patterns and borders." controls={null}>
      <ul className="grid gap-4">
        {VIEWS.map(([view, name, text]) => (
          <li key={view} className="border-b border-line pb-4">
            <a className="type-serif text-heading text-primary-text hover:underline" href={`?view=${view}`}>
              {name}
            </a>
            <p className="mt-1 text-body text-ink-muted">{text}</p>
          </li>
        ))}
      </ul>
    </LabShell>
  );
}
