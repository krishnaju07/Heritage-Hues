import { useMemo, useState } from 'react';
import { ARTBOARD } from '@/constants';
import { GARMENTS, PREVIEW_TONES, buildGarmentPreviewSvg, getGarment } from '@/assets/garments';

const BAND_TONES = ['#6b1e2e', '#a8823f', '#2f6b4f', '#3c4f7a', '#8a3b12', '#5b2a6e'];
const INK = '#2a221f';

function readParams() {
  const params = new URLSearchParams(window.location.search);
  const garment = getGarment(params.get('garment')) ?? GARMENTS[0];
  const view = params.get('side') === 'back' ? 'back' : 'front';
  return { garment, view, mode: params.get('mode') === 'preview' ? 'preview' : 'structure' };
}

function Arrows({ path, color }) {
  return (
    <path
      d={path}
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeDasharray="2 10"
      markerMid="url(#inspect-arrow)"
      markerEnd="url(#inspect-arrow)"
      vectorEffect="non-scaling-stroke"
    />
  );
}

/** Lab: one garment view, large, with region ids on hover, border centre-lines with direction, folds. */
export default function GarmentsInspectView() {
  const initial = useMemo(readParams, []);
  const [garment, setGarment] = useState(initial.garment);
  const [viewId, setViewId] = useState(initial.view);
  const [hover, setHover] = useState(null);
  const [mode, setMode] = useState(initial.mode);
  const preview = useMemo(
    () =>
      mode === 'preview'
        ? buildGarmentPreviewSvg(garment, viewId, { folds: true, background: '#f4efe6' })
        : '',
    [garment, viewId, mode],
  );
  const view = garment.views[viewId];
  const tone = (id) =>
    PREVIEW_TONES[garment.regions.findIndex((r) => r.id === id) % PREVIEW_TONES.length];
  const bandTone = (id) =>
    BAND_TONES[garment.borders.findIndex((b) => b.id === id) % BAND_TONES.length];

  return (
    <main className="grid min-h-dvh grid-cols-[minmax(0,1fr)_22rem] bg-workspace text-ink">
      <section className="flex items-center justify-center p-6">
        {mode === 'preview' ? (
          <div
            className="h-[calc(100dvh-3rem)] overflow-hidden rounded-md shadow-panel [&>svg]:h-full [&>svg]:w-auto"
            dangerouslySetInnerHTML={{ __html: preview }}
          />
        ) : (
          <svg
            viewBox={`0 0 ${ARTBOARD.width} ${ARTBOARD.height}`}
            className="h-auto max-h-[calc(100dvh-3rem)] w-full max-w-full rounded-md bg-surface shadow-panel"
            role="img"
            aria-label={`${garment.name} ${viewId} view, inspection`}
          >
            <defs>
              <marker
                id="inspect-arrow"
                viewBox="0 0 10 10"
                refX="5"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#c8102e" />
              </marker>
            </defs>
            <rect
              x="80"
              y="80"
              width={ARTBOARD.width - 160}
              height={ARTBOARD.height - 160}
              fill="none"
              stroke="#d6cbbb"
              strokeDasharray="6 6"
            />
            <line
              x1={ARTBOARD.width / 2}
              y1="0"
              x2={ARTBOARD.width / 2}
              y2={ARTBOARD.height}
              stroke="#d6cbbb"
              strokeDasharray="2 8"
            />
            {view.regions.map((r) => (
              <path
                key={r.id}
                d={r.path}
                fill={tone(r.id)}
                fillOpacity={hover && hover !== r.id ? 0.45 : 1}
                stroke={INK}
                strokeOpacity={0.4}
                strokeWidth={0.8}
                vectorEffect="non-scaling-stroke"
                onPointerEnter={() => setHover(r.id)}
                onPointerLeave={() => setHover(null)}
              />
            ))}
            {view.borders.map((b, i) => (
              <path
                key={`${b.id}-${i}`}
                d={b.path}
                fill="none"
                stroke={bandTone(b.id)}
                strokeOpacity={0.55}
                strokeWidth={b.side === 'center' ? 30 : 6}
                pointerEvents="none"
              />
            ))}
            {view.folds.map((f, i) => (
              <path
                key={i}
                d={f.path}
                fill="none"
                stroke={f.kind === 'valley' ? '#1d4ed8' : '#d97706'}
                strokeOpacity={0.35 + f.strength * 0.5}
                strokeWidth={f.width / 6}
                strokeLinecap="round"
                pointerEvents="none"
              />
            ))}
            {view.seams.map((d, i) => (
              <path
                key={i}
                d={d}
                fill="none"
                stroke={INK}
                strokeOpacity={0.6}
                strokeDasharray="7 5"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />
            ))}
            {view.details.map((d, i) =>
              d.kind === 'button' ? (
                <circle
                  key={i}
                  cx={d.x}
                  cy={d.y}
                  r={d.r}
                  fill="#f4efe6"
                  stroke={INK}
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                  pointerEvents="none"
                />
              ) : (
                <path
                  key={i}
                  d={d.path}
                  fill="none"
                  stroke={d.kind === 'line' ? INK : '#7c2d12'}
                  strokeWidth={d.kind === 'tie' ? 2 : 1}
                  vectorEffect="non-scaling-stroke"
                  pointerEvents="none"
                />
              ),
            )}
            {view.borders.map((b, i) => (
              <Arrows key={`a-${b.id}-${i}`} path={b.path} color="#c8102e" />
            ))}
            <path
              d={view.silhouette}
              fill="none"
              stroke={INK}
              strokeWidth={1.6}
              vectorEffect="non-scaling-stroke"
              pointerEvents="none"
            />
          </svg>
        )}
      </section>
      <aside className="flex flex-col gap-5 overflow-y-auto border-l border-line bg-surface p-5">
        <div>
          <p className="type-eyebrow text-accent-text">Inspect</p>
          <label className="mt-2 block text-label text-ink-muted" htmlFor="inspect-garment">
            Garment
          </label>
          <select
            id="inspect-garment"
            className="mt-1 w-full rounded-sm border border-line bg-sunken px-2 py-1.5 text-body"
            value={garment.id}
            onChange={(e) => setGarment(getGarment(e.target.value))}
          >
            {GARMENTS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
          <div role="group" aria-label="View" className="mt-3 flex gap-1">
            {['front', 'back'].map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={viewId === v}
                onClick={() => setViewId(v)}
                className="flex-1 rounded-sm border border-line px-2 py-1.5 text-label capitalize aria-pressed:bg-primary aria-pressed:text-primary-fg"
              >
                {v}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label="Mode" className="flex gap-1">
          {['structure', 'preview'].map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className="flex-1 rounded-sm border border-line px-2 py-1.5 text-label capitalize aria-pressed:bg-ink aria-pressed:text-ink-inverse"
            >
              {m}
            </button>
          ))}
        </div>
        <p className="min-h-6 text-body" aria-live="polite">
          {hover ? (
            <strong>{hover}</strong>
          ) : (
            <span className="text-ink-subtle">Hover a region</span>
          )}
        </p>
        <section>
          <h2 className="type-eyebrow text-ink-subtle">Regions (draw order)</h2>
          <ol className="mt-2 grid gap-1 text-label">
            {view.regions.map((r) => (
              <li key={r.id} className="flex items-center gap-2">
                <span
                  className="size-3 rounded-xs border border-line"
                  style={{ background: tone(r.id) }}
                />
                <span className={hover === r.id ? 'font-semibold' : ''}>{r.id}</span>
                <span className="ml-auto text-ink-subtle tabular-nums">
                  g {r.grain} · s {r.shade} · {r.warp.type}
                </span>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="type-eyebrow text-ink-subtle">Border slots</h2>
          <ul className="mt-2 grid gap-1 text-label">
            {view.borders.map((b, i) => (
              <li key={`${b.id}-${i}`} className="flex items-center gap-2">
                <span className="h-1 w-4 rounded-xs" style={{ background: bandTone(b.id) }} />
                {b.id}{' '}
                <span className="ml-auto text-ink-subtle">
                  {b.side} · {b.clip.join(', ')}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <p className="text-label text-ink-subtle">
          {view.folds.length} folds (blue valley, amber ridge) · {view.seams.length} seams ·{' '}
          {view.details.length} details
        </p>
      </aside>
    </main>
  );
}
