import { useEffect, useRef, useState } from 'react';
import { ARTBOARD } from '@/constants';
import { getGarment } from '@/assets/garments';
import { SAMPLE_COLLECTION, STUDIO_EXTRAS } from '@/assets/lookbook';
import { createProjectFromDesign, createProjectFromSampleLook } from '@/model';
import { prepareGarmentAssets, renderGarment } from '@/engine/garment';
import { createResolvers } from '@/engine/motif';

/*
 * Lab: every lookbook remix rendered by the real engine (front and back), beside the
 * photograph it was drawn from. This is the fidelity check for the remix designs.
 * &look=07 renders one look only.
 */

const SCALE = 0.42;
const resolvers = createResolvers();
const onlyLook = new URLSearchParams(window.location.search).get('look');

/** Draws one view of a project; shows why when it cannot. */
function GarmentRender({ project, viewId, label }) {
  const canvasRef = useRef(null);
  const [state, setState] = useState({ status: 'loading', message: '' });

  useEffect(() => {
    let cancelled = false;
    const garment = getGarment(project.garmentId);
    if (!garment) {
      setState({
        status: 'missing',
        message: `“${project.garmentId}” is not in the garment catalogue yet.`,
      });
      return undefined;
    }
    prepareGarmentAssets(project, garment, viewId, { scale: SCALE, resolvers })
      .then((assets) => {
        if (cancelled || !canvasRef.current) return;
        const canvas = canvasRef.current;
        canvas.width = Math.round(ARTBOARD.width * SCALE);
        canvas.height = Math.round(ARTBOARD.height * SCALE);
        renderGarment(canvas.getContext('2d'), { project, garment, viewId, scale: SCALE, assets });
        setState({ status: 'ready', message: '' });
      })
      .catch((error) => {
        if (!cancelled) setState({ status: 'error', message: error?.message ?? String(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [project, viewId]);

  return (
    <figure className="grid gap-2">
      <div className="relative aspect-[4/5] overflow-hidden rounded-xs bg-sunken shadow-hairline">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`${label}, ${viewId} view, rendered`}
          className="h-full w-full"
        />
        {state.status !== 'ready' ? (
          <p
            role={state.status === 'error' ? 'alert' : 'status'}
            className="absolute inset-0 grid place-items-center p-4 text-center text-label text-ink-muted"
          >
            {state.status === 'loading' ? 'Rendering…' : state.message}
          </p>
        ) : null}
      </div>
      <figcaption className="type-eyebrow text-ink-subtle">{viewId}</figcaption>
    </figure>
  );
}

function RemixRow({ number, title, garmentLabel, photo, project }) {
  return (
    <article className="grid gap-6 border-t border-line py-10 md:grid-cols-[minmax(0,14rem)_1fr_1fr]">
      <div className="grid content-start gap-3">
        <p className="type-eyebrow text-ink-subtle">{number}</p>
        <h2 className="type-serif text-heading">{title}</h2>
        <p className="text-label text-ink-muted capitalize">{garmentLabel}</p>
        {photo ? (
          <img
            src={photo.src}
            width={photo.width}
            height={photo.height}
            alt={photo.alt}
            loading="lazy"
            className="mt-2 w-full rounded-xs shadow-hairline"
          />
        ) : null}
      </div>
      <GarmentRender project={project} viewId="front" label={title} />
      <GarmentRender project={project} viewId="back" label={title} />
    </article>
  );
}

const rows = [
  ...SAMPLE_COLLECTION.looks.map((look) => ({
    key: look.number,
    number: `Look ${look.number}`,
    title: look.title,
    garmentId: look.remix.garmentId,
    photo: look.images.hero,
    open: () => createProjectFromSampleLook(look),
  })),
  ...STUDIO_EXTRAS.map((extra) => ({
    key: extra.id,
    number: `Archive ${extra.archiveNumber}`,
    title: extra.title,
    garmentId: extra.remix.garmentId,
    photo: extra.image,
    open: () =>
      createProjectFromDesign({
        garmentId: extra.remix.garmentId,
        name: extra.remix.name,
        design: extra.remix.design,
      }),
  })),
].filter((row) => !onlyLook || row.key === onlyLook);

/** Builds the project for a row; a garment that is not registered yet is reported, not thrown. */
function projectFor(row) {
  try {
    return { project: row.open(), error: null };
  } catch (error) {
    return { project: null, error: error?.userMessage ?? error?.message ?? String(error) };
  }
}

/** Lab view: remix designs rendered on their garments. */
export default function LookbookRemixView() {
  const [built] = useState(() => rows.map((row) => ({ row, ...projectFor(row) })));
  return (
    <main className="min-h-dvh bg-app px-6 py-12 text-ink sm:px-10">
      <p className="type-eyebrow text-accent-text">Lookbook · remix fidelity</p>
      <h1 className="type-serif mt-2 text-title">Remixes on the studio garments</h1>
      {built.map(({ row, project, error }) =>
        project ? (
          <RemixRow
            key={row.key}
            number={row.number}
            title={row.title}
            garmentLabel={getGarment(row.garmentId)?.name ?? row.garmentId}
            photo={row.photo}
            project={project}
          />
        ) : (
          <p key={row.key} role="alert" className="border-t border-line py-6 text-body text-danger">
            {row.number} · {row.title}: {error}
          </p>
        ),
      )}
    </main>
  );
}
