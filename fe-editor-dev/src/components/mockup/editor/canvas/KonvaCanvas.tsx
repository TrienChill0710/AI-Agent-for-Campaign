'use client';

import { useRef } from 'react';
import type Konva from 'konva';
import { useMockupImageTransforms } from '@/hooks/mockup/useMockupImageTransforms';
import { useMockupEditorStore, usePrintAreas } from '@/stores/mockup';
import { useKonvaPropertySync } from '@/hooks/editor/useKonvaPropertySync';
import { useKonvaSkewSync } from '@/hooks/editor/useKonvaSkewSync';
import { useMockupCanvasReady } from '@/hooks/editor/useMockupCanvasReady';
import type { SkewHandleOverlayHandle } from '../overlays/SkewHandleOverlay';
import type { PerspectiveHandleOverlayHandle } from '../overlays/PerspectiveHandleOverlay';
import { useSmartGuides } from '@/hooks/editor/useSmartGuides';
import { useCanvasViewport } from '@/hooks/editor/useCanvasViewport';
import { useCanvasSelection } from '@/hooks/editor/useCanvasSelection';
import { useCanvasContextMenu } from '@/hooks/editor/useCanvasContextMenu';
import { useGroupFrameRotation } from '@/hooks/editor/useGroupFrameRotation';
import { useHideToolbarDuringTransform } from '@/hooks/editor/useHideToolbarDuringTransform';
import { useLiveToolbarSync } from '@/hooks/editor/useLiveToolbarSync';
import { useCanvasStoreBridge } from '@/hooks/editor/useCanvasStoreBridge';
import { useMockupImageInteractions } from '@/hooks/editor/useMockupImageInteractions';
import { usePrintAreaInteractions } from '@/hooks/editor/usePrintAreaInteractions';
import { useTransformModeOverlays } from '@/hooks/editor/useTransformModeOverlays';
import { usePrintAreaTransformLayoutKey } from '@/hooks/editor/usePrintAreaTransformLayoutKey';
import { MockupCanvasContextMenu } from './MockupCanvasContextMenu';
import { CanvasLoadingOverlay } from './CanvasLoadingOverlay';
import { FloatingCanvasToolbar } from '../FloatingCanvasToolbar';
import { MockupStageViewport } from './MockupStageViewport';

interface KonvaCanvasProps {
  /** URL of the mockup background image */
  backgroundImage: string | null;
  /** Logical scene width — the coordinate space for all children (default: 800) */
  width?: number;
  /** Logical scene height — the coordinate space for all children (default: 800) */
  height?: number;
}

/**
 * Main Konva canvas component for the Mockup Editor.
 *
 * Layer structure (bottom → top):
 *   1. **background** — Mockup background image (non-interactive)
 *   2. **main**       — PrintAreaNodes + ArtworkNodes (Phase 1)
 *   3. **ui**         — Transformer, polygon drawing guides, selection overlays (Phase 1)
 *
 * Responsive resizing:
 *   - The container fills its parent via `width: 100%` and locks aspect ratio.
 *   - A ResizeObserver measures the actual container size.
 *   - The Stage fits inside the container using uniform scale, keeping the
 *     logical scene coordinate space (`width` × `height`) unchanged.
 */
export const KonvaCanvas = ({ backgroundImage, width = 800, height = 800 }: KonvaCanvasProps) => {
  const stageRef = useRef<Konva.Stage>(null);
  const { containerRef, stageBleedRef, containerSize, scale, anchorPad, stageWidth, stageHeight } =
    useCanvasViewport({ width, height });
  const skewOverlayRef = useRef<SkewHandleOverlayHandle>(null);
  const perspectiveOverlayRef = useRef<PerspectiveHandleOverlayHandle>(null);

  const printAreas = usePrintAreas();
  const {
    selectedNodeId,
    selectedPrintAreaIds,
    selectedLayerType,
    handleSelect,
    handleSelectMockupImage,
    handleStagePointerDown,
  } = useCanvasSelection();
  const setPrintAreas = useMockupEditorStore((s) => s.setPrintAreas);
  const addPrintArea = useMockupEditorStore((s) => s.addPrintArea);
  const triggerAddPrintArea = useMockupEditorStore((s) => s.triggerAddPrintArea);
  const pendingConfig = useMockupEditorStore((s) => s.pendingPrintAreaConfig);

  // Bridge PrintAreaPropertiesPanel store signals → allPrintAreas for Konva
  // (also handles selection sync: populates printAreaTransform when PA is selected)
  const { skipNextTransformSync } = useKonvaPropertySync({
    canvasWidth: width,
    canvasHeight: height,
  });

  useKonvaSkewSync();

  useMockupImageTransforms();

  const {
    guides: smartGuides,
    spacingGuides,
    computeSnap,
    clearGuides,
  } = useSmartGuides(width, height, scale);

  useCanvasStoreBridge({ width, height, stageRef });

  const selectedPrintArea = printAreas.find((pa) => pa.id === selectedNodeId);
  const groupRotation = useGroupFrameRotation(printAreas, selectedPrintAreaIds);
  const { toolbarRef, toolbarStyle, scheduleLiveToolbarSync } = useLiveToolbarSync({
    containerRef,
    scale,
    containerHeight: containerSize.height,
    printAreas,
    selectedLayerType,
    selectedPrintArea,
    selectedPrintAreaIds,
    groupRotation,
  });

  const {
    showCanvasLoading,
    shouldRenderPrintAreas,
    handleMockupImageReady,
    handleMockupImageError,
  } = useMockupCanvasReady(backgroundImage);

  const {
    isSkewMode,
    isPerspectiveMode,
    isWarpMode,
    showSkewOverlay,
    showPerspectiveOverlay,
    showWarpOverlay,
    selectedPrintAreaHasSkew,
    refreshSkewHandleOverlay,
    refreshPerspectiveHandleOverlay,
  } = useTransformModeOverlays({
    selectedPrintArea,
    printAreasRendered: shouldRenderPrintAreas,
    skewOverlayRef,
    perspectiveOverlayRef,
  });

  const { handleDragEnd, handleTransformEnd, handlePrintAreaDragMove } = usePrintAreaInteractions({
    width,
    height,
    printAreas,
    setPrintAreas,
    addPrintArea,
    triggerAddPrintArea,
    pendingConfig,
    skipNextTransformSync,
    clearGuides,
    computeSnap,
    scheduleLiveToolbarSync,
  });

  const {
    handleMockupImageDragMove,
    handleMockupImageTransform,
    handleMockupImageDragEnd,
    handleMockupImageTransformEnd,
  } = useMockupImageInteractions({
    width,
    height,
    selectedLayerType,
    scheduleLiveToolbarSync,
  });

  const printAreaTransformLayoutKey = usePrintAreaTransformLayoutKey({
    printAreas,
    selectedPrintArea,
    selectedPrintAreaIds,
  });

  useHideToolbarDuringTransform({
    stageRef,
    toolbarRef,
    nodeId: selectedNodeId,
    layoutKey: printAreaTransformLayoutKey,
  });

  // ─── Right-click Context Menu ────────────────────────────────────────────────
  const { contextMenuPos, setContextMenuPos, contextMenuState, handleContextMenu } =
    useCanvasContextMenu({ selectedNodeId, printAreas });

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        aspectRatio: `${width} / ${height}`,
        position: 'relative',
      }}
      onContextMenu={handleContextMenu}
    >
      <CanvasLoadingOverlay visible={showCanvasLoading} />

      <MockupStageViewport
        stageBleedRef={stageBleedRef}
        stageRef={stageRef}
        skewOverlayRef={skewOverlayRef}
        perspectiveOverlayRef={perspectiveOverlayRef}
        width={width}
        height={height}
        stageWidth={stageWidth}
        stageHeight={stageHeight}
        scale={scale}
        anchorPad={anchorPad}
        showCanvasLoading={showCanvasLoading}
        backgroundImage={backgroundImage}
        shouldRenderPrintAreas={shouldRenderPrintAreas}
        printAreas={printAreas}
        selectedPrintArea={selectedPrintArea}
        selectedNodeId={selectedNodeId}
        isSkewMode={isSkewMode}
        isPerspectiveMode={isPerspectiveMode}
        isWarpMode={isWarpMode}
        showSkewOverlay={showSkewOverlay}
        showPerspectiveOverlay={showPerspectiveOverlay}
        showWarpOverlay={showWarpOverlay}
        selectedPrintAreaHasSkew={selectedPrintAreaHasSkew}
        transformLayoutKey={printAreaTransformLayoutKey}
        groupRotation={groupRotation}
        guides={smartGuides}
        spacingGuides={spacingGuides}
        onStagePointerDown={handleStagePointerDown}
        onSelectMockupImage={handleSelectMockupImage}
        onMockupImageReady={handleMockupImageReady}
        onMockupImageError={handleMockupImageError}
        onMockupImageDragMove={handleMockupImageDragMove}
        onMockupImageTransform={handleMockupImageTransform}
        onMockupImageDragEnd={handleMockupImageDragEnd}
        onMockupImageTransformEnd={handleMockupImageTransformEnd}
        onSelectPrintArea={handleSelect}
        onPrintAreaDragEnd={handleDragEnd}
        onPrintAreaTransformEnd={handleTransformEnd}
        onPrintAreaDragMove={handlePrintAreaDragMove}
        onLiveToolbarSync={scheduleLiveToolbarSync}
        onRefreshSkewOverlay={refreshSkewHandleOverlay}
        onRefreshPerspectiveOverlay={refreshPerspectiveHandleOverlay}
      />

      <FloatingCanvasToolbar
        toolbarRef={toolbarRef}
        toolbarStyle={toolbarStyle}
        isSkewMode={isSkewMode}
        isPerspectiveMode={isPerspectiveMode}
        isWarpMode={isWarpMode}
      />
      <MockupCanvasContextMenu
        position={contextMenuPos}
        onClose={() => setContextMenuPos(null)}
        isTopLayer={contextMenuState.isTopLayer}
        isBottomLayer={contextMenuState.isBottomLayer}
        isVisible={contextMenuState.isVisible}
        isLocked={contextMenuState.isLocked}
      />
    </div>
  );
};

export default KonvaCanvas;
