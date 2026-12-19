import { memo, useMemo } from 'react';
import { Group, Path, Shape } from 'react-konva';
import { LIMITS } from '@/constants';
import { toRadians } from '@/utils';

/*
 * Hover and selection highlights on the interaction layer (garment units).
 * Regions get a hairline outline over a light halo so it reads on any dye;
 * border bands get a translucent wash of the band itself; motifs get their
 * rotated box. Outline widths are screen pixels (strokeScaleEnabled false).
 */

function Outline({ data, color, halo, width }) {
  return (
    <>
      <Path data={data} stroke={halo} strokeWidth={width + 2.5} opacity={0.7} strokeScaleEnabled={false} lineJoin="round" listening={false} perfectDrawEnabled={false} />
      <Path data={data} stroke={color} strokeWidth={width} strokeScaleEnabled={false} lineJoin="round" listening={false} perfectDrawEnabled={false} />
    </>
  );
}

/**
 * The band of a border slot as a translucent stroke: a centred band is a
 * stroke of its width; a band on one side is a stroke of twice its width cut
 * to the regions the band is clipped to (the same construction as the garment
 * flats), so the wash matches the band without engine geometry.
 */
function BorderWash({ garmentView, slotId, width, color, opacity }) {
  const entries = useMemo(() => garmentView?.borders?.filter((b) => b.id === slotId) ?? [], [garmentView, slotId]);
  return entries.map((entry, index) => {
    const clips = (entry.clip ?? [])
      .map((rid) => garmentView.regions.find((r) => r.id === rid)?.path)
      .filter(Boolean);
    const clipFunc = clips.length ? () => [unionPath(clips)] : undefined;
    return (
      <Group key={`${slotId}-${index}`} clipFunc={clipFunc} listening={false}>
        <Path
          data={entry.path}
          stroke={color}
          opacity={opacity}
          strokeWidth={entry.side === 'center' ? width : width * 2}
          lineCap="butt"
          lineJoin="round"
          listening={false}
          perfectDrawEnabled={false}
        />
      </Group>
    );
  });
}

const unionCache = new Map();
function unionPath(paths) {
  const key = paths.join('|');
  let path = unionCache.get(key);
  if (!path) {
    path = new Path2D();
    for (const d of paths) path.addPath(new Path2D(d));
    if (unionCache.size > 64) unionCache.delete(unionCache.keys().next().value);
    unionCache.set(key, path);
  }
  return path;
}

/** Rotated boxes of motifs (hover, locked selection). */
function MotifBoxes({ motifs, color, dashed }) {
  return (
    <Shape
      listening={false}
      perfectDrawEnabled={false}
      sceneFunc={(ctx, shape) => {
        const k = 1 / (shape.getAbsoluteScale().x || 1);
        ctx.save();
        ctx.setAttr('strokeStyle', color);
        ctx.setAttr('lineWidth', 1.5 * k);
        ctx.setLineDash(dashed ? [5 * k, 4 * k] : []);
        for (const m of motifs) {
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(toRadians(m.rotation || 0));
          ctx.strokeRect(-Math.abs(m.width) / 2, -Math.abs(m.height) / 2, Math.abs(m.width), Math.abs(m.height));
          ctx.restore();
        }
        ctx.restore();
      }}
    />
  );
}

/**
 * Highlight for an editor target ({ type: 'region'|'border'|'motifs', … }).
 * @param {{ target: object|null, garmentView: object|null, project: object|null, motifs: object[],
 *           tone: 'hover'|'selection', colors: object }} props
 */
function TargetHighlightImpl({ target, garmentView, project, motifs, tone, colors }) {
  if (!target || !garmentView) return null;
  const selected = tone === 'selection';
  const color = selected ? colors.primaryText : colors.accent;
  if (target.type === 'region') {
    const region = garmentView.regions.find((r) => r.id === target.id);
    return region ? <Outline data={region.path} color={color} halo={colors.raised} width={selected ? 2 : 1.5} /> : null;
  }
  if (target.type === 'border') {
    const width = project?.borders?.[target.id]?.width ?? LIMITS.borderWidth.default;
    return (
      <BorderWash garmentView={garmentView} slotId={target.id} width={width} color={selected ? colors.primaryText : colors.accent} opacity={selected ? 0.38 : 0.28} />
    );
  }
  if (target.type === 'motifs') {
    const wanted = new Set(target.ids ?? []);
    const list = motifs.filter((m) => wanted.has(m.id) && m.visible !== false && (!selected || m.locked));
    return list.length ? <MotifBoxes motifs={list} color={color} dashed={selected} /> : null;
  }
  return null;
}

/** Re-renders only when the target or what it outlines changes. */
export const TargetHighlight = memo(TargetHighlightImpl);
