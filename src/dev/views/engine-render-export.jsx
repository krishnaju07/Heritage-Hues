import { useEffect, useRef, useState } from 'react';
import { GARMENTS, getGarment } from '@/assets/garments';
import { ARTBOARD } from '@/constants';
import { downloadBlob, encodePdf, exportImage, exportPresentation } from '@/engine/export';
import { prepareGarmentAssets, renderGarment } from '@/engine/garment';
import { labParams, labProject, labResolvers, withSampleMotifs } from './engine-render-kit.js';

/*
 * Lab: run each export target and show the file it produced with its pixel size.
 * Query: &garment=<id> &scale=1…4 &run=<job id> (runs one job on load, for QA scripts).
 */
const params = labParams();

/** Looks from the PDF (verbatim text) mapped onto the garments that carry them. */
const LOOK_META = {
  kurta: {
    number: '10',
    title: 'Mehfil Bloom',
    description:
      'A vibrant celebration of contemporary Indian menswear, this statement black cotton kurta features striking hand-embroidered floral and geometric motifs in vivid hues of blue, vermilion and yellow. Paired with fluid vermilion dhoti trousers, the look brings together traditional craftsmanship and a youthful, modern festive spirit.',
    fabric: ['Cotton', 'Hand-Embroidered Details'],
    details: ['Mandarin Collar', 'Multicolour Floral Embroidery', 'Embroidered Cuffs', 'Draped Dhoti Trousers'],
    season: 'festive',
  },
  shirt: {
    number: '05',
    title: 'Plum Monochrome',
    description:
      'A study in understated elegance, where intricate Ajrakh geometry meets contemporary tailoring. A richly patterned silk blouse with a handcrafted floral collar accent is paired with sculpted plum trousers and a coordinating fine-wool overcoat, creating a sophisticated monochromatic silhouette.',
    fabric: ['Hand-block Printed Ajrakh Silk', 'Fine Wool'],
    details: ['Geometric Print Blouse', 'Floral Collar Accent', 'Tailored Plum Trousers', 'Coordinating Overcoat'],
    season: 'autumn-winter',
  },
  blazer: {
    number: '02',
    title: 'Gilded Tailoring',
    description:
      'Where traditional geometry meets contemporary power dressing. A geometric hand-block printed Ajrakh jumpsuit is elevated with structured black tailoring, sculptural gold waist detailing and ornate metallic accents.',
    fabric: ['Hand-blocked Ajrakh silk', 'Tailored wool'],
    details: ['Geometric print', 'Structured blazer', 'Gilded waist embellishment'],
    season: 'spring-summer',
  },
};

const COLLECTION = {
  name: 'Where Ajrakh Meets Kalamkari',
  subtitle: 'Sacred Geometry & Hand-Drawn Lore',
  designer: 'Rupa V',
  intro:
    'Two storied craft traditions converge in a study of colour, line and movement: the resist-dyed geometry of Ajrakh and the hand-drawn narratives of Kalamkari, reimagined as contemporary silhouettes.',
};

function firstPrint(project, garment) {
  for (const region of garment.views.front.regions) {
    const index = (project.regions[region.id]?.prints ?? []).findIndex((l) => l.source);
    if (index >= 0) return { regionId: region.id, layerIndex: index };
  }
  return null;
}

async function pdfJob(project, garment) {
  const scale = 1;
  const canvas = Object.assign(document.createElement('canvas'), { width: ARTBOARD.width * scale, height: ARTBOARD.height * scale });
  const assets = await prepareGarmentAssets(project, garment, 'front', { scale, resolvers: labResolvers });
  renderGarment(canvas.getContext('2d'), { project, garment, viewId: 'front', scale, assets });
  const blob = await encodePdf([{ canvas, widthMm: 120, heightMm: 150, bleedMm: 3, cropMarks: true }], { title: project.name, author: 'HUES Atelier lab' });
  return [{ blob, fileName: `${garment.id}-print.pdf`, width: canvas.width, height: canvas.height }];
}

function jobsFor(garment, scale) {
  const project = withSampleMotifs(labProject(garment, params), garment, 'front');
  const base = { project, garment, scale };
  const print = firstPrint(project, garment);
  const slotId = Object.keys(project.borders).find((id) => project.borders[id].layers?.length) ?? Object.keys(project.borders)[0];
  const looks = GARMENTS.filter((g) => LOOK_META[g.id]).map((g) => ({ project: labProject(g, params), garment: g, meta: LOOK_META[g.id] }));
  const image = (request) => (opts) => exportImage({ ...base, ...request }, opts).then((r) => [r]);
  return [
    { id: 'canvas', label: 'Full canvas · front', run: image({ target: 'canvas', viewId: 'front' }) },
    { id: 'canvas-both', label: 'Full canvas · front + back', run: image({ target: 'canvas', viewId: 'both' }) },
    { id: 'garment', label: 'Garment only (trimmed)', run: image({ target: 'garment', viewId: 'front' }) },
    print && { id: 'tile', label: `Pattern tile · ${print.regionId}`, run: image({ target: 'pattern-tile', ...print, tilePixels: 1024 }) },
    slotId && { id: 'border', label: `Border · ${slotId}`, run: image({ target: 'border', slotId, borderLength: 1200 }) },
    { id: 'motif', label: 'Motif · placed instance', run: image({ target: 'motif', viewId: 'front', instanceId: project.motifs.front[0].id }) },
    { id: 'motif-source', label: 'Motif · library source 1024 px', run: image({ target: 'motif', source: { kind: 'motif', motifId: 'kalamkari-peacock' }, pixelSize: 1024 }) },
    { id: 'too-large', label: 'Size guard (4× both views)', run: image({ target: 'canvas', viewId: 'both', scale: 4 }) },
    looks.length > 0 && { id: 'presentation', label: `Presentation · ${looks.length} looks`, run: (opts) => exportPresentation({ collection: COLLECTION, looks, scale: 1, resolvers: labResolvers, ...opts }) },
    { id: 'pdf', label: 'Print PDF · 120 × 150 mm + 3 mm bleed', run: () => pdfJob(project, garment) },
  ].filter(Boolean);
}

function Result({ entry }) {
  const url = useRef(null);
  url.current ??= URL.createObjectURL(entry.blob);
  useEffect(() => () => URL.revokeObjectURL(url.current), []);
  const isImage = entry.blob.type.startsWith('image/');
  return (
    <figure className="m-0 rounded-md border border-line bg-surface p-3" data-result={entry.fileName} data-width={entry.width ?? ''} data-height={entry.height ?? ''}>
      {isImage && <img src={url.current} alt={entry.fileName} className="block max-h-96 w-full bg-checker object-contain" />}
      <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-2 text-label text-ink-muted">
        <span className="text-ink">{entry.fileName}</span>
        <span className="tabular">
          {entry.width ? `${entry.width} × ${entry.height} px · ` : ''}
          {(entry.blob.size / 1024).toFixed(0)} KB
        </span>
        <button type="button" className="rounded-sm border border-line px-2 py-1 text-ink hover:bg-sunken" onClick={() => downloadBlob(entry.blob, entry.fileName)}>
          Download
        </button>
      </figcaption>
    </figure>
  );
}

export default function EngineRenderExport() {
  const garment = getGarment(params.get('garment')) ?? GARMENTS[0];
  const [scale, setScale] = useState(Number(params.get('scale') ?? 1));
  const [runs, setRuns] = useState({});
  const jobs = jobsFor(garment, scale);
  const run = async (job) => {
    setRuns((r) => ({ ...r, [job.id]: { status: 'running', progress: null } }));
    const started = performance.now();
    try {
      const results = await job.run({ resolvers: labResolvers, onProgress: (progress) => setRuns((r) => ({ ...r, [job.id]: { ...r[job.id], progress } })) });
      setRuns((r) => ({ ...r, [job.id]: { status: 'done', results, ms: performance.now() - started } }));
    } catch (error) {
      setRuns((r) => ({ ...r, [job.id]: { status: 'error', code: error?.code ?? 'error', message: error?.message ?? String(error) } }));
    }
  };
  const autoRun = params.get('run');
  useEffect(() => {
    const job = jobs.find((j) => j.id === autoRun);
    if (job) run(job);
    // Run once on load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="min-h-dvh bg-app p-6 text-ink">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-eyebrow text-accent-text">Engine render · exports</p>
          <h1 className="type-serif text-title">{garment.name}</h1>
        </div>
        <label className="flex items-center gap-2 text-label text-ink-muted">
          Scale
          <select className="rounded-sm border border-line bg-sunken px-2 py-1" value={scale} onChange={(e) => setScale(Number(e.target.value))}>
            {[1, 2, 3, 4].map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
        </label>
      </header>
      <div className="grid gap-6">
        {jobs.map((job) => {
          const state = runs[job.id];
          return (
            <section key={job.id} className="grid gap-3" data-job={job.id} data-status={state?.status ?? 'idle'}>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className="rounded-sm bg-primary px-3 py-1.5 text-label font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
                  disabled={state?.status === 'running'}
                  onClick={() => run(job)}
                >
                  {job.label}
                </button>
                {state?.status === 'running' && <span className="text-label text-ink-muted">{state.progress ? `${state.progress.step}/${state.progress.total} ${state.progress.label}` : 'Starting…'}</span>}
                {state?.status === 'done' && <span className="tabular text-label text-success">{state.ms.toFixed(0)} ms</span>}
                {state?.status === 'error' && <span className="text-label text-danger" data-error-code={state.code}>{state.code}: {state.message}</span>}
              </div>
              {state?.status === 'done' && (
                <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
                  {state.results.map((entry) => (
                    <Result key={entry.fileName} entry={entry} />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
