import { useEffect, useMemo, useRef, useState } from 'react';
import { GARMENTS } from '@/assets/garments';
import { TEXTURES } from '@/assets/textures';
import { STAGE_BACKGROUNDS } from '@/constants';
import { LAYER_KEYS } from '@/engine/garment';
import { labParams, labProject, renderLab } from './engine-render-kit.js';

/*
 * Lab: every garment, front and back, from its defaults through renderGarment.
 * Query: &garment=<id> (one garment, large) &views=front|back|both &scale= &folds= &shadows= &sheen=
 *        &texture= &intensity= &stage= &off=<layer,layer> &tile=<css px>
 */
const params = labParams();
const SCALE_CHOICES = [0.4, 0.8333, 1.25, 2, 4];

function GarmentPlate({ garment, viewId, settings, onTiming }) {
  const ref = useRef(null);
  const [state, setState] = useState({ status: 'rendering' });
  useEffect(() => {
    let alive = true;
    const base = labProject(garment, params);
    const project = {
      ...base,
      realism: settings.realism,
      fabric: { textureId: settings.texture || base.fabric.textureId, intensity: settings.intensity },
      stage: { background: settings.stage, color: null, shadow: true },
    };
    renderLab(ref.current, { project, garment, viewId, scale: settings.scale, layers: settings.layers })
      .then((timing) => {
        if (!alive) return;
        setState({ status: 'ready', timing });
        onTiming(`${garment.id}:${viewId}`, timing);
      })
      .catch((error) => alive && setState({ status: 'error', message: String(error?.message ?? error) }));
    return () => {
      alive = false;
    };
  }, [garment, viewId, settings, onTiming]);
  return (
    <figure className="m-0" data-garment={garment.id} data-view={viewId} data-status={state.status}>
      <canvas ref={ref} className="block w-full h-auto rounded-sm bg-checker" />
      <figcaption className="mt-2 flex items-baseline justify-between text-label text-ink-muted">
        <span>
          {garment.name} · {viewId}
        </span>
        {state.status === 'ready' && (
          <span className="tabular" data-first={state.timing.first.toFixed(1)} data-warm={state.timing.warm.toFixed(1)} data-rebuild={state.timing.rebuild.toFixed(1)} data-edit={state.timing.edit.toFixed(1)}>
            {state.timing.first.toFixed(0)} / {state.timing.rebuild.toFixed(0)} / {state.timing.edit.toFixed(0)} / {state.timing.warm.toFixed(0)} ms
            {state.timing.failures ? ` · ${state.timing.failures} missing` : ''}
          </span>
        )}
        {state.status === 'error' && <span className="text-danger">{state.message}</span>}
      </figcaption>
    </figure>
  );
}

function Range({ label, value, onChange }) {
  return (
    <label className="flex items-center gap-2 text-label text-ink-muted">
      <span className="w-14">{label}</span>
      <input type="range" min="0" max="1" step="0.05" value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-28 accent-primary" />
      <span className="tabular w-8 text-ink">{value.toFixed(2)}</span>
    </label>
  );
}

export default function EngineRenderGarments() {
  const only = params.get('garment');
  const garments = useMemo(() => GARMENTS.filter((g) => !only || g.id === only), [only]);
  const viewsParam = params.get('views') ?? 'both';
  const views = viewsParam === 'both' ? ['front', 'back'] : [viewsParam];
  const off = new Set((params.get('off') ?? '').split(',').filter(Boolean));
  const [layers, setLayers] = useState(() => Object.fromEntries(LAYER_KEYS.map((k) => [k, !off.has(k)])));
  const [realism, setRealism] = useState({
    folds: Number(params.get('folds') ?? 0.7),
    shadows: Number(params.get('shadows') ?? 0.65),
    sheen: Number(params.get('sheen') ?? 0.35),
  });
  const [texture, setTexture] = useState(params.get('texture') ?? '');
  const [intensity, setIntensity] = useState(Number(params.get('intensity') ?? 0.5));
  const [stage, setStage] = useState(params.get('stage') ?? 'ivory');
  const [scale, setScale] = useState(Number(params.get('scale') ?? 0.4));
  const [timings, setTimings] = useState({});
  const onTiming = useMemo(() => (key, timing) => setTimings((t) => ({ ...t, [key]: timing })), []);
  const settings = useMemo(() => ({ layers, realism, texture, intensity, stage, scale }), [layers, realism, texture, intensity, stage, scale]);
  const values = Object.values(timings);
  const worstWarm = values.length ? Math.max(...values.map((t) => t.warm)) : 0;
  const worstFirst = values.length ? Math.max(...values.map((t) => t.first)) : 0;
  const worstRebuild = values.length ? Math.max(...values.map((t) => t.rebuild)) : 0;
  const tile = params.get('tile');

  return (
    <main className="min-h-dvh bg-app p-6 text-ink">
      <header className="sticky top-0 z-10 -mx-6 mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line bg-surface/95 px-6 py-3">
        <h1 className="type-serif text-heading">Garment renders</h1>
        <div className="flex flex-wrap gap-3">
          {LAYER_KEYS.map((key) => (
            <label key={key} className="flex items-center gap-1 text-label text-ink-muted">
              <input type="checkbox" checked={layers[key]} onChange={(e) => setLayers((l) => ({ ...l, [key]: e.target.checked }))} />
              {key}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-4">
          {['folds', 'shadows', 'sheen'].map((key) => (
            <Range key={key} label={key} value={realism[key]} onChange={(v) => setRealism((r) => ({ ...r, [key]: v }))} />
          ))}
          <Range label="texture" value={intensity} onChange={setIntensity} />
        </div>
        <select className="rounded-sm border border-line bg-sunken px-2 py-1 text-label" value={texture} onChange={(e) => setTexture(e.target.value)} aria-label="Fabric texture">
          <option value="">Garment default</option>
          {TEXTURES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select className="rounded-sm border border-line bg-sunken px-2 py-1 text-label" value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Stage">
          {STAGE_BACKGROUNDS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <select className="rounded-sm border border-line bg-sunken px-2 py-1 text-label" value={scale} onChange={(e) => setScale(Number(e.target.value))} aria-label="Render scale">
          {SCALE_CHOICES.map((s) => (
            <option key={s} value={s}>
              {Math.round(1200 * s)} × {Math.round(1500 * s)}
            </option>
          ))}
        </select>
        <p
          id="timing"
          className="tabular text-label text-ink-muted"
          data-worst-first={worstFirst.toFixed(1)}
          data-worst-rebuild={worstRebuild.toFixed(1)}
          data-worst-warm={worstWarm.toFixed(1)}
          data-count={values.length}
        >
          worst cold {worstFirst.toFixed(0)} · overlay rebuild {worstRebuild.toFixed(0)} · warm {worstWarm.toFixed(0)} ms ({values.length} renders)
        </p>
      </header>
      <section className="grid gap-6" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${tile ?? (only ? 640 : 260)}px, 1fr))` }}>
        {garments.flatMap((garment) =>
          views.map((viewId) => <GarmentPlate key={`${garment.id}-${viewId}`} garment={garment} viewId={viewId} settings={settings} onTiming={onTiming} />),
        )}
      </section>
    </main>
  );
}
