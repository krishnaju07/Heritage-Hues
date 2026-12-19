import { useLayoutEffect, useRef } from 'react';
import { Transformer } from 'react-konva';
import { LIMITS } from '@/constants';
import { normalizeAngle } from '@/utils';

const ROTATION_SNAPS = [0, 45, 90, 135, 180, 225, 270, 315];

/**
 * Resize / rotate handles for the selected, unlocked motifs. Corners keep the
 * aspect ratio, edge handles stretch one side, Alt scales from the centre and
 * Shift while rotating snaps to 15° (Konva's built-in behaviour). The result
 * is committed once, on release, as one history step.
 *
 * @param {{ nodeIds: string[], nodesVersion: unknown, coarse: boolean, colors: object,
 *           onCommit: (changes: Array<{ id: string, x: number, y: number, width: number, height: number, rotation: number }>) => void,
 *           onTransformStart?: () => void }} props
 *   nodesVersion: changes whenever motif nodes may have been re-created, so handles re-attach
 */
export function SelectionTransformer({ nodeIds, nodesVersion, coarse, colors, onCommit, onTransformStart }) {
  const ref = useRef(null);
  const sizesRef = useRef(new Map());

  useLayoutEffect(() => {
    const transformer = ref.current;
    const stage = transformer?.getStage();
    if (!transformer || !stage) return;
    const nodes = nodeIds.map((id) => stage.findOne(`#${id}`)).filter(Boolean);
    transformer.nodes(nodes);
    transformer.getLayer()?.batchDraw();
  }, [nodeIds, nodesVersion]);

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

  const anchor = coarse ? 16 : 9;
  return (
    <Transformer
      ref={ref}
      keepRatio
      flipEnabled={false}
      ignoreStroke
      rotationSnaps={ROTATION_SNAPS}
      rotationSnapTolerance={3}
      rotateAnchorOffset={coarse ? 34 : 26}
      anchorSize={anchor}
      anchorCornerRadius={2}
      anchorStroke={colors.primaryText}
      anchorStrokeWidth={1.25}
      anchorFill={colors.raised}
      borderStroke={colors.primaryText}
      borderStrokeWidth={1.25}
      padding={2}
      boundBoxFunc={boundBoxFunc}
      onTransformStart={handleStart}
      onTransformEnd={handleEnd}
    />
  );
}
