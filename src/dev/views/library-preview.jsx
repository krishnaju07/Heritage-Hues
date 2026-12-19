import { useState } from 'react';
import { COLOR_SLOTS, STAGE_BACKGROUNDS } from '@/constants';
import { MOTIFS, getMotif } from '@/assets/motifs';

/*
 * Library lab primitives: a lightweight SVG renderer for MotifDef shape data (the real engine
 * rasterises the same data), plus a default view that inspects one motif at 600 units wide.
 *   /lab.html?view=library-preview&motif=<id>
 */

export const IVORY = STAGE_BACKGROUNDS.find((b) => b.id === 'ivory').color;

/** Resolve the four slots: overrides win, missing slots fall back to the motif's defaults. */
export function resolveColors(motif, colors) {
  const out = {};
  for (const slot of COLOR_SLOTS) out[slot] = colors?.[slot] ?? motif.defaultColors[slot];
  return out;
}

/** The motif's shapes as SVG elements in viewBox units. */
export function MotifShapes({ motif, colors }) {
  const c = resolveColors(motif, colors);
  return motif.shapes.map((s, i) => (
    <path
      key={i}
      d={s.d}
      fill={s.fill === 'none' ? 'none' : c[s.fill]}
      stroke={s.stroke && s.stroke !== 'none' ? c[s.stroke] : undefined}
      strokeWidth={s.stroke ? s.strokeWidth : undefined}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={s.opacity}
      fillRule={s.fillRule}
    />
  ));
}

/** Standalone motif SVG scaled to fit width × height. */
export function MotifSvg({ motif, colors, width, height, className, label }) {
  const [w, h] = motif.size;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={width}
      height={height}
      className={className}
      role="img"
      aria-label={label ?? motif.name}
      preserveAspectRatio="xMidYMid meet"
    >
      <MotifShapes motif={motif} colors={colors} />
    </svg>
  );
}

/** Default view: one motif at 600 units with a 50-unit grid, to check detail and balance. */
export default function LibraryPreviewView() {
  const params = new URLSearchParams(window.location.search);
  const [id, setId] = useState(params.get('motif') ?? MOTIFS[0]?.id);
  const motif = getMotif(id) ?? MOTIFS[0];
  if (!motif) return <p className="p-10">No motifs.</p>;
  const [w, h] = motif.size;
  const scale = 600 / Math.max(w, h);
  return (
    <main className="min-h-dvh bg-app p-8 text-ink">
      <label className="type-eyebrow text-ink-subtle" htmlFor="motif-pick">
        Motif
      </label>
      <select
        id="motif-pick"
        className="ml-3 rounded-sm border border-line bg-sunken px-2 py-1 text-body"
        value={motif.id}
        onChange={(e) => setId(e.target.value)}
      >
        {MOTIFS.map((m) => (
          <option key={m.id} value={m.id}>
            {m.id}
          </option>
        ))}
      </select>
      <h1 className="type-serif mt-4 text-title">{motif.name}</h1>
      <p className="mt-1 max-w-[70ch] text-body text-ink-muted">{motif.origin}</p>
      <div className="mt-6 flex flex-wrap items-start gap-8">
        <div className="relative shadow-hairline" style={{ width: w * scale, height: h * scale, background: IVORY }}>
          <svg viewBox={`0 0 ${w} ${h}`} width={w * scale} height={h * scale} className="absolute inset-0" aria-hidden="true">
            {Array.from({ length: Math.ceil(w / (50 / scale)) }, (_, i) => (
              <line key={`x${i}`} x1={(i * 50) / scale} x2={(i * 50) / scale} y1={0} y2={h} stroke="currentColor" strokeOpacity={0.06} strokeWidth={0.4} />
            ))}
            {Array.from({ length: Math.ceil(h / (50 / scale)) }, (_, i) => (
              <line key={`y${i}`} y1={(i * 50) / scale} y2={(i * 50) / scale} x1={0} x2={w} stroke="currentColor" strokeOpacity={0.06} strokeWidth={0.4} />
            ))}
          </svg>
          <MotifSvg motif={motif} width={w * scale} height={h * scale} className="relative" />
        </div>
        <div className="grid gap-4">
          <MotifSvg motif={motif} width={96} height={96} />
          <MotifSvg motif={motif} width={48} height={48} />
          <p className="tabular text-label text-ink-subtle">
            {motif.shapes.length} shapes · {Math.round(motif.shapes.reduce((n, s) => n + s.d.length, 0) / 1024)} KB path data
          </p>
        </div>
      </div>
    </main>
  );
}
