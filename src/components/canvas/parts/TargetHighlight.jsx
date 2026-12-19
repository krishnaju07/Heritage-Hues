import { memo } from 'react';
import { Path, Shape } from 'react-konva';
import { toRadians } from '@/utils';

/*
 * Hover and selection highlights on the interaction layer (garment units).
 * Regions get a hairline outline over a light halo so it reads on any dye;
 * motifs get their rotated box (border bands: BorderHighlightLayer). Outline
 * widths are screen pixels (strokeScaleEnabled false).
 */

function Outline({ data, color, halo, width }) {
  return (
    <>
      <Path data={data} stroke={halo} strokeWidth={width + 2.5} opacity={0.7} strokeScaleEnabled={false} lineJoin="round" listening={false} perfectDrawEnabled={false} />
      <Path data={data} stroke={color} strokeWidth={width} strokeScaleEnabled={false} lineJoin="round" listening={false} perfectDrawEnabled={false} />
    </>
  );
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
 * Highlight for a region or motif target.
 * @param {{ target: object|null, garmentView: object|null, motifs: object[], tone: 'hover'|'selection', colors: object }} props
 */
function TargetHighlightImpl({ target, garmentView, motifs, tone, colors }) {
  if (!target || !garmentView) return null;
  const selected = tone === 'selection';
  const color = selected ? colors.primaryText : colors.accent;
  if (target.type === 'region') {
    const region = garmentView.regions.find((r) => r.id === target.id);
    return region ? <Outline data={region.path} color={color} halo={colors.raised} width={selected ? 2 : 1.5} /> : null;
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
