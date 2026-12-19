import { forwardRef, memo } from 'react';
import { Group, Image as KonvaImage, Layer } from 'react-konva';
import { ARTBOARD } from '@/constants';
import { motifClipPath } from '@/engine/garment';
import { MotifNode } from './MotifNode.jsx';

/**
 * The artwork, bottom → top: stage + garment base (stage … borders), one node
 * per placed motif, the shading / light / texture overlay and the details.
 * Everything shares one Konva layer (one <canvas>) on purpose: the overlay's
 * multiply / screen / soft-light blends must composite onto the motifs below
 * them, which separate layer canvases cannot do. Only motif nodes listen for
 * hits; the big images are skipped by the hit graph.
 *
 * @param {{ layers: object|null, motifs: object[], garmentView: object|null, zoom: number, dpr: number,
 *           resolvers: object, missingColor: string }} props
 */
const ArtworkLayerImpl = forwardRef(function ArtworkLayer(
  { layers, motifs, garmentView, zoom, dpr, resolvers, missingColor },
  ref,
) {
  const size = { width: ARTBOARD.width, height: ARTBOARD.height };
  return (
    // Clipped to the artboard so the canvas shows exactly what exports and keepsakes contain.
    <Layer ref={ref} clipX={0} clipY={0} clipWidth={ARTBOARD.width} clipHeight={ARTBOARD.height}>
      <Group name="artboard" listening={false}>
        {layers?.base ? <KonvaImage image={layers.base} {...size} listening={false} /> : null}
      </Group>
      <Group name="motifs">
        {motifs.map((instance) => {
          if (instance.visible === false || !garmentView) return null;
          // Same clip as exports: undefined means the clip region is not in this view, so nothing shows.
          const clipPath = motifClipPath(garmentView, instance.clip);
          if (clipPath === undefined) return null;
          return (
            <MotifNode
              key={instance.id}
              instance={instance}
              clipPath={clipPath}
              zoom={zoom}
              dpr={dpr}
              resolvers={resolvers}
              missingColor={missingColor}
            />
          );
        })}
      </Group>
      <Group name="overlay" listening={false}>
        {layers?.overlay ? (
          <KonvaImage image={layers.overlay} {...size} globalCompositeOperation={layers.overlayBlend} listening={false} />
        ) : null}
        {layers?.parts.map((part) => (
          <KonvaImage key={part.key} image={part.image} {...size} globalCompositeOperation={part.blend} listening={false} />
        ))}
      </Group>
      <Group name="details" listening={false}>
        {layers?.details ? <KonvaImage image={layers.details} {...size} listening={false} /> : null}
      </Group>
    </Layer>
  );
});

export const ArtworkLayer = memo(ArtworkLayerImpl);
