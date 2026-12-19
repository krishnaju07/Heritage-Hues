import { useEffect, useRef, useState } from 'react';
import { GARMENTS } from '@/assets/garments';
import { SAMPLE_COLLECTION } from '@/assets/lookbook';
import { updateRegion } from '@/model';
import {
  assetRepo,
  checkPersistence,
  processUpload,
  projectRepo,
  renderThumbnail,
  startAutosave,
} from '@/services';
import { getLibraryAsset, projectActions, useCollectionStore, useProjectStore } from '@/stores';

/*
 * Dev lab: exercises the state module in a real browser (IndexedDB, autosave,
 * createImageBitmap, DOMParser, engine thumbnails), then removes everything it
 * created. /lab.html?view=state-inspector
 */

const HOSTILE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" onload="alert(1)">
<script>alert(2)</script><foreignObject><iframe xmlns="http://www.w3.org/1999/xhtml" src="https://example.com"/></foreignObject>
<a href="javascript:alert(3)"><circle cx="60" cy="60" r="52" fill="#6B1E2E"/></a>
<path d="M60 18 L72 48 L104 48 L78 68 L88 100 L60 80 L32 100 L42 68 L16 48 L48 48 Z" fill="#C9A15A" style="stroke:url(https://example.com/x)"/>
<circle cx="60" cy="60" r="10" fill="rgb(244, 239, 230)"/></svg>`;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function makePngFile() {
  const canvas = document.createElement('canvas');
  canvas.width = 3000;
  canvas.height = 1500;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1f2a44';
  ctx.fillRect(0, 0, 3000, 1500);
  ctx.fillStyle = '#c9a15a';
  for (let x = 150; x < 3000; x += 300)
    for (let y = 150; y < 1500; y += 300) ctx.fillRect(x - 60, y - 60, 120, 120);
  return new Promise((resolve) =>
    canvas.toBlob(
      (blob) => resolve(new File([blob], 'Indigo grid.png', { type: 'image/png' })),
      'image/png',
    ),
  );
}

async function runChecks(report, previews) {
  const created = { projects: [], assets: [] };
  const step = async (label, fn) => {
    const started = performance.now();
    try {
      const detail = await fn();
      report({ label, ok: true, detail, ms: Math.round(performance.now() - started) });
    } catch (error) {
      report({
        label,
        ok: false,
        detail: error?.userMessage ?? error?.message ?? String(error),
        ms: Math.round(performance.now() - started),
      });
    }
  };
  const garment = GARMENTS[0];
  const autosave = startAutosave(useProjectStore);
  try {
    await step('IndexedDB persists (not the memory fallback)', async () => {
      if (!(await checkPersistence())) throw new Error('storage fell back to memory');
      return 'all five databases open';
    });
    await step(`create a ${garment.name} project`, async () => {
      const id = await useProjectStore
        .getState()
        .create({ garmentId: garment.id, name: 'Inspector sample' });
      created.projects.push(id);
      const stored = await projectRepo.get(id);
      if (stored?.id !== id) throw new Error('not stored');
      return `${id} · ${Object.keys(stored.regions).length} regions · ${Object.keys(stored.borders).length} borders`;
    });
    const regionId = garment.regions[0].id;
    await step('edit, autosave 800 ms, read back', async () => {
      projectActions.updateRegion(regionId, { color: '#2f6b4f' });
      await wait(1300);
      const stored = await projectRepo.get(useProjectStore.getState().project.id);
      const { save } = useProjectStore.getState();
      if (stored.regions[regionId].color !== '#2f6b4f' || save.status !== 'saved')
        throw new Error(`status ${save.status}`);
      return `saved at ${save.savedAt}`;
    });
    await step('slider drag (mergeKey) is one undo step; undo / redo', async () => {
      const before = useProjectStore.getState().past.length;
      for (const c of ['#111111', '#222222', '#333333'])
        useProjectStore
          .getState()
          .apply(updateRegion, regionId, { color: c }, { mergeKey: 'drag' });
      const steps = useProjectStore.getState().past.length - before;
      useProjectStore.getState().undo();
      const undone = useProjectStore.getState().project.regions[regionId].color;
      useProjectStore.getState().redo();
      if (steps !== 1 || undone !== '#2f6b4f') throw new Error(`steps ${steps}, undone ${undone}`);
      return `1 step for 3 changes · undo → ${undone}`;
    });
    await step('engine thumbnail (front, scale 0.25)', async () => {
      const url = await renderThumbnail(useProjectStore.getState().project, {
        getAsset: getLibraryAsset,
      });
      previews({ thumbnail: url });
      return `${Math.round(url.length / 1024)} KB ${url.slice(5, 15)}`;
    });
    await step('remix Look 01 from the sample collection', async () => {
      const id = await useCollectionStore.getState().remixSampleLook(SAMPLE_COLLECTION.looks[0]);
      created.projects.push(id);
      const project = await projectRepo.get(id);
      const url = await renderThumbnail(project);
      previews({ remix: url, remixName: project.name });
      return `${project.name} · ${project.garmentId}`;
    });
    await step('hostile SVG upload is sanitised', async () => {
      const asset = await processUpload(
        new File([HOSTILE_SVG], 'Hostile star.svg', { type: 'image/svg+xml' }),
      );
      if (/script|onload|javascript|foreignObject|example\.com/i.test(asset.svg))
        throw new Error('unsafe markup survived');
      previews({
        svg: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(asset.svg)}`,
        svgColors: asset.colors,
      });
      return `${asset.colors.length} colours · ${asset.svg.length} chars`;
    });
    await step('3000 × 1500 PNG decoded, downscaled, re-encoded', async () => {
      const asset = await processUpload(await makePngFile());
      const stored = await assetRepo.save(asset);
      created.assets.push(stored.id);
      previews({ raster: stored.dataUrl });
      return `${stored.width} × ${stored.height} · ${stored.dataUrl.slice(5, 15)}`;
    });
  } finally {
    await autosave.stop();
    useProjectStore.getState().close();
    await Promise.all([
      ...created.projects.map((id) => projectRepo.remove(id)),
      ...created.assets.map((id) => assetRepo.remove(id)),
    ]);
    const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    report({
      label: 'cleanup: test records removed',
      ok: true,
      detail: `${plural(created.projects.length, 'project')}, ${plural(created.assets.length, 'upload')}`,
      ms: 0,
    });
  }
}

function Preview({ title, src, note }) {
  return (
    <figure className="rounded-md border border-line bg-surface p-3">
      <div className="bg-checker grid aspect-[4/5] place-items-center overflow-hidden rounded-sm">
        {src ? (
          <img src={src} alt={title} className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="text-label text-ink-subtle">Waiting…</span>
        )}
      </div>
      <figcaption className="mt-2">
        <p className="type-eyebrow text-ink-subtle">{title}</p>
        {note ? <p className="text-label text-ink-muted">{note}</p> : null}
      </figcaption>
    </figure>
  );
}

export default function StateInspectorView() {
  const [results, setResults] = useState([]);
  const [shots, setShots] = useState({});
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    runChecks(
      (result) => setResults((list) => [...list, result]),
      (patch) => setShots((s) => ({ ...s, ...patch })),
    );
  }, []);

  const failed = results.filter((r) => !r.ok).length;
  const done = results.some((r) => r.label.startsWith('cleanup'));

  return (
    <main className="min-h-dvh bg-app px-10 py-12 text-ink">
      <header className="max-w-3xl">
        <p className="type-eyebrow text-accent-text">State module · dev lab</p>
        <h1 className="type-serif mt-2 text-title">
          Storage, history and <em>uploads</em>, in a real browser
        </h1>
        <p className="mt-3 text-lede text-ink-muted" aria-live="polite">
          {done
            ? failed
              ? `${failed} check${failed > 1 ? 's' : ''} failed.`
              : 'Every check passed.'
            : 'Running checks…'}
        </p>
      </header>
      <div className="mt-10 grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-10">
        <ol className="divide-y divide-line border-y border-line">
          {results.map((r) => (
            <li
              key={r.label}
              className="grid grid-cols-[4.5rem_1fr_auto] items-baseline gap-4 py-3"
            >
              <span className={`type-eyebrow ${r.ok ? 'text-success' : 'text-danger'}`}>
                {r.ok ? 'Pass' : 'Fail'}
              </span>
              <span>
                <span className="block text-body font-medium">{r.label}</span>
                <span className="block break-all text-label text-ink-muted">{r.detail}</span>
              </span>
              <span className="tabular text-label text-ink-subtle">{r.ms} ms</span>
            </li>
          ))}
        </ol>
        <section aria-label="Previews" className="grid grid-cols-2 gap-4">
          <Preview
            title="Thumbnail · first garment"
            src={shots.thumbnail}
            note="renderThumbnail, front view at 0.25"
          />
          <Preview title="Remix · Look 01" src={shots.remix} note={shots.remixName} />
          <Preview
            title="Sanitised SVG upload"
            src={shots.svg}
            note={shots.svgColors?.join('  ')}
          />
          <Preview title="Re-encoded PNG upload" src={shots.raster} note="stored at most 2400 px" />
        </section>
      </div>
    </main>
  );
}
