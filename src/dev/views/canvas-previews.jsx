import { useMemo } from 'react';
import { GARMENTS } from '@/assets/garments';
import { AppProviders } from '@/app/providers.jsx';
import { GarmentPreview, ProjectPreview } from '@/components/preview';
import { createMotifInstance, createProject } from '@/model';

/*
 * Dev lab: ProjectPreview (engine renders, lazy, cached) and GarmentPreview
 * (flat SVG) for every garment, front and back.
 */
const params = new URLSearchParams(window.location.search);

function usePreviewProjects() {
  return useMemo(
    () =>
      GARMENTS.map((g, i) => {
        const project = createProject({ garmentId: g.id, name: `${g.name} preview` });
        const lotus = createMotifInstance({ source: { kind: 'motif', motifId: 'kalamkari-lotus' }, x: 600, y: 760, width: 220, height: 220 });
        return { ...project, id: `prj_previewlab${String(i).padStart(2, '0')}`, motifs: { ...project.motifs, front: [lotus] } };
      }),
    [],
  );
}

function Previews() {
  const projects = usePreviewProjects();
  return (
    <main className="min-h-dvh bg-app p-8 text-ink">
      <p className="type-eyebrow text-accent-text">Lab · previews</p>
      <h1 className="type-serif mt-2 text-title">Project and garment previews</h1>
      <section className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
        {projects.map((project) => (
          <figure key={project.id} className="grid gap-2">
            <ProjectPreview project={project} width={220} className="rounded-md shadow-hairline" />
            <figcaption className="text-label text-ink-muted">{project.name}</figcaption>
          </figure>
        ))}
      </section>
      <h2 className="type-serif mt-12 text-heading">Garment flats</h2>
      <section className="mt-4 grid grid-cols-4 gap-4 sm:grid-cols-6 lg:grid-cols-10">
        {GARMENTS.flatMap((g) =>
          ['front', 'back'].map((view) => (
            <div key={`${g.id}-${view}`} className="rounded-md border border-line bg-surface p-2">
              <GarmentPreview garmentId={g.id} view={view} className="aspect-[4/5] w-full" />
              <p className="mt-1 truncate text-micro text-ink-subtle">
                {g.name} · {view}
              </p>
            </div>
          )),
        )}
      </section>
    </main>
  );
}

/** Lab view: /lab.html?view=canvas-previews[&theme=dark] */
export default function CanvasPreviewsView() {
  return (
    <AppProviders theme={params.get('theme') === 'dark' ? 'dark' : 'light'}>
      <Previews />
    </AppProviders>
  );
}
