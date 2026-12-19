/*
 * Lab: flare (skirt panels fanning from an apex) and drape (knife pleats) warps
 * at increasing strength, with paintPrintLayer timings through each warp.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createCanvas } from '@/engine/canvas';
import { getPath2D, getPathBounds } from '@/engine/geometry';
import { peekSourceImage } from '@/engine/motif';
import { paintPrintLayer } from '@/engine/pattern';
import {
  COLOURWAYS,
  LabCanvas,
  LabShell,
  measureMedian,
  queryValue,
  RangeControl,
  Section,
  SelectControl,
  TimingTable,
  useLibrary,
  useSourceImages,
} from './engine-print-kit.jsx';

const SKIRT = 'M210 40 L390 40 C440 240 530 470 580 650 Q300 712 20 650 C70 470 160 240 210 40 Z';
const PLEATS = 'M70 40 L530 40 L556 700 L44 700 Z';
const PANEL = { width: 600, height: 740 };
const SCALE = 0.36;
const SPREADS = [0, 0.35, 0.7, 1];
const DRAPES = [
  { amount: 0, angle: 0 },
  { amount: 0.4, angle: 0 },
  { amount: 0.8, angle: 0 },
  { amount: 0.6, angle: 12 },
];
const REPEATS = ['grid', 'half-drop', 'brick', 'diamond', 'mirror', 'scatter'];
const PREFERRED = 'ajrakh-star-in-square';

function layerFor(settings, colors) {
  return {
    visible: true,
    source: { kind: 'motif', motifId: settings.motifId },
    colors,
    repeat: settings.repeat,
    size: settings.size,
    spacingX: settings.spacing,
    spacingY: settings.spacing,
    rotation: 0,
    angle: 0,
    offsetX: 0,
    offsetY: 0,
    opacity: 1,
    blend: 'source-over',
    scatter: { seed: 5, density: 0.5, jitter: 0.6, randomRotation: false },
  };
}

function WarpPanel({ path, warp, caption, settings, colourway, version }) {
  const draw = useCallback(
    (ctx, { dpr }) => {
      const scale = SCALE * dpr;
      const layer = layerFor(settings, colourway.colors);
      const image = peekSourceImage(layer.source, layer.colors, layer.size * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const region = getPath2D(path);
      ctx.save();
      ctx.clip(region);
      ctx.fillStyle = colourway.ground;
      ctx.fillRect(0, 0, PANEL.width, PANEL.height);
      paintPrintLayer(ctx, { layer, bounds: getPathBounds(path), grain: 0, warp, scale, image });
      ctx.restore();
      ctx.lineWidth = 1.5 / SCALE;
      ctx.strokeStyle = 'rgba(33, 28, 26, 0.2)';
      ctx.stroke(region);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [path, warp, settings, colourway, version],
  );
  return (
    <figure className="grid gap-2">
      <LabCanvas width={PANEL.width * SCALE} height={PANEL.height * SCALE} draw={draw} label={caption} />
      <figcaption className="type-eyebrow text-ink-muted">{caption}</figcaption>
    </figure>
  );
}

function useWarpTimings(settings, colourway, version) {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    const id = setTimeout(() => {
      const canvas = createCanvas(1000, 1250);
      const ctx = canvas.getContext('2d');
      const bounds = { x: 0, y: 0, width: 1000, height: 1250 };
      const layer = layerFor(settings, colourway.colors);
      const image = peekSourceImage(layer.source, layer.colors, layer.size);
      if (!image) return;
      const flare = { type: 'flare', apex: [500, -400], spread: 0.7 };
      const drape = { type: 'drape', angle: 12, amount: 0.6 };
      let phase = 0;
      // Cold: the print changes every call (as during a slider drag), so no warp output is reused.
      const fresh = () => ({ ...layer, offsetX: (phase = (phase + 0.37) % 50) });
      const cases = [
        ['No warp', () => ({ layer: fresh(), warp: { type: 'none' } })],
        ['Flare 0.7 · new print each call', () => ({ layer: fresh(), warp: flare })],
        ['Flare 0.7 · unchanged print (cached)', () => ({ layer, warp: flare })],
        ['Drape 0.6 at 12° · new print each call', () => ({ layer: fresh(), warp: drape })],
        ['Drape 0.6 at 12° · unchanged print (cached)', () => ({ layer, warp: drape })],
      ];
      setRows(cases.map(([label, next]) => ({ label, ms: measureMedian(() => paintPrintLayer(ctx, { ...next(), bounds, scale: 1, image }), ctx) })));
    }, 400);
    return () => clearTimeout(id);
  }, [settings, colourway, version]);
  return rows;
}

export default function EnginePrintWarpView() {
  const library = useLibrary();
  const [settings, setSettings] = useState(() => ({
    motifId: queryValue('motif', ''),
    repeat: queryValue('repeat', 'grid'),
    size: queryValue('size', 64),
    spacing: queryValue('spacing', 10),
    apexY: queryValue('apex', -140),
  }));
  const [colourId, setColourId] = useState(() => queryValue('colour', 'coral'));
  const motifId = library.motifs.some((m) => m.id === settings.motifId)
    ? settings.motifId
    : (library.motifs.find((m) => m.id === PREFERRED) ?? library.motifs[0]).id;
  const current = useMemo(() => ({ ...settings, motifId }), [settings, motifId]);
  const colourway = COLOURWAYS.find((c) => c.id === colourId) ?? COLOURWAYS[0];
  const set = (key) => (value) => setSettings((s) => ({ ...s, [key]: value }));
  const requests = useMemo(
    () => [current.size, current.size * SCALE, 64, 128].map((pixelSize) => ({ source: { kind: 'motif', motifId }, colors: colourway.colors, pixelSize })),
    [motifId, current.size, colourway],
  );
  const version = useSourceImages(requests, library.getMotif);
  const timings = useWarpTimings(current, colourway, version);
  const flares = useMemo(() => SPREADS.map((spread) => ({ type: 'flare', apex: [300, current.apexY], spread })), [current.apexY]);
  const drapes = useMemo(() => DRAPES.map((d) => ({ type: 'drape', ...d })), []);

  const controls = (
    <>
      <SelectControl label="Motif" value={motifId} options={library.motifs.map((m) => ({ value: m.id, label: m.name }))} onChange={set('motifId')} />
      <SelectControl label="Repeat" value={current.repeat} options={REPEATS.map((r) => ({ value: r, label: r }))} onChange={set('repeat')} />
      <SelectControl label="Colourway" value={colourId} options={COLOURWAYS.map((c) => ({ value: c.id, label: c.name }))} onChange={setColourId} />
      <RangeControl label="Size" value={current.size} min={12} max={200} unit=" u" onChange={set('size')} />
      <RangeControl label="Spacing" value={current.spacing} min={0} max={120} unit=" u" onChange={set('spacing')} />
      <RangeControl label="Flare apex height" value={current.apexY} min={-800} max={40} unit=" u" onChange={set('apexY')} />
    </>
  );

  return (
    <LabShell eyebrow="Engine · print" title="Warps" lede="Prints that follow the cut: skirts fan from their apex, pleats fold the cloth away." controls={controls}>
      <Section eyebrow="Flare" title="Fan from the apex · spread 0 → 1">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {flares.map((warp) => (
            <WarpPanel key={warp.spread} path={SKIRT} warp={warp} caption={`Spread ${warp.spread} · apex ${warp.apex[1]} u`} settings={current} colourway={colourway} version={version} />
          ))}
        </div>
      </Section>
      <Section eyebrow="Drape" title="Knife pleats · amount and angle">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {drapes.map((warp) => (
            <WarpPanel
              key={`${warp.amount}-${warp.angle}`}
              path={PLEATS}
              warp={warp}
              caption={`Amount ${warp.amount} · ${warp.angle}°`}
              settings={current}
              colourway={colourway}
              version={version}
            />
          ))}
        </div>
      </Section>
      <Section eyebrow="Performance" title="paintPrintLayer through warps · 1000 × 1250 px">
        <div className="max-w-md">
          <TimingTable rows={timings} target={25} />
        </div>
      </Section>
    </LabShell>
  );
}
