import { useEffect, useMemo, useRef } from 'react';
import { createOriginalProject } from '@/model';
import { loupeScale, previewScale } from '../lib/renderScale.js';
import { useFullRender } from './useFullRender.js';

/**
 * Renders that only exist while their mode is on: the garment's original
 * design for compare mode and a sharper copy of the current design for the
 * detail loupe. Also owns the compare divider position used by the layer and
 * the overlay (kept in a ref so dragging it never re-renders React).
 *
 * @param {{ model: object, zoom: number, dpr: number }} input
 */
export function useCanvasExtras({ model, zoom, dpr }) {
  const { project, garment, view, compare, loupe, resolvers } = model;
  const comparePositionRef = useRef(compare.position ?? 0.5);

  useEffect(() => {
    comparePositionRef.current = compare.position ?? 0.5;
  }, [compare.position]);

  const garmentId = project?.garmentId;
  const realism = project?.realism;
  const stage = project?.stage;
  const originalProject = useMemo(
    () => (compare.active && project ? createOriginalProject(project) : null),
    // The original depends on the garment, realism and stage only, not on edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [compare.active, garmentId, realism, stage],
  );
  const original = useFullRender({
    enabled: compare.active && !!originalProject,
    project: originalProject,
    garment,
    view,
    scale: previewScale({ zoom, dpr }),
    resolvers,
    deps: [originalProject],
  });

  const detail = useFullRender({
    enabled: loupe.active && !!project,
    project,
    garment,
    view,
    scale: loupeScale(zoom, dpr),
    resolvers,
    deps: [project?.regions, project?.borders, project?.motifs, project?.fabric, project?.realism, project?.stage],
    delay: 320,
  });

  return { comparePositionRef, original, detail };
}
