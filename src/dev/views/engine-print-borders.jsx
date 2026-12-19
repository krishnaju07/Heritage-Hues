/*
 * Lab: border bands along an S-curve hem, a round neckline and a straight edge,
 * at three widths, with inner and outer lines; presets from '@/assets/borders'
 * when present, otherwise fixture styles built from library motifs.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createCanvas } from '@/engine/canvas';
import { paintBorder, renderBorderStrip, buildBorderGeometry } from '@/engine/border';
import { peekSourceImage } from '@/engine/motif';
import {
  LabCanvas,
  LabShell,
  measureMedian,
  queryValue,
  RangeControl,
  Section,
  SelectControl,
  TimingTable,
  ToggleControl,
  useLibrary,
  useSourceImages,
} from './engine-print-kit.jsx';
import { FIXTURE_BORDERS } from './engine-print-border-fixtures.js';

const WIDTHS = [28, 56, 96];
const HEM = 'M40 250 C260 90 470 400 720 230 S1060 110 1160 210';
const NECK = (cx, cy, r) => `M${cx - r} ${cy} A${r} ${r} 0 1 1 ${cx + r} ${cy} A${r} ${r} 0 1 1 ${cx - r} ${cy} Z`;
const GROUND = '#efe3cc';
const BODY = '#f6efe3';
const PRELOAD = [32, 48, 64, 96, 128, 192, 256, 384];

const getImage = (layer, px) => peekSourceImage(layer.source, layer.colors, px);

function withOverrides(style, overrides) {
  return {
    ...style,
    layers: style.layers.map((layer, i) =>
      i === 0 ? { ...layer, spacing: overrides.spacing, rotation: overrides.rotation, offset: overrides.offset } : layer,
    ),
  };
}

function drawGeometry(ctx, viewBorder, width) {
  const g = buildBorderGeometry(viewBorder, width);
  ctx.save();
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 4]);
  for (const [points, colour] of [
    [g.centerline, '#1f6b8a'],
    [g.outerEdge, '#a12a2a'],
    [g.innerEdge, '#2f6b4f'],
  ]) {
    ctx.strokeStyle = colour;
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.stroke();
  }
  ctx.restore();
}

function HemScene({ style, debug, version }) {
  const unitsW = 1200;
  const unitsH = 860;
  const css = 1040;
  const draw = useCallback(
    (ctx, { dpr }) => {
      const scale = (css / unitsW) * dpr;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      WIDTHS.forEach((width, row) => {
        ctx.save();
        ctx.translate(0, row * 280);
        const viewBorder = { id: 'hem', path: HEM, side: 'left', clip: [] };
        // Garment body above the hem, so the band reads as a finished edge.
        ctx.fillStyle = BODY;
        ctx.fill(new Path2D(`${HEM} L1160 0 L40 0 Z`));
        paintBorder(ctx, { viewBorder, style: { ...style, width }, scale, getImage });
        if (debug) drawGeometry(ctx, viewBorder, width);
        ctx.restore();
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [style, debug, version],
  );
  return <LabCanvas width={css} height={(css * unitsH) / unitsW} draw={draw} label="Border along an S-curve hem at three widths" />;
}

function NeckScene({ style, debug, version }) {
  const css = 1040;
  const draw = useCallback(
    (ctx, { dpr }) => {
      const scale = (css / 1200) * dpr;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      WIDTHS.forEach((width, i) => {
        const cx = 200 + i * 400;
        const viewBorder = { id: 'neck', path: NECK(cx, 200, 84), side: 'left', clip: [] };
        ctx.fillStyle = BODY;
        ctx.fillRect(cx - 190, 10, 380, 380);
        ctx.fillStyle = GROUND;
        ctx.fill(new Path2D(NECK(cx, 200, 84)));
        paintBorder(ctx, { viewBorder, style: { ...style, width }, scale, getImage });
        if (debug) drawGeometry(ctx, viewBorder, width);
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [style, debug, version],
  );
  return <LabCanvas width={css} height={(css * 400) / 1200} draw={draw} label="Border around a round neckline at three widths" />;
}

function StraightScene({ style, version }) {
  const css = 1040;
  const draw = useCallback(
    (ctx, { dpr }) => {
      const scale = (css / 1200) * dpr;
      let y = 0;
      for (const width of WIDTHS) {
        const strip = renderBorderStrip({ ...style, width }, { length: 1200, scale, getImage });
        ctx.drawImage(strip, 0, Math.round(y));
        y += strip.height + 24 * dpr;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [style, version],
  );
  const height = WIDTHS.reduce((sum, w) => sum + (w * css) / 1200 + 24, 0);
  return <LabCanvas width={css} height={height} draw={draw} label="Straight border strips at three widths" />;
}

function useBorderTimings(styles, version) {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    const id = setTimeout(() => {
      const canvas = createCanvas(1240, 420);
      const ctx = canvas.getContext('2d');
      const viewBorder = { id: 'hem', path: 'M20 300 C320 120 620 420 920 240 S1180 200 1220 260', side: 'left' };
      const next = styles.map((style) => ({
        label: style.name,
        ms: measureMedian(() => paintBorder(ctx, { viewBorder, style: style.style, scale: 1, getImage }), ctx),
      }));
      setRows(next);
    }, 400);
    return () => clearTimeout(id);
  }, [styles, version]);
  return rows;
}

export default function EnginePrintBordersView() {
  const library = useLibrary();
  const presets = useMemo(
    () => (library.borders.length ? library.borders.map((p) => ({ id: p.id, name: p.name, style: { visible: true, ...p.style } })) : FIXTURE_BORDERS(library)),
    [library],
  );
  const [presetId, setPresetId] = useState(() => queryValue('preset', ''));
  const preset = presets.find((p) => p.id === presetId) ?? presets[0];
  const first = preset?.style.layers[0] ?? {};
  const [overrides, setOverrides] = useState(null);
  const current = useMemo(
    () => overrides ?? { spacing: first.spacing ?? 14, rotation: first.rotation ?? 0, offset: first.offset ?? 0 },
    [overrides, first.spacing, first.rotation, first.offset],
  );
  const [debug, setDebug] = useState(() => queryValue('debug', false));
  const style = useMemo(() => (preset ? withOverrides(preset.style, current) : null), [preset, current]);
  const set = (key) => (value) => setOverrides({ ...current, [key]: value });

  // The image cache holds 240 entries: the selected preset at every size, the rest at two sizes
  // (enough for the timing table; peekSourceImage falls back to the nearest decoded size).
  const requests = useMemo(() => {
    const entries = (p, sizes) =>
      p.style.layers.flatMap((layer) => sizes.map((pixelSize) => ({ source: layer.source, colors: layer.colors ?? {}, pixelSize })));
    const others = presets.filter((p) => p !== preset).flatMap((p) => entries(p, [64, 128]));
    return [...(preset ? entries(preset, PRELOAD) : []), ...others];
  }, [presets, preset]);
  const version = useSourceImages(requests, library.getMotif);
  const timings = useBorderTimings(presets, version);

  const controls = (
    <>
      <SelectControl
        label={library.borders.length ? 'Border preset' : 'Border style (fixture)'}
        value={preset?.id ?? ''}
        options={presets.map((p) => ({ value: p.id, label: p.name }))}
        onChange={(id) => {
          setPresetId(id);
          setOverrides(null);
        }}
      />
      <RangeControl label="Spacing" value={current.spacing} min={0} max={120} unit=" u" onChange={set('spacing')} />
      <RangeControl label="Rotation" value={current.rotation} min={-180} max={180} unit="°" onChange={set('rotation')} />
      <RangeControl label="Offset" value={current.offset} min={-0.5} max={0.5} step={0.01} onChange={set('offset')} />
      <ToggleControl label="Show centreline and edges" checked={debug} onChange={setDebug} />
      <p className="text-micro text-ink-subtle">Widths 28, 56 and 96 units. Overrides apply to the first layer.</p>
    </>
  );

  if (!style) return null;
  return (
    <LabShell eyebrow="Engine · print" title="Borders" lede="Bands follow the cloth: curves, closed necklines and straight edges, with edge lines at their insets." controls={controls}>
      <Section eyebrow="Open curve" title="S-curve hem">
        <HemScene style={style} debug={debug} version={version} />
      </Section>
      <Section eyebrow="Closed curve" title="Round neckline">
        <NeckScene style={style} debug={debug} version={version} />
      </Section>
      <Section eyebrow="renderBorderStrip" title="Straight edge">
        <StraightScene style={style} version={version} />
      </Section>
      <Section eyebrow="Performance" title="paintBorder · 1200-unit hem, images cached">
        <div className="max-w-md">
          <TimingTable rows={timings} target={15} />
        </div>
      </Section>
    </LabShell>
  );
}
