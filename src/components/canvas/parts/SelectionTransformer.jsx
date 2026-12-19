import { useCallback, useLayoutEffect, useRef } from 'react';
import { Transformer } from 'react-konva';
import { LIMITS } from '@/constants';
import { normalizeAngle } from '@/utils';
import { HANDLE_SIZES, anchorHitRect, anchorName, anchorVisible, handleMetrics } from '../lib/handleMetrics.js';

const ROTATION_SNAPS = [0, 45, 90, 135, 180, 225, 270, 315];
const HIT_RECT_ATTR = 'touchRect';

/** Hit area of an anchor: its touch target (anchorHitRect) instead of the drawn square. */
function drawAnchorHit(context, shape) {
  const rect = shape.getAttr(HIT_RECT_ATTR);
  const cx = shape.width() / 2;
  const cy = shape.height() / 2;
  context.beginPath();
  if (rect) context.rect(cx + rect.x, cy + rect.y, rect.width, rect.height);
  else context.rect(0, 0, shape.width(), shape.height());
  context.closePath();
  context.fillShape(shape);
}

/**
 * Resize / rotate handles for the selected, unlocked motifs. Corners keep the
 * aspect ratio, edge handles stretch one side, Alt scales from the centre and
 * Shift while rotating snaps to 15° (Konva's built-in behaviour). The result
 * is committed once, on release, as one history step.
 *
 * Handles follow the selection's size on screen (handleMetrics): about 44 px
 * touch targets on coarse pointers, small squares, edge handles hidden and
 * targets leaning outward on small selections. Konva restyles anchors on every
 * Transformer update, zoom included, so this never re-renders React.
 *
 * @param {{ nodeIds: string[], nodesVersion: unknown, coarse: boolean, colors: object,
 *           onCommit: (changes: Array<{ id: string, x: number, y: number, width: number, height: number, rotation: number }>) => void,
 *           onTransformStart?: () => void }} props
 *   nodesVersion: changes whenever motif nodes may have been re-created, so handles re-attach
 */
export function SelectionTransformer({ nodeIds, nodesVersion, coarse, colors, onCommit, onTransformStart }) {
  const ref = useRef(null);
  const sizesRef = useRef(new Map());
  const handle = coarse ? HANDLE_SIZES.coarse : HANDLE_SIZES.fine;

  useLayoutEffect(() => {
    const transformer = ref.current;
    const stage = transformer?.getStage();
    if (!transformer || !stage) return;
    const nodes = nodeIds.map((id) => stage.findOne(`#${id}`)).filter(Boolean);
    transformer.nodes(nodes);
    transformer.getLayer()?.batchDraw();
  }, [nodeIds, nodesVersion]);

  const styleAnchor = useCallback(
    (anchor) => {
      const transformer = anchor.getParent();
      if (!transformer) return;
      const metrics = handleMetrics({ coarse, width: transformer.width(), height: transformer.height() });
      const name = anchorName(anchor.name());
      // Konva has just laid the anchor out at anchorSize; resize it about the same centre.
      const grow = (metrics.size - transformer.anchorSize()) / 2;
      anchor.setAttrs({
        width: metrics.size,
        height: metrics.size,
        offsetX: anchor.offsetX() + grow,
        offsetY: anchor.offsetY() + grow,
        hitFunc: drawAnchorHit,
        [HIT_RECT_ATTR]: anchorHitRect(name, metrics),
      });
      if (!anchorVisible(name, metrics)) anchor.visible(false);
    },
    [coarse],
  );

  const boundBoxFunc = (oldBox, newBox) => {
    const scale = ref.current?.getStage()?.scaleX() || 1;
    const min = LIMITS.motifSize.min * scale;
    const max = LIMITS.motifSize.max * scale * 1.5;
    const w = Math.abs(newBox.width);
    const h = Math.abs(newBox.height);
    return w < min || h < min || w > max || h > max ? oldBox : newBox;
  };

  const handleStart = () => {
    const sizes = new Map();
    for (const node of ref.current?.nodes() ?? []) {
      const image = node.getChildren()[0];
      sizes.set(node.id(), { width: image?.width() ?? 0, height: image?.height() ?? 0 });
    }
    sizesRef.current = sizes;
    onTransformStart?.();
  };

  const handleEnd = () => {
    const changes = [];
    for (const node of ref.current?.nodes() ?? []) {
      const base = sizesRef.current.get(node.id());
      if (!base) continue;
      const width = Math.max(LIMITS.motifSize.min, Math.min(LIMITS.motifSize.max, base.width * Math.abs(node.scaleX())));
      const height = Math.max(LIMITS.motifSize.min, Math.min(LIMITS.motifSize.max, base.height * Math.abs(node.scaleY())));
      changes.push({ id: node.id(), x: node.x(), y: node.y(), width, height, rotation: normalizeAngle(node.rotation()) });
      // Bake the scale into the image size now, so no frame shows the old size before React re-renders.
      node.scale({ x: 1, y: 1 });
      for (const child of node.getChildren()) {
        child.width(width);
        child.height(height);
        child.x(child.scaleX() < 0 ? width / 2 : -width / 2);
        child.y(child.scaleY() < 0 ? height / 2 : -height / 2);
      }
    }
    if (changes.length) onCommit(changes);
  };

  return (
    <Transformer
      ref={ref}
      keepRatio
      flipEnabled={false}
      ignoreStroke
      rotationSnaps={ROTATION_SNAPS}
      rotationSnapTolerance={3}
      rotateAnchorOffset={handle.rotateOffset}
      anchorSize={handle.size}
      anchorCornerRadius={2}
      anchorStroke={colors.primaryText}
      anchorStrokeWidth={1.25}
      anchorFill={colors.raised}
      anchorStyleFunc={styleAnchor}
      borderStroke={colors.primaryText}
      borderStrokeWidth={1.25}
      padding={2}
      boundBoxFunc={boundBoxFunc}
      onTransformStart={handleStart}
      onTransformEnd={handleEnd}
    />
  );
}
