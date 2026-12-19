import { useCallback, useEffect, useId, useMemo, useRef } from 'react';
import { Stage } from 'react-konva';
import { ContextMenu } from '@/components/common';
import { useElementSize, usePointerCoarse, usePrefersReducedMotion } from '@/hooks';
import { cn } from '@/utils';
import { registerCanvasController } from './canvasApi.js';
import { useArtworkRender } from './hooks/useArtworkRender.js';
import { useCanvasColors } from './hooks/useCanvasColors.js';
import { useCanvasCommands } from './hooks/useCanvasCommands.js';
import { useCanvasDrop } from './hooks/useCanvasDrop.js';
import { useCanvasExtras } from './hooks/useCanvasExtras.js';
import { useCanvasKeyboard } from './hooks/useCanvasKeyboard.js';
import { useCanvasMenu } from './hooks/useCanvasMenu.js';
import { useCanvasModel } from './hooks/useCanvasModel.js';
import { useFollowEditorViewport } from './hooks/useEditorViewportSync.js';
import { useNavigationInput } from './hooks/useNavigationInput.js';
import { usePointerController } from './hooks/usePointerController.js';
import { useViewportController } from './hooks/useViewportController.js';
import { describeSelection, selectedMotifIds } from './lib/selection.js';
import { screenToGarment } from './lib/viewportMath.js';
import { ArtboardPlate } from './parts/ArtboardPlate.jsx';
import { ArtworkLayer } from './parts/ArtworkLayer.jsx';
import { BorderHighlightLayer } from './parts/BorderHighlightLayer.jsx';
import { CanvasMenuItems } from './parts/CanvasMenuItems.jsx';
import { CanvasStatus, DropIndicator } from './parts/CanvasMessages.jsx';
import { CompareLayer } from './parts/CompareLayer.jsx';
import { CompareOverlay } from './parts/CompareOverlay.jsx';
import { HoverChip } from './parts/HoverChip.jsx';
import { InteractionLayer } from './parts/InteractionLayer.jsx';
import { Loupe } from './parts/Loupe.jsx';

const FOCUS_RING_KEYS = /^(Arrow(Up|Down|Left|Right)|F10|ContextMenu|Tab)$/;
const zoomBucket = (zoom) => 2 ** Math.ceil(Math.log2(Math.max(0.125, zoom || 0)));
const devicePixelRatio = () => (typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 3));

/**
 * The interactive design canvas (docs/ARCHITECTURE.md §14). Fills its
 * container and works on the open project and editor state in the stores.
 * Layers: artboard (engine base render) → placed motifs → shading / light /
 * texture overlay → details → interaction (highlights, Transformer, guides,
 * grid, marquee). Zoom, pan, drags and the compare divider update Konva
 * imperatively; each gesture commits to the document once.
 *
 * @param {object} props
 * @param {string} [props.className]
 * @param {{ top: number, right: number, bottom: number, left: number }} [props.insets]
 *   space kept clear when fitting; the default leaves room for the floating toolbar
 * @param {import('react').ReactNode} [props.children] overlays inside the canvas frame (e.g. <FloatingToolbar />)
 */
export function DesignCanvas({ className, insets, children }) {
  const { ref: containerRef, width, height, element: container } = useElementSize();
  const size = useMemo(() => ({ width, height }), [width, height]);
  const stageRef = useRef(null);
  const interactionRef = useRef(null);
  const compareLayerRef = useRef(null);
  const guidesRef = useRef([]);
  const marqueeRef = useRef(null);
  const chipRef = useRef(null);
  const loupeRef = useRef(null);
  const statusId = useId();

  const model = useCanvasModel();
  const { project, garment, garmentView, view, motifs, selection, hover, mode, compare, loupe, grid, getLatest } = model;
  const colors = useCanvasColors();
  const reducedMotion = usePrefersReducedMotion();
  const coarse = usePointerCoarse();
  const dpr = devicePixelRatio();
  const commands = useCanvasCommands(model);
  const editing = mode === 'edit';

  const viewport = useViewportController({
    stageRef,
    size,
    insets,
    reducedMotion,
    onCommit: commands.editor.setViewport,
    onFitZoom: commands.editor.setFitZoom,
  });
  useFollowEditorViewport(viewport);
  const zoom = viewport.settledZoom;
  const artwork = useArtworkRender({ project, garment, view, zoom, resolvers: model.resolvers, enabled: viewport.ready });
  const extras = useCanvasExtras({ model, zoom, dpr });

  const setCursor = useCallback((cursor) => container && (container.style.cursor = cursor), [container]);
  const spaceRef = useNavigationInput({ container, viewport, onSpaceChange: (held) => setCursor(held ? 'grab' : 'default') });
  const getContext = useCallback(() => ({ ...getLatest(), spaceHeld: spaceRef.current }), [getLatest, spaceRef]);

  usePointerController({
    container,
    stageRef,
    viewport,
    interactionLayerRef: interactionRef,
    guidesRef,
    marqueeRef,
    getContext,
    setCursor,
    actions: commands.pointer,
    onPointerTrack: (point, event) => {
      chipRef.current?.move(point);
      loupeRef.current?.move(point, event?.pointerType);
    },
  });

  const toGarment = useCallback(
    (client) => {
      const rect = container?.getBoundingClientRect();
      return rect ? screenToGarment({ x: client.x - rect.left, y: client.y - rect.top }, viewport.get()) : null;
    },
    [container, viewport],
  );

  const drop = useCanvasDrop({
    enabled: editing && !!garment,
    onDropSource: (source, client) => commands.placeSource(source, toGarment(client)),
    onDropFiles: (files, client) => commands.placeFiles(files, toGarment(client)),
    onInvalid: commands.notifyInvalidDrop,
  });
  const menu = useCanvasMenu({ container, stageRef, viewport, model, commands });
  const onKeyDown = useCanvasKeyboard({
    enabled: editing,
    getSelectedMotifIds: () => selectedMotifIds(getLatest().selection),
    hasMovable: commands.selectionHasMovable,
    nudge: commands.nudge,
    panBy: viewport.panBy,
  });

  useEffect(
    () =>
      registerCanvasController({
        fitToScreen: (options) => viewport.fit(options),
        zoomIn: () => viewport.zoomStep(1),
        zoomOut: () => viewport.zoomStep(-1),
        zoomTo: (z, options) => viewport.zoomTo(z, options),
        centerOn: (bounds, options) => viewport.centerOn(bounds, options),
        screenToGarment: toGarment,
        getViewport: () => ({ ...viewport.get(), fitZoom: viewport.getFitZoom() }),
      }),
    [viewport, toGarment],
  );

  const redrawCompare = useCallback(() => compareLayerRef.current?.batchDraw(), []);
  // The chip names what is under the pointer; it stays quiet over the selection and under the loupe.
  const hoverIsSelected = hover?.type === 'motifs' ? selectedMotifIds(selection).includes(hover.ids[0]) : hover?.type === selection?.type && hover?.id === selection?.id;
  const hoverLabel = editing && !loupe.active && !hoverIsSelected ? commands.labelFor(hover) : null;

  const frame = (
    <div
      ref={containerRef}
      tabIndex={0}
      role="application"
      aria-roledescription="design canvas"
      aria-label={`${garment?.name ?? 'Garment'} design canvas, ${view} view`}
      aria-describedby={statusId}
      onKeyDown={(event) => {
        // Keys that act on the canvas itself bring the focus ring back (shortcuts like ⌘Z do not).
        if (FOCUS_RING_KEYS.test(event.key)) delete event.currentTarget.dataset.pointerFocus;
        onKeyDown(event);
      }}
      onBlur={(event) => {
        if (event.target === event.currentTarget) delete event.currentTarget.dataset.pointerFocus;
      }}
      {...drop.handlers}
      className={cn(
        'absolute inset-0 touch-none select-none overflow-hidden bg-dotgrid outline-hidden',
        'focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus',
        'data-pointer-focus:focus-visible:outline-hidden',
      )}
    >
      <ArtboardPlate viewport={viewport} transparent={project?.stage?.background === 'transparent'} loading={!artwork.layers} />
      {width > 0 && height > 0 ? (
        <Stage ref={stageRef} width={width} height={height} className="absolute inset-0">
          <ArtworkLayer
            layers={artwork.layers}
            motifs={motifs}
            garmentView={garmentView}
            zoom={zoomBucket(zoom)}
            dpr={dpr}
            resolvers={model.resolvers}
            missingColor={colors.inkMuted}
          />
          {compare.active ? <CompareLayer ref={compareLayerRef} canvas={extras.original.canvas} positionRef={extras.comparePositionRef} /> : null}
          {editing ? <BorderHighlightLayer hover={hover} selection={selection} garmentView={garmentView} project={project} colors={colors} /> : null}
          {editing ? (
            <InteractionLayer
              ref={interactionRef}
              garmentView={garmentView}
              motifs={motifs}
              selection={selection}
              hover={hover}
              grid={grid}
              colors={colors}
              coarse={coarse}
              guidesRef={guidesRef}
              marqueeRef={marqueeRef}
              onTransformCommit={commands.commitTransform}
              onTransformStart={commands.clearHover}
            />
          ) : null}
        </Stage>
      ) : null}
      {compare.active ? (
        <CompareOverlay
          viewport={viewport}
          positionRef={extras.comparePositionRef}
          onPreview={redrawCompare}
          onCommit={commands.editor.setComparePosition}
          rendering={extras.original.rendering}
        />
      ) : null}
      {loupe.active ? (
        <Loupe ref={loupeRef} source={extras.detail.canvas} sourceScale={extras.detail.scale} viewport={viewport} rendering={extras.detail.rendering} />
      ) : null}
      <HoverChip ref={chipRef} label={hoverLabel?.label ?? null} detail={hoverLabel?.detail ?? null} />
      <DropIndicator active={drop.active} garmentName={garment?.name?.toLowerCase()} />
      <CanvasStatus
        id={statusId}
        description={describeSelection(selection, { garment, motifs, viewLabel: view })}
        error={artwork.error}
        onRetry={artwork.retry}
        loading={!artwork.layers && !artwork.error}
      />
    </div>
  );

  // Overlays passed as children (the floating toolbar) sit beside the drawing surface, so
  // their clicks, wheel and right-clicks never reach the canvas gestures.
  return (
    <div className={cn('relative h-full w-full', className)}>
      <ContextMenu label="Canvas actions" disabled={!editing} onOpenChange={menu.onOpenChange} trigger={frame}>
        <CanvasMenuItems entries={menu.entries} onRun={menu.run} />
      </ContextMenu>
      {children}
    </div>
  );
}
