import { forwardRef, useMemo } from 'react';
import { Layer } from 'react-konva';
import { GridShape, GuidesShape, MarqueeShape } from './OverlayShapes.jsx';
import { SelectionTransformer } from './SelectionTransformer.jsx';
import { TargetHighlight } from './TargetHighlight.jsx';

const sameTarget = (a, b) =>
  !!a && !!b && a.type === b.type && (a.type === 'motifs' ? a.ids.join() === (b.ids ?? []).join() : a.id === b.id);

/**
 * Top layer: grid, hover and selection highlights, Transformer handles, snap
 * guides and the marquee. Only the Transformer listens for pointer events.
 *
 * @param {{ project: object, garmentView: object|null, motifs: object[], selection: object, hover: object|null,
 *           grid: { visible: boolean, size: number }, colors: object, coarse: boolean,
 *           guidesRef: object, marqueeRef: object, onTransformCommit: Function, onTransformStart?: Function }} props
 */
export const InteractionLayer = forwardRef(function InteractionLayer(
  { project, garmentView, motifs, selection, hover, grid, colors, coarse, guidesRef, marqueeRef, onTransformCommit, onTransformStart },
  ref,
) {
  const transformIds = useMemo(() => {
    if (selection?.type !== 'motifs') return [];
    const wanted = new Set(selection.ids);
    return motifs.filter((m) => wanted.has(m.id) && !m.locked && m.visible !== false).map((m) => m.id);
  }, [selection, motifs]);
  const showHover = hover && !sameTarget(hover, selection) && !(hover.type === 'motifs' && transformIds.includes(hover.ids?.[0]));

  return (
    <Layer ref={ref}>
      {grid?.visible ? <GridShape size={grid.size} color={colors.gridMinor} majorColor={colors.gridMajor} /> : null}
      <TargetHighlight target={selection} garmentView={garmentView} project={project} motifs={motifs} tone="selection" colors={colors} />
      {showHover ? <TargetHighlight target={hover} garmentView={garmentView} project={project} motifs={motifs} tone="hover" colors={colors} /> : null}
      <SelectionTransformer
        nodeIds={transformIds}
        nodesVersion={motifs}
        coarse={coarse}
        colors={colors}
        onCommit={onTransformCommit}
        onTransformStart={onTransformStart}
      />
      <GuidesShape guidesRef={guidesRef} color={colors.guide} centerColor={colors.guideCenter} />
      <MarqueeShape marqueeRef={marqueeRef} stroke={colors.primaryText} fill={colors.marqueeFill} />
    </Layer>
  );
});
