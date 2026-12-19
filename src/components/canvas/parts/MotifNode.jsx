import { memo, useMemo } from 'react';
import { Group, Image as KonvaImage, Rect } from 'react-konva';
import { useMotifImage } from '../hooks/useMotifImage.js';
import { MOTIF_NODE_NAME } from '../lib/nodeNames.js';
import { motifPixelSize } from '../lib/renderScale.js';

/**
 * One placed motif: a clip group (garment units, per instance.clip) holding a
 * group positioned at the motif centre (the node the Transformer and drags
 * move), which holds the image drawn centred and flipped.
 *
 * @param {{ instance: object, clipPath: Path2D|null, zoom: number, dpr: number, resolvers: object, missingColor: string }} props
 *   clipPath from motifClipPath (engine): null = no clip
 */
function MotifNodeImpl({ instance, clipPath, zoom, dpr, resolvers, missingColor }) {
  const pixelSize = motifPixelSize(instance, zoom, dpr);
  const { image, failed } = useMotifImage(instance.source, instance.colors, pixelSize, resolvers);
  // Returning [Path2D] makes Konva clip to it in the group's garment-unit space.
  const clipFunc = useMemo(() => (clipPath ? () => [clipPath] : undefined), [clipPath]);
  const w = instance.width;
  const h = instance.height;

  return (
    <Group clipFunc={clipFunc}>
      <Group
        id={instance.id}
        name={MOTIF_NODE_NAME}
        x={instance.x}
        y={instance.y}
        rotation={instance.rotation}
      >
        {failed ? (
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            stroke={missingColor}
            strokeWidth={1.5}
            strokeScaleEnabled={false}
            dash={[6, 4]}
            fill="rgba(0,0,0,0.02)"
          />
        ) : (
          <KonvaImage
            image={image ?? undefined}
            x={instance.flipX ? w / 2 : -w / 2}
            y={instance.flipY ? h / 2 : -h / 2}
            width={w}
            height={h}
            scaleX={instance.flipX ? -1 : 1}
            scaleY={instance.flipY ? -1 : 1}
            opacity={instance.opacity}
            globalCompositeOperation={instance.blend || 'source-over'}
          />
        )}
      </Group>
    </Group>
  );
}

/** Re-renders only when the instance, its clip or the zoom bucket change. */
export const MotifNode = memo(MotifNodeImpl);
