/*
 * Lab: every repeat type filling a mihrab-arch plate with a real library motif,
 * seamless-tile proof (3 × 3 mosaics of renderTile with boundaries toggled) and
 * paintPrintLayer timings on a 1000 × 1250 px region.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { REPEAT_TYPES } from '@/constants';
import { createCanvas } from '@/engine/canvas';
import { getPath2D, getPathBounds } from '@/engine/geometry';
import { peekSourceImage } from '@/engine/motif';
import { computeTile, paintPrintLayer, renderTile } from '@/engine/pattern';
import {
  COLOURWAYS,
  LabCanvas,
  LabShell,
  measureMedian,
  RangeControl,
  Section,
  SelectControl,
  queryValue,
  TimingTable,
  ToggleControl,
  useLibrary,
  useSourceImages,
} from './engine-print-kit.jsx';

const PLATE = { width: 600, height: 800 };
const ARCH = 'M24 752 Q24 776 48 776 L552 776 Q576 776 576 752 L576 300 C576 150 440 64 300 24 C160 64 24 150 24 300 Z';
const PANEL_SCALE = 0.4;
const PREFERRED = 'ajrakh-eight-point-star';
const TILING = REPEAT_TYPES.filter((r) => r.tiling);

function layerFor(repeat, settings, colors) {
  return {
    visible: true,
    source: { kind: 'motif', motifId: settings.motifId },
    colors,
    repeat,
    size: repeat === 'single' ? Math.min(600, settings.size * 3.5) : settings.size,
    spacingX: settings.spacingX,
    spacingY: settings.spacingY,
    rotation: settings.rotation,
    angle: settings.angle,
    offsetX: 0,
    offsetY: 0,
    opacity: 1,
    blend: 'source-over',
    scatter: { seed: 11, density: 0.42, jitter: 0.7, randomRotation: true },
    radial: { count: 12, rings: 3, cx: 0.5, cy: 0.56 },
    single: { x: 0.5, y: 0.56 },
  };
}

function Plate({ repeat, label, settings, colourway, version }) {
  const draw = useCallback(
    (ctx, { dpr }) => {
      const scale = PANEL_SCALE * dpr;
      const layer = layerFor(repeat, settings, colourway.colors);
      const image = peekSourceImage(layer.source, layer.colors, layer.size * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const path = getPath2D(ARCH);
      ctx.save();
      ctx.clip(path);
      ctx.fillStyle = colourway.ground;
      ctx.fillRect(0, 0, PLATE.width, PLATE.height);
      paintPrintLayer(ctx, { layer, bounds: getPathBounds(ARCH), grain: 0, scale, image });
      ctx.restore();
      ctx.lineWidth = 1.5 / PANEL_SCALE;
      ctx.strokeStyle = 'rgba(33, 28, 26, 0.18)';
      ctx.stroke(path);
    },
    // version: redraw when images finish loading.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [repeat, settings, colourway, version],
  );
  return (
    <figure className="grid gap-2">
      <LabCanvas width={PLATE.width * PANEL_SCALE} height={PLATE.height * PANEL_SCALE} draw={draw} label={`${label} repeat`} />
      <figcaption className="type-eyebrow text-ink-muted">{label}</figcaption>
    </figure>
  );
}

const MOSAIC_BOX = 190;

function Mosaic({ repeat, label, settings, colourway, boundaries, version, aspect }) {
  // The canvas is exactly 3 × 3 tiles, fitted into the box.
  const unit = computeTile(layerFor(repeat, settings, colourway.colors), { aspect });
  const fit = MOSAIC_BOX / (3 * Math.max(unit.width, unit.height));
  const cssWidth = Math.round(3 * unit.width * fit);
  const cssHeight = Math.round(3 * unit.height * fit);
  const draw = useCallback(
    (ctx, { dpr }) => {
      const layer = layerFor(repeat, settings, colourway.colors);
      const ps = fit * dpr;
      const image = peekSourceImage(layer.source, layer.colors, layer.size * ps);
      if (!image) return;
      const tile = renderTile(layer, image, ps);
      ctx.fillStyle = colourway.ground;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      // Integer pixel offsets: any seam in the tile itself would show here.
      for (let j = 0; j < 3; j += 1) for (let i = 0; i < 3; i += 1) ctx.drawImage(tile, i * tile.width, j * tile.height);
      if (!boundaries) return;
      ctx.strokeStyle = 'rgba(201, 161, 90, 0.95)';
      ctx.lineWidth = dpr;
      ctx.setLineDash([4 * dpr, 3 * dpr]);
      for (let k = 1; k < 3; k += 1) {
        ctx.beginPath();
        ctx.moveTo(k * tile.width + 0.5, 0);
        ctx.lineTo(k * tile.width + 0.5, 3 * tile.height);
        ctx.moveTo(0, k * tile.height + 0.5);
        ctx.lineTo(3 * tile.width, k * tile.height + 0.5);
        ctx.stroke();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [repeat, settings, colourway, boundaries, version, fit],
  );
  return (
    <figure className="grid content-start gap-2">
      <LabCanvas width={cssWidth} height={cssHeight} draw={draw} label={`${label} tile mosaic`} />
      <figcaption className="type-eyebrow text-ink-muted">{label} · 3 × 3</figcaption>
    </figure>
  );
}

function useTimings(settings, colourway, version) {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    const id = setTimeout(() => {
      const canvas = createCanvas(1000, 1250);
      const ctx = canvas.getContext('2d');
      const bounds = { x: 0, y: 0, width: 1000, height: 1250 };
      const next = [];
      for (const { id: repeat, label } of REPEAT_TYPES) {
        const layer = layerFor(repeat, settings, colourway.colors);
        const image = peekSourceImage(layer.source, layer.colors, layer.size);
        if (!image) return;
        next.push({ label, ms: measureMedian(() => paintPrintLayer(ctx, { layer, bounds, scale: 1, image }), ctx) });
      }
      setRows(next);
    }, 300);
    return () => clearTimeout(id);
  }, [settings, colourway, version]);
  return rows;
}

export default function EnginePrintRepeatsView() {
  const library = useLibrary();
  const [settings, setSettings] = useState(() => ({
    motifId: queryValue('motif', ''),
    size: queryValue('size', 84),
    spacingX: queryValue('gx', 18),
    spacingY: queryValue('gy', 18),
    rotation: queryValue('rotation', 0),
    angle: queryValue('angle', 0),
  }));
  const [colourId, setColourId] = useState(() => queryValue('colour', 'madder'));
  const [boundaries, setBoundaries] = useState(() => queryValue('boundaries', true));
  const motifId = library.motifs.some((m) => m.id === settings.motifId)
    ? settings.motifId
    : (library.motifs.find((m) => m.id === PREFERRED) ?? library.motifs[0]).id;
  const current = useMemo(() => ({ ...settings, motifId }), [settings, motifId]);
  const colourway = COLOURWAYS.find((c) => c.id === colourId) ?? COLOURWAYS[0];
  const motif = library.getMotif(motifId);
  const aspect = motif ? motif.size[0] / motif.size[1] : 1;
  const set = (key) => (value) => setSettings((s) => ({ ...s, [key]: value }));

  const requests = useMemo(() => {
    const source = { kind: 'motif', motifId };
    const sizes = [64, current.size, current.size * PANEL_SCALE, current.size * 3.5 * PANEL_SCALE, current.size * 3.5, 48, 96, 128];
    return sizes.map((pixelSize) => ({ source, colors: colourway.colors, pixelSize }));
  }, [motifId, current.size, colourway]);
  const version = useSourceImages(requests, library.getMotif);
  const timings = useTimings(current, colourway, version);

  const controls = (
    <>
      <SelectControl
        label="Motif"
        value={motifId}
        options={library.motifs.map((m) => ({ value: m.id, label: m.name }))}
        onChange={set('motifId')}
      />
      <SelectControl label="Colourway" value={colourId} options={COLOURWAYS.map((c) => ({ value: c.id, label: c.name }))} onChange={setColourId} />
      <RangeControl label="Size" value={settings.size} min={12} max={240} unit=" u" onChange={set('size')} />
      <RangeControl label="Spacing X" value={settings.spacingX} min={0} max={160} unit=" u" onChange={set('spacingX')} />
      <RangeControl label="Spacing Y" value={settings.spacingY} min={0} max={160} unit=" u" onChange={set('spacingY')} />
      <RangeControl label="Motif rotation" value={settings.rotation} min={-180} max={180} unit="°" onChange={set('rotation')} />
      <RangeControl label="Pattern angle" value={settings.angle} min={-90} max={90} unit="°" onChange={set('angle')} />
      <ToggleControl label="Tile boundaries" checked={boundaries} onChange={setBoundaries} />
      <p className="text-micro text-ink-subtle">
        {library.status === 'fixture' ? 'Motif library not found: fixture star in use.' : `${library.motifs.length} library motifs.`}
      </p>
    </>
  );

  return (
    <LabShell
      eyebrow="Engine · print"
      title="Repeats"
      lede="Eight repeat types on one plate, tiles proven seamless, and paint timings at studio resolution."
      controls={controls}
    >
      <Section eyebrow="Region fill" title="All repeat types">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {REPEAT_TYPES.map((r) => (
            <Plate key={r.id} repeat={r.id} label={r.label} settings={current} colourway={colourway} version={version} />
          ))}
        </div>
      </Section>
      <Section eyebrow="Seamless proof" title="Tile mosaics">
        <div className="grid grid-cols-2 items-start gap-6 md:grid-cols-5">
          {TILING.map((r) => (
            <Mosaic
              key={r.id}
              repeat={r.id}
              label={r.label}
              settings={current}
              colourway={colourway}
              boundaries={boundaries}
              version={version}
              aspect={aspect}
            />
          ))}
        </div>
      </Section>
      <Section eyebrow="Performance" title="paintPrintLayer · 1000 × 1250 px, images cached">
        <div className="max-w-md">
          <TimingTable rows={timings} target={25} />
        </div>
      </Section>
    </LabShell>
  );
}
