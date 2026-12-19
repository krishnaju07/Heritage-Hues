import { useState } from 'react';
import { FlipHorizontal2, FlipVertical2, Link2, Unlink2 } from 'lucide-react';
import { AngleDial, IconButton, NumberField } from '@/components/common';
import { LIMITS } from '@/constants';
import { motifBounds } from '@/model';
import { InspectorSection } from '../InspectorSection.jsx';
import { resizeInstance } from '../lib/sources.js';

const round = (value) => Math.round(value * 10) / 10;

/** Union bounds (left/top/size) of several instances. */
function selectionBox(motifs) {
  const boxes = motifs.map(motifBounds);
  const minX = Math.min(...boxes.map((b) => b.minX));
  const minY = Math.min(...boxes.map((b) => b.minY));
  return {
    x: minX,
    y: minY,
    width: Math.max(...boxes.map((b) => b.maxX)) - minX,
    height: Math.max(...boxes.map((b) => b.maxY)) - minY,
  };
}

/**
 * Position, size, rotation and flips of the selected motifs. One motif edits
 * its centre, size (with an aspect lock) and rotation directly; a multiple
 * selection edits the position of its bounding box and moves everything
 * together.
 * @param {{ view: string, motifs: object[], actions: object, gesture: object }} props
 */
export function MotifGeometrySection({ view, motifs, actions, gesture }) {
  const [keepRatio, setKeepRatio] = useState(true);
  const single = motifs.length === 1 ? motifs[0] : null;
  const ids = motifs.map((m) => m.id);
  const allLocked = motifs.every((m) => m.locked);
  const box = single ? null : selectionBox(motifs);
  const fieldProps = { onChangeStart: gesture.onChangeStart, onChangeEnd: gesture.onChangeEnd, disabled: allLocked };

  const moveTo = (axis, value) => {
    if (single) {
      actions.updateMotifsBatch(view, [{ id: single.id, [axis]: value }], `motif-${axis}:${single.id}`);
    } else {
      const delta = value - box[axis];
      actions.moveMotifsBy(view, ids, axis === 'x' ? delta : 0, axis === 'y' ? delta : 0, `motifs-${axis}:${ids.join()}`);
    }
  };

  const resize = (dimension, value) =>
    actions.updateMotifsBatch(
      view,
      [{ id: single.id, ...resizeInstance(single, dimension, value, keepRatio, LIMITS.motifSize) }],
      `motif-size:${single.id}`,
    );

  return (
    <InspectorSection id="motif-geometry" title={single ? 'Position & size' : 'Position'}>
      {allLocked ? <p className="text-label text-ink-subtle">Unlock to move or resize.</p> : null}
      <div className="grid grid-cols-2 gap-2">
        <NumberField label="X" aria-label="Position X" unit="px" step={1} value={round(single ? single.x : box.x)} onChange={(v) => moveTo('x', v)} {...fieldProps} />
        <NumberField label="Y" aria-label="Position Y" unit="px" step={1} value={round(single ? single.y : box.y)} onChange={(v) => moveTo('y', v)} {...fieldProps} />
      </div>
      {single ? (
        <>
          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1">
            <NumberField
              label="W"
              aria-label="Width"
              unit="px"
              min={LIMITS.motifSize.min}
              max={LIMITS.motifSize.max}
              value={round(single.width)}
              onChange={(v) => resize('width', v)}
              {...fieldProps}
            />
            <IconButton
              icon={keepRatio ? Link2 : Unlink2}
              size="sm"
              label={keepRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
              active={keepRatio}
              onClick={() => setKeepRatio(!keepRatio)}
            />
            <NumberField
              label="H"
              aria-label="Height"
              unit="px"
              min={LIMITS.motifSize.min}
              max={LIMITS.motifSize.max}
              value={round(single.height)}
              onChange={(v) => resize('height', v)}
              {...fieldProps}
            />
          </div>
          <AngleDial
            label="Rotation"
            value={round(single.rotation)}
            onChange={(rotation) => actions.updateMotifsBatch(view, [{ id: single.id, rotation }], `motif-rotation:${single.id}`)}
            {...fieldProps}
          />
        </>
      ) : (
        <p className="text-label text-ink-muted">
          Selection{' '}
          <span className="tabular text-ink">
            {Math.round(box.width)} × {Math.round(box.height)} px
          </span>
        </p>
      )}
      <div className="flex items-center gap-1">
        <span className="mr-auto text-label text-ink-muted">Flip</span>
        <IconButton
          icon={FlipHorizontal2}
          size="sm"
          label="Flip horizontally"
          active={single ? single.flipX : undefined}
          disabled={allLocked}
          onClick={() => actions.flipMotifs(view, ids, 'x')}
        />
        <IconButton
          icon={FlipVertical2}
          size="sm"
          label="Flip vertically"
          active={single ? single.flipY : undefined}
          disabled={allLocked}
          onClick={() => actions.flipMotifs(view, ids, 'y')}
        />
      </div>
    </InspectorSection>
  );
}
