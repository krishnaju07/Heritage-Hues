import { useEffect, useRef, useState } from 'react';
import { FRAMES } from '@/assets/garments';
import { getBorderPreset } from '@/assets/borders';
import { getKeepsakeFormat } from '@/assets/keepsakes';
import { getPrintPreset } from '@/assets/prints';
import { ARTBOARD } from '@/constants';
import { prepareGarmentAssets, renderGarment } from '@/engine/garment';
import { createResolvers } from '@/engine/motif';
import { createProject } from '@/model';

/*
 * Lab: the seven keepsake frames (docs/EXPERIENCE.md §2) from their defaults,
 * rendered by the real compositor. Projects come from createProject; the
 * frame's realism and stage are applied on top, as the frame studio opens them.
 * /lab.html?view=frames-gallery[&theme=dark][&views=front|back|both][&crop=1][&frame=<id>][&scale=0.5]
 * crop=1 shows only the frame rectangle (`bounds`), as exportFrame crops it.
 */
const params = new URLSearchParams(window.location.search);
const resolvers = createResolvers({ getAsset: () => null });
const VIEW_CHOICES = [
  { id: 'both', label: 'Front and back' },
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
];
const SCALE = Math.min(1.5, Math.max(0.2, Number(params.get('scale')) || 0.5));

/** Renders run one at a time so a loaded page stays responsive. */
let queue = Promise.resolve();
const enqueue = (job) => {
  queue = queue.then(job, job);
  return queue;
};

function frameProject(frame) {
  const project = createProject({ garmentId: frame.id });
  const { realism, stage } = frame.defaults;
  return { ...project, realism: { ...realism }, stage: { ...project.stage, ...stage } };
}

async function renderFrame(canvas, frame, viewId, crop) {
  const project = frameProject(frame);
  const assets = await prepareGarmentAssets(project, frame, viewId, { scale: SCALE, resolvers });
  const full = document.createElement('canvas');
  full.width = Math.round(ARTBOARD.width * SCALE);
  full.height = Math.round(ARTBOARD.height * SCALE);
  renderGarment(full.getContext('2d'), { project, garment: frame, viewId, scale: SCALE, assets });
  const box = crop
    ? { x: frame.bounds.x, y: frame.bounds.y, width: frame.bounds.width, height: frame.bounds.height }
    : { x: 0, y: 0, ...ARTBOARD };
  canvas.width = Math.round(box.width * SCALE);
  canvas.height = Math.round(box.height * SCALE);
  canvas.getContext('2d').drawImage(full, -box.x * SCALE, -box.y * SCALE);
  return assets.failures.length;
}

function FrameView({ frame, viewId, crop }) {
  const ref = useRef(null);
  const [state, setState] = useState({ status: 'rendering', missing: 0, message: '' });
  useEffect(() => {
    let alive = true;
    enqueue(() => (alive ? renderFrame(ref.current, frame, viewId, crop) : null))
      .then((missing) => alive && setState({ status: 'ready', missing: missing ?? 0, message: '' }))
      .catch((error) => alive && setState({ status: 'error', missing: 0, message: String(error?.message ?? error) }));
    return () => {
      alive = false;
    };
  }, [frame, viewId, crop]);
  return (
    <figure className="m-0" data-frame={frame.id} data-view={viewId} data-status={state.status}>
      <canvas
        ref={ref}
        aria-label={`${frame.name}, ${viewId}`}
        className="block h-auto w-full rounded-sm border border-line bg-sunken"
      />
      <figcaption className="mt-1.5 flex justify-between text-label text-ink-muted">
        <span className="capitalize">{viewId}</span>
        {state.status === 'rendering' && <span>Rendering…</span>}
        {state.status === 'ready' && state.missing > 0 && <span className="text-danger">{state.missing} images missing</span>}
        {state.status === 'error' && <span className="text-danger">{state.message}</span>}
      </figcaption>
    </figure>
  );
}

function FrameCard({ frame, views, crop }) {
  const format = getKeepsakeFormat(frame.keepsakeFormatId);
  const print = getPrintPreset(frame.defaults.printPresetId);
  const border = getBorderPreset(frame.defaults.borders['edge-border'].presetId);
  const { width, height } = frame.bounds;
  return (
    <article className="rounded-md border border-line bg-surface p-4 shadow-hairline">
      <header className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="type-serif text-heading text-headline">
          {frame.name} <span className="text-body text-ink-muted">· {frame.sizeLabel}</span>
        </h2>
        <p className="type-eyebrow text-ink-subtle">{format.name}</p>
      </header>
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${views.length}, minmax(0, 1fr))` }}>
        {views.map((viewId) => (
          <FrameView key={viewId} frame={frame} viewId={viewId} crop={crop} />
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-label">
        <dt className="text-ink-subtle">Field</dt>
        <dd className="text-ink">{print?.name ?? frame.defaults.printPresetId}</dd>
        <dt className="text-ink-subtle">Edge</dt>
        <dd className="text-ink">{border?.name}</dd>
        <dt className="text-ink-subtle">Bounds</dt>
        <dd className="tabular text-ink-muted">
          {frame.bounds.x}, {frame.bounds.y} · {width} × {height} · aspect {(width / height).toFixed(4)}
        </dd>
      </dl>
    </article>
  );
}

/** Lab: every keepsake frame, front and back, through renderGarment. */
export default function FramesGalleryView() {
  const only = params.get('frame');
  const frames = FRAMES.filter((f) => !only || f.id === only);
  const [viewChoice, setViewChoice] = useState(() =>
    VIEW_CHOICES.some((v) => v.id === params.get('views')) ? params.get('views') : 'both',
  );
  const [crop, setCrop] = useState(params.get('crop') === '1');
  const views = viewChoice === 'both' ? ['front', 'back'] : [viewChoice];

  return (
    <main className="min-h-dvh bg-app px-6 py-8 text-ink md:px-10">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="type-eyebrow text-accent-text">Keepsake frames · {frames.length}</p>
          <h1 className="type-serif text-title text-headline">Frames, as the studio opens them</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div role="group" aria-label="Views" className="flex rounded-sm border border-line bg-sunken p-0.5">
            {VIEW_CHOICES.map((choice) => (
              <button
                key={choice.id}
                type="button"
                aria-pressed={viewChoice === choice.id}
                onClick={() => setViewChoice(choice.id)}
                className="min-h-8 rounded-xs px-3 text-label text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus aria-pressed:bg-raised aria-pressed:text-ink aria-pressed:shadow-hairline"
              >
                {choice.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-label text-ink-muted">
            <input type="checkbox" checked={crop} onChange={(e) => setCrop(e.target.checked)} className="accent-primary" />
            Crop to frame
          </label>
        </div>
      </header>
      <div className={only ? 'grid max-w-[1400px] grid-cols-1 gap-6' : 'grid grid-cols-1 gap-6 lg:grid-cols-2 2xl:grid-cols-3'}>
        {frames.map((frame) => (
          <FrameCard key={frame.id} frame={frame} views={views} crop={crop} />
        ))}
      </div>
    </main>
  );
}
