import { forwardRef, memo } from 'react';
import { Layer, Shape } from 'react-konva';
import { LIMITS } from '@/constants';
import { withAlpha } from '../hooks/useCanvasColors.js';

/*
 * Hover / selection highlight of a border band: a light wash over the band
 * with hairline edges and a halo, readable on any dye. Built from the band's
 * centre line: a centred band is a stroke of its width, a one-sided band a
 * stroke of twice its width cut to the regions it belongs to (the garment
 * flats use the same construction). The hollow between the edges is cut with
 * destination-out, so this lives on its own layer where that cannot erase
 * anything else.
 */

const pathCache = new Map();
function pathFor(d) {
  let path = pathCache.get(d);
  if (!path) {
    path = new Path2D(d);
    if (pathCache.size > 96) pathCache.delete(pathCache.keys().next().value);
    pathCache.set(d, path);
  }
  return path;
}

function clipFor(garmentView, regionIds) {
  const paths = (regionIds ?? []).map((id) => garmentView.regions.find((r) => r.id === id)?.path).filter(Boolean);
  if (!paths.length) return null;
  const key = paths.join('|');
  let clip = pathCache.get(key);
  if (!clip) {
    clip = new Path2D();
    for (const d of paths) clip.addPath(pathFor(d));
    pathCache.set(key, clip);
  }
  return clip;
}

function BandShape({ garmentView, slotId, width, edge, wash, halo }) {
  const entries = garmentView.borders.filter((b) => b.id === slotId);
  return (
    <Shape
      listening={false}
      perfectDrawEnabled={false}
      sceneFunc={(ctx, shape) => {
        const k = 1 / (shape.getAbsoluteScale().x || 1);
        for (const entry of entries) {
          const band = entry.side === 'center' ? width : width * 2;
          const path = pathFor(entry.path);
          const clip = clipFor(garmentView, entry.clip);
          ctx.save();
          if (clip) ctx.clip(clip);
          ctx.setAttr('lineCap', 'butt');
          ctx.setAttr('lineJoin', 'round');
          ctx.setAttr('strokeStyle', halo);
          ctx.setAttr('lineWidth', band + 6 * k);
          ctx.stroke(path);
          ctx.setAttr('strokeStyle', edge);
          ctx.setAttr('lineWidth', band + 3.5 * k);
          ctx.stroke(path);
          ctx.setAttr('globalCompositeOperation', 'destination-out');
          ctx.setAttr('lineWidth', band);
          ctx.stroke(path);
          ctx.setAttr('globalCompositeOperation', 'source-over');
          ctx.setAttr('strokeStyle', wash);
          ctx.stroke(path);
          ctx.restore();
        }
      }}
    />
  );
}

/**
 * @param {{ hover: object|null, selection: object|null, garmentView: object|null, project: object|null, colors: object }} props
 */
const BorderHighlightLayerImpl = forwardRef(function BorderHighlightLayer({ hover, selection, garmentView, project, colors }, ref) {
  if (!garmentView) return <Layer ref={ref} listening={false} />;
  const widthOf = (id) => project?.borders?.[id]?.width ?? LIMITS.borderWidth.default;
  const selectedId = selection?.type === 'border' ? selection.id : null;
  const hoverId = hover?.type === 'border' && hover.id !== selectedId ? hover.id : null;
  return (
    <Layer ref={ref} listening={false}>
      {hoverId ? (
        <BandShape garmentView={garmentView} slotId={hoverId} width={widthOf(hoverId)} edge={colors.accent} wash={withAlpha(colors.accent, 0.2)} halo={withAlpha(colors.raised, 0.7)} />
      ) : null}
      {selectedId ? (
        <BandShape garmentView={garmentView} slotId={selectedId} width={widthOf(selectedId)} edge={colors.primaryText} wash={withAlpha(colors.raised, 0.26)} halo={withAlpha(colors.raised, 0.85)} />
      ) : null}
    </Layer>
  );
});

/** Own layer for border highlights (see the note above). */
export const BorderHighlightLayer = memo(BorderHighlightLayerImpl);
