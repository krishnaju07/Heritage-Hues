import { forwardRef } from 'react';
import { Group, Image as KonvaImage, Layer } from 'react-konva';
import { ARTBOARD } from '@/constants';

/**
 * Compare mode: the garment's original design drawn over the current one,
 * cut at the divider (`positionRef.current`, 0…1 of the artboard width), so
 * the left side shows the original and the right side your design. The clip
 * reads the ref at draw time; moving the divider is one batchDraw.
 *
 * @param {{ canvas: HTMLCanvasElement|null, positionRef: { current: number } }} props
 */
export const CompareLayer = forwardRef(function CompareLayer({ canvas, positionRef }, ref) {
  return (
    <Layer ref={ref} listening={false}>
      {canvas ? (
        <Group
          clipFunc={(ctx) => {
            ctx.rect(0, 0, ARTBOARD.width * positionRef.current, ARTBOARD.height);
          }}
        >
          <KonvaImage image={canvas} width={ARTBOARD.width} height={ARTBOARD.height} listening={false} />
        </Group>
      ) : null}
    </Layer>
  );
});
