'use client';

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Layer, Stage } from 'react-konva';
import type Konva from 'konva';
import type { ArtworkLayoutCamera } from '@makeit-pod/core/artwork/model/layout';

import { registerBoardStage, unregisterBoardStage } from '@/lib/artwork/objectThumbnail';
import { useArtworkEditorStore, useSettledCameraZoom } from '@/stores/artworkEditorStore';
import {
  selectIsCanvasSelectOnly,
  selectSharedLayerPickLayoutId,
} from '@/hooks/artwork/editor/useSharedLayerPickMode';
import { ArtworkSmartGuideLines } from '@/components/artwork/editor/canvas/ArtworkSmartGuideLines';
import { isLayoutVisible } from '@/components/artwork/editor/canvas/artworkCanvasStageHelpers';
import {
  createSnapDragMoveFactory,
  makeCreateDragHandlers,
} from '@/components/artwork/editor/canvas/artworkLayerRenderers';
import ArtworkBoardGroup from '@/components/artwork/editor/canvas/ArtworkBoardGroup';
import UploadShimmerOverlay from '@/components/artwork/editor/canvas/UploadShimmerOverlay';
import {
  EMPTY_ARRAY,
  type CanvasCtx,
  type StageProps,
} from '@/components/artwork/editor/canvas/artworkCanvasStageTypes';
import { useArtworkCullingRect } from '@/hooks/artwork/editor/useArtworkCullingRect';
import { isBoardSelectionHighlighted } from '@/utils/artworkEditor.util';
import DistortWarpHandlesOverlay, {
  findActiveDistortLayer,
} from '@/components/artwork/editor/layers/specialText/DistortWarpHandlesOverlay';
import WaveWarpHandlesOverlay, {
  findActiveWaveLayer,
} from '@/components/artwork/editor/layers/specialText/WaveWarpHandlesOverlay';
import WrapWarpHandlesOverlay, {
  findActiveWrapLayer,
} from '@/components/artwork/editor/layers/specialText/WrapWarpHandlesOverlay';

function applyStageCamera(stage: Konva.Stage, camera: ArtworkLayoutCamera): void {
  stage.position(camera);
  stage.scale({ x: camera.zoom, y: camera.zoom });
}

function ArtworkCanvasStage(props: StageProps) {
  const {
    layouts,
    viewportSize,
    stageRef,
    selection,
    groupEditContext,
    rotateIcon,
    suppressNextBoardClickRef,
    textEditing,
    caretIndex,
    selectionEnd,
    layerDrag,
    activeLayoutId,
    isTextPlacementActive,
    boardCallbacks,
    layerCallbacks,
    guides,
    spacingGuides,
    overlayLayerRef,
  } = props;
  const {
    selectedLayoutIds,
    selectedLayerIds,
    optimisticSelectedLayerId,
    isMultiSelection,
    multiSelectedLayersByLayout,
  } = selection;
  const {
    onSelectText,
    onMoveText,
    onLayerDragStateChange,
    onOptimisticSelect,
    computeLayerSnapInLayout,
  } = layerCallbacks;
  const { onSelectBoard, onClickBoard, onDoubleClickBoard, onPlaceText, onMoveLayout } =
    boardCallbacks;

  // Subscribe the settled zoom only (primitive). It drives the pixelRatio cap,
  // handle sizes and each layer's display-cache resolution, so a change
  // re-renders and re-bakes the boards; it holds still during a programmatic
  // camera animation so that happens once at the end, not every frame.
  // Pan and the live zoom never re-render this component: the imperative
  // subscribe below keeps the Konva stage's position and scale in sync every
  // frame (scale is NOT a prop, or a re-render would snap it back).
  const zoom = useSettledCameraZoom();

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    applyStageCamera(stage, useArtworkEditorStore.getState().camera);
    return useArtworkEditorStore.subscribe((s, p) => {
      if (s.camera === p.camera) return;
      const current = stageRef.current;
      if (!current) return;
      applyStageCamera(current, s.camera);
      current.batchDraw();
    });
  }, [stageRef]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const ids = layouts.map((l) => l.id);
    for (const id of ids) registerBoardStage(id, stage);
    return () => {
      for (const id of ids) unregisterBoardStage(id);
    };
  }, [layouts, stageRef]);

  const { handleLayerEditStart, setMeshEditFrameShift } = textEditing;
  const { handleLayerDragMove, handleLayerDragStart, handleDragCommit } = layerDrag;
  const { editingTextLayerId, distortEditSize, meshEditFrameShift } = textEditing;

  const ctxRef = useRef<CanvasCtx>(null);
  const boardLayerRef = useRef<Konva.Layer | null>(null);
  const warpHandlesLayerRef = useRef<Konva.Layer | null>(null);
  const activeLayerIdRef = useRef<string | null>(null);
  activeLayerIdRef.current = selectedLayerIds.length === 1 ? selectedLayerIds[0] : null;

  // Track drag state so warp-handle/transform chrome can hide during drag.
  const [isDragging, setIsDragging] = useState(false);
  const handleLayerDragStateChange = useCallback(
    (d: boolean) => {
      setIsDragging(d);
      onLayerDragStateChange?.(d);
    },
    [onLayerDragStateChange],
  );

  const setMeshEditFrameShiftImperative = useCallback(
    (sx: number, sy: number) => {
      const next = { x: sx, y: sy };
      const prev = ctxRef.current?.meshEditFrameShift;
      if (prev && prev.x === next.x && prev.y === next.y) return;
      setMeshEditFrameShift(next);
    },
    [setMeshEditFrameShift],
  );

  // TODO(perf): ctxRef.current is rebuilt every render (~30 fields). This is a "latest ref"
  // pattern — callbacks read fresh values without re-subscribing. Splitting into per-concern
  // refs (selectionRef, dragRef, boardRef, warpRef) would reduce GC pressure and make deps
  // easier to verify, but requires refactoring all render functions to accept multiple refs.
  ctxRef.current = {
    handleLayerDragMove,
    onLayerDragStateChange: handleLayerDragStateChange,
    onOptimisticSelect,
    onSelectText,
    onMoveText,
    onLayerContextMenu: (layoutId, layerId, event) => {
      event.evt.preventDefault();
      if (selectIsCanvasSelectOnly(useArtworkEditorStore.getState())) return;
      const stage = stageRef.current;
      const pointer = stage?.getPointerPosition();
      const container = stage?.container();
      if (!stage || !pointer || !container) return;
      const rect = container.getBoundingClientRect();
      const clientX = rect.left + pointer.x;
      const clientY = rect.top + pointer.y;
      requestAnimationFrame(() =>
        window.dispatchEvent(
          new CustomEvent('artwork-layer-context-menu', {
            detail: { x: clientX, y: clientY, layoutId, layerId },
          }),
        ),
      );
    },
    onSelectBoard,
    onClickBoard,
    onDoubleClickBoard,
    onPlaceText,
    onMoveLayout,
    handleLayerEditStart: (id) => {
      if (selectSharedLayerPickLayoutId(useArtworkEditorStore.getState())) return;
      handleLayerEditStart(id);
    },
    handleLayerDragStart,
    handleDragCommit,
    setMeshEditFrameShift,
    setMeshEditFrameShiftImperative,
    meshEditFrameShift,
    suppressNextBoardClickRef,
    activeLayoutId,
    selectedLayerIds,
    optimisticSelectedLayerId,
    isMultiSelection,
    editingTextLayerId,
    caretIndex,
    selectionEnd,
    distortEditSize,
    zoom,
    selectedLayoutIds,
    multiSelectedLayersByLayout,
    rotateIcon,
    groupEditContext,
    isTextPlacementActive,
    computeLayerSnapInLayout,
  };

  const createDragHandlers = useMemo(() => makeCreateDragHandlers(ctxRef), []);
  const snapDragMoveFactory = useMemo(
    () => createSnapDragMoveFactory(computeLayerSnapInLayout),
    [computeLayerSnapInLayout],
  );

  const devicePixelRatio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  // Cap effective render scale (zoom × pixelRatio) at 1.5 to avoid rendering
  // oversized canvas buffers that cause lag when panning/zooming.
  const pixelRatio = Math.min(devicePixelRatio, 1.5 / Math.max(1, zoom));

  // Culling rect — quantized so panning inside a 64px cell does not re-render.
  // The imperative stage position subscribe above tracks pan every frame;
  // this rect only decides which boards to mount/unmount, tolerating cell lag.
  const viewportRect = useArtworkCullingRect(viewportSize);

  const activeLayoutBackground = useArtworkEditorStore(
    (s) => s.layoutItems.find((l) => l.id === activeLayoutId)?.background,
  );

  // Active mesh-warp layer for the handles overlay. Two stable-ref selectors
  // so useSyncExternalStore doesn't loop (a new object literal would break
  // snapshot caching).
  const activeMeshLayout = useArtworkEditorStore((s) => {
    if (!activeLayoutId) return null;
    return s.layoutItems.find((l) => l.id === activeLayoutId) ?? null;
  });
  const activeMeshLayer = useArtworkEditorStore((s) => {
    if (!activeLayoutId || selectIsCanvasSelectOnly(s)) return null;
    const layout = s.layoutItems.find((l) => l.id === activeLayoutId);
    if (!layout) return null;
    return (
      findActiveDistortLayer(layout, selectedLayerIds) ??
      findActiveWaveLayer(layout, selectedLayerIds) ??
      findActiveWrapLayer(layout, selectedLayerIds)
    );
  });

  return (
    <Stage
      ref={stageRef}
      width={viewportSize.width}
      height={viewportSize.height}
      pixelRatio={pixelRatio}
    >
      <Layer ref={boardLayerRef} name='artwork-boards'>
        {/* Render boards first, then canvas layout on top — ensures canvas
            layers always appear above board content. */}
        {[...layouts]
          .sort((a, b) => (a.isCanvas ? 1 : 0) - (b.isCanvas ? 1 : 0))
          .map((layout) =>
            !layout.hidden && isLayoutVisible(layout, viewportRect) ? (
              <ArtworkBoardGroup
                key={layout.id}
                layout={layout}
                isActiveBoard={layout.id === activeLayoutId}
                isSelectedBoard={isBoardSelectionHighlighted(
                  layout.id,
                  selectedLayoutIds,
                  selectedLayerIds,
                )}
                isTextPlacementActive={isTextPlacementActive}
                isMultiSelection={isMultiSelection}
                editingTextLayerId={layout.id === activeLayoutId ? editingTextLayerId : null}
                caretIndex={layout.id === activeLayoutId ? caretIndex : null}
                selectionEnd={layout.id === activeLayoutId ? selectionEnd : null}
                distortEditSize={layout.id === activeLayoutId ? distortEditSize : null}
                optimisticSelectedLayerId={optimisticSelectedLayerId}
                selectedLayerIds={selectedLayerIds}
                selectedLayoutIds={selectedLayoutIds}
                zoom={zoom}
                rotateIcon={rotateIcon}
                groupEditContext={groupEditContext}
                multiSelectedLayersForLayout={
                  multiSelectedLayersByLayout.get(layout.id) ?? EMPTY_ARRAY
                }
                onLayerDragStateChange={handleLayerDragStateChange}
                boardCallbacks={boardCallbacks}
                suppressNextBoardClickRef={suppressNextBoardClickRef}
                ctxRef={ctxRef}
                snapDragMoveFactory={snapDragMoveFactory}
                createDragHandlers={createDragHandlers}
              />
            ) : null,
          )}
      </Layer>
      {/* Skeleton upload trên layer riêng — không kéo theo redraw cả boards layer. */}
      <Layer name='artwork-upload-shimmer' listening={false}>
        <UploadShimmerOverlay />
      </Layer>
      <Layer name='artwork-smart-guides' listening={false}>
        <ArtworkSmartGuideLines
          guides={guides}
          spacingGuides={spacingGuides}
          zoom={zoom}
          background={activeLayoutBackground}
        />
      </Layer>
      <Layer ref={warpHandlesLayerRef} name='artwork-warp-handles' visible={!isDragging}>
        {activeMeshLayout && activeMeshLayer && activeMeshLayer.warp.type === 'distort' && (
          <DistortWarpHandlesOverlay
            layout={activeMeshLayout}
            layer={activeMeshLayer}
            isSelected
            isEditing={editingTextLayerId === activeMeshLayer.id}
            zoom={zoom}
            distortEditSize={distortEditSize}
          />
        )}
        {activeMeshLayout && activeMeshLayer && activeMeshLayer.warp.type === 'wave' && (
          <WaveWarpHandlesOverlay
            layout={activeMeshLayout}
            layer={activeMeshLayer}
            isSelected
            isEditing={editingTextLayerId === activeMeshLayer.id}
            zoom={zoom}
          />
        )}
        {activeMeshLayout && activeMeshLayer && activeMeshLayer.warp.type === 'wrap' && (
          <WrapWarpHandlesOverlay
            layout={activeMeshLayout}
            layer={activeMeshLayer}
            isSelected
            isEditing={editingTextLayerId === activeMeshLayer.id}
            zoom={zoom}
          />
        )}
      </Layer>
      <Layer ref={overlayLayerRef} name='artwork-drag-overlay' />
    </Stage>
  );
}

export default memo(ArtworkCanvasStage);
