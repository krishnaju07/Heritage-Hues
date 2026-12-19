import { useEffect, useMemo, useState } from 'react';
import { GARMENTS, getGarment } from '@/assets/garments';
import { MOTIFS } from '@/assets/motifs';
import { DesignCanvas, SOURCE_MIME, useCanvasApi } from '@/components/canvas';
import { AppProviders } from '@/app/providers.jsx';
import { FloatingToolbar } from '@/components/toolbar';
import { GarmentPreview } from '@/components/preview';
import { buildMotifSvg } from '@/engine/motif';
import { createMotifInstance, createProject } from '@/model';
import { projectActions, useEditorStore, useProjectStore } from '@/stores';

/*
 * Dev lab: the design canvas and floating toolbar on the real stores, with a
 * fresh project per garment (not saved). Motif tiles on the left can be
 * dragged onto the canvas (the library's drag payload) or clicked to place.
 * ?garment=<id> picks the garment, ?motifs=<n> seeds n placed motifs.
 */
const params = new URLSearchParams(window.location.search);

// QA scripts (scripts/qa/canvas) read and drive the stores through this dev-only handle.
window.__canvasLab = { useProjectStore, useEditorStore, projectActions };

function seedMotifs(project, count) {
  if (!count) return project;
  const ids = ['kalamkari-lotus', 'ajrakh-eight-point-star', 'kalamkari-peacock', 'ajrakh-rosette', 'kalamkari-mango-leaf'];
  const front = Array.from({ length: count }, (_, i) =>
    createMotifInstance({
      source: { kind: 'motif', motifId: ids[i % ids.length] },
      x: 420 + (i % 3) * 180,
      y: 520 + Math.floor(i / 3) * 200,
      width: 150,
      height: 150,
      rotation: i === 1 ? 20 : 0,
      locked: i === 4,
      groupId: i === 2 || i === 3 ? 'grp_labpair01' : null,
    }),
  );
  return { ...project, motifs: { ...project.motifs, front } };
}

function MotifTile({ motif, onPlace }) {
  const src = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildMotifSvg(motif, {}, { width: 96, height: 96 }))}`, [motif]);
  return (
    <button
      type="button"
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData(SOURCE_MIME, JSON.stringify({ kind: 'motif', motifId: motif.id }));
        event.dataTransfer.effectAllowed = 'copy';
      }}
      onClick={() => onPlace(motif)}
      className="group flex flex-col items-center gap-1 rounded-md border border-line bg-surface p-2 text-micro text-ink-muted transition-transform duration-150 hover:-translate-y-0.5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
    >
      <img src={src} alt="" className="size-12" draggable={false} />
      <span className="w-full truncate">{motif.name}</span>
    </button>
  );
}

function Playground() {
  const [garmentId, setGarmentId] = useState(() => (getGarment(params.get('garment')) ? params.get('garment') : GARMENTS[0].id));
  const project = useProjectStore((s) => s.project);
  const view = useEditorStore((s) => s.view);
  const api = useCanvasApi();

  useEffect(() => {
    const fresh = seedMotifs(createProject({ garmentId, name: 'Canvas playground' }), Number(params.get('motifs') ?? 6));
    useProjectStore.getState().replace(fresh);
    return () => useProjectStore.getState().close();
  }, [garmentId]);

  const place = (motif) => {
    const id = projectActions.addMotif(view, {
      source: { kind: 'motif', motifId: motif.id },
      name: motif.name,
      x: 600,
      y: 700,
      width: 160,
      height: (160 * motif.size[1]) / motif.size[0],
    });
    if (id) useEditorStore.getState().select({ type: 'motifs', ids: [id] });
    api.fitToScreen();
  };

  return (
    <div className="grid h-dvh grid-cols-1 grid-rows-[3.5rem_1fr] bg-app text-ink md:grid-cols-[15rem_1fr]">
      <header className="flex items-center gap-4 border-b border-line bg-surface px-4 md:col-span-2">
        <p className="type-eyebrow text-accent-text">Lab · canvas</p>
        <label className="flex items-center gap-2 text-label text-ink-muted">
          Garment
          <select
            value={garmentId}
            onChange={(e) => setGarmentId(e.target.value)}
            className="h-8 rounded-sm border border-line bg-sunken px-2 text-body text-ink"
          >
            {GARMENTS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <span className="hidden text-label text-ink-subtle sm:inline">{project ? `${project.motifs[view].length} motifs on the ${view}` : 'Loading…'}</span>
      </header>
      <aside className="scrollbar-thin hidden overflow-y-auto border-r border-line bg-surface p-3 md:block">
        <p className="type-eyebrow mb-2 text-ink-subtle">Drag or click</p>
        <div className="grid grid-cols-2 gap-2">
          {MOTIFS.slice(0, 16).map((motif) => (
            <MotifTile key={motif.id} motif={motif} onPlace={place} />
          ))}
        </div>
        <p className="type-eyebrow mb-2 mt-5 text-ink-subtle">Garments</p>
        <div className="grid grid-cols-2 gap-2">
          {GARMENTS.map((g) => (
            <button key={g.id} type="button" onClick={() => setGarmentId(g.id)} className="rounded-md border border-line bg-raised p-1">
              <GarmentPreview garmentId={g.id} className="aspect-[4/5] w-full" />
            </button>
          ))}
        </div>
      </aside>
      <main className="relative min-h-0 min-w-0">
        {project ? (
          <DesignCanvas>
            <FloatingToolbar />
          </DesignCanvas>
        ) : null}
      </main>
    </div>
  );
}

/** Lab view: /lab.html?view=canvas-playground[&garment=kurta][&motifs=6][&theme=dark] */
export default function CanvasPlaygroundView() {
  return (
    <AppProviders theme={params.get('theme') === 'dark' ? 'dark' : 'light'}>
      <Playground />
    </AppProviders>
  );
}
