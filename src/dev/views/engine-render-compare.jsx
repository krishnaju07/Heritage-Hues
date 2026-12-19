import { useEffect, useState } from 'react';
import { GARMENTS } from '@/assets/garments';
import { compareEditorStack, labParams, labProject, withSampleMotifs } from './engine-render-kit.js';

/*
 * Lab: renderGarment versus the live editor stack (base → motifs → shade/light/texture overlays → details),
 * with an amplified difference image (×32). Query: &garments=a,b &side=front|back &scale=
 * The QA script reads #compare-summary[data-results] (JSON).
 */
const params = labParams();
const viewId = params.get('side') === 'back' ? 'back' : 'front';
const scale = Number(params.get('scale') ?? 0.5);

function Row({ garment }) {
  const [state, setState] = useState({ status: 'rendering' });
  useEffect(() => {
    let alive = true;
    const project = withSampleMotifs(labProject(garment, params), garment, viewId);
    compareEditorStack({ project, garment, viewId, scale })
      .then((result) => alive && setState({ status: 'ready', ...result }))
      .catch((error) => alive && setState({ status: 'error', message: String(error?.message ?? error) }));
    return () => {
      alive = false;
    };
  }, [garment]);
  const mount = (canvas) => (node) => {
    if (node && canvas && !node.contains(canvas)) {
      canvas.className = 'block w-full h-auto rounded-sm';
      node.replaceChildren(canvas);
    }
  };
  return (
    <article
      className="grid grid-cols-3 gap-4 border-b border-line pb-6"
      data-compare={garment.id}
      data-status={state.status}
      data-max-diff={state.status === 'ready' ? state.max : ''}
      data-changed={state.status === 'ready' ? state.changed : ''}
    >
      <h2 className="col-span-3 flex items-baseline justify-between">
        <span className="type-serif text-heading">{garment.name}</span>
        {state.status === 'ready' && (
          <span className="tabular text-label text-ink-muted">
            max channel difference {state.max} · {state.changed.toLocaleString('en')} of {state.total.toLocaleString('en')} px differ
          </span>
        )}
        {state.status === 'error' && <span className="text-label text-danger">{state.message}</span>}
      </h2>
      {['renderGarment', 'editor stack', 'difference ×32'].map((label, index) => (
        <figure key={label} className="m-0">
          <div ref={state.status === 'ready' ? mount([state.a, state.b, state.diff][index]) : undefined} className="bg-checker min-h-40 rounded-sm" />
          <figcaption className="mt-2 type-eyebrow text-ink-subtle">{label}</figcaption>
        </figure>
      ))}
    </article>
  );
}

export default function EngineRenderCompare() {
  const ids = (params.get('garments') ?? '').split(',').filter(Boolean);
  const garments = GARMENTS.filter((g) => ids.length === 0 || ids.includes(g.id));
  const [results, setResults] = useState([]);
  useEffect(() => {
    const timer = setInterval(() => {
      const rows = [...document.querySelectorAll('[data-compare]')].map((node) => ({
        id: node.dataset.compare,
        status: node.dataset.status,
        maxDiff: node.dataset.maxDiff === '' ? null : Number(node.dataset.maxDiff),
        changed: node.dataset.changed === '' ? null : Number(node.dataset.changed),
      }));
      setResults(rows);
    }, 300);
    return () => clearInterval(timer);
  }, []);
  const done = results.length > 0 && results.every((r) => r.status !== 'rendering');
  return (
    <main className="min-h-dvh bg-app p-6 text-ink">
      <header className="mb-6">
        <p className="type-eyebrow text-accent-text">Engine render · parity</p>
        <h1 className="type-serif text-title">renderGarment vs editor stack</h1>
        <p id="compare-summary" className="mt-2 text-body text-ink-muted" data-done={done} data-results={JSON.stringify(results)}>
          {done ? `Worst difference: ${Math.max(...results.map((r) => r.maxDiff ?? 0))}` : 'Rendering…'} · {viewId} view at scale {scale}
        </p>
      </header>
      <div className="grid gap-6">
        {garments.map((garment) => (
          <Row key={garment.id} garment={garment} />
        ))}
      </div>
    </main>
  );
}
