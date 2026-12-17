import type { RefObject } from 'react';
import { Layer, Stage } from 'react-konva';
import type Konva from 'konva';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import type { GuideLine, SpacingGuide } from '@makeit-pod/core/shared/geometry/snap';
import { BackgroundNode } from '../nodes/BackgroundNode';
import { MockupImageNode } from '../nodes/MockupImageNode';
import { MockupInteractionLayer } from './MockupInteractionLayer';
import { PrintAreaLayerContent } from './PrintAreaLayerContent';
import type { PerspectiveHandleOverlayHandle } from '../overlays/PerspectiveHandleOverlay';
import { PixiPerspectiveOverlay } from '../overlays/PixiPerspectiveOverlay';
import type { SkewHandleOverlayHandle } from '../overlays/SkewHandleOverlay';

interface MockupStageViewportProps {
  stageBleedRef: RefObject<HTMLDivElement | null>;
  stageRef: RefObject<Konva.Stage | null>;
  skewOverlayRef: RefObject<SkewHandleOverlayHandle | null>;
  perspectiveOverlayRef: RefObject<PerspectiveHandleOverlayHandle | null>;
  width: number;
  height: number;
  stageWidth: number;
  stageHeight: number;
  scale: number;
  anchorPad: number;
  showCanvasLoading: boolean;
  backgroundImage: string | null;
  shouldRenderPrintAreas: boolean;
  printAreas: PrintAreaData[];
  selectedPrintArea: PrintAreaData | undefined;
  selectedNodeId: string | null;
  isSkewMode: boolean;
  isPerspectiveMode: boolean;
  isWarpMode: boolean;
  showSkewOverlay: boolean;
  showPerspectiveOverlay: boolean;
  showWarpOverlay: boolean;
  selectedPrintAreaHasSkew: boolean;
  transformLayoutKey: string;
  groupRotation: number;
  guides: GuideLine[];
  spacingGuides: SpacingGuide[];
  onStagePointerDown: (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onSelectMockupImage: () => void;
  onMockupImageReady: () => void;
  onMockupImageError: () => void;
  onMockupImageDragMove: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onMockupImageTransform: (e: Konva.KonvaEventObject<Event>) => void;
  onMockupImageDragEnd: (x: number, y: number) => void;
  onMockupImageTransformEnd: (attrs: {
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
  }) => void;
  onSelectPrintArea: (id: string, e?: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onPrintAreaDragEnd: (id: string, x: number, y: number) => void;
  onPrintAreaTransformEnd: (id: string, attrs: Partial<PrintAreaData>) => void;
  onPrintAreaDragMove: (id: string, node: Konva.Node) => void;
  onLiveToolbarSync: (id: string, node: Konva.Node) => void;
  onRefreshSkewOverlay: () => void;
  onRefreshPerspectiveOverlay: () => void;
}

export function MockupStageViewport({
  stageBleedRef,
  stageRef,
  skewOverlayRef,
  perspectiveOverlayRef,
  width,
  height,
  stageWidth,
  stageHeight,
  scale,
  anchorPad,
  showCanvasLoading,
  backgroundImage,
  shouldRenderPrintAreas,
  printAreas,
  selectedPrintArea,
  selectedNodeId,
  isSkewMode,
  isPerspectiveMode,
  isWarpMode,
  showSkewOverlay,
  showPerspectiveOverlay,
  showWarpOverlay,
  selectedPrintAreaHasSkew,
  transformLayoutKey,
  groupRotation,
  guides,
  spacingGuides,
  onStagePointerDown,
  onSelectMockupImage,
  onMockupImageReady,
  onMockupImageError,
  onMockupImageDragMove,
  onMockupImageTransform,
  onMockupImageDragEnd,
  onMockupImageTransformEnd,
  onSelectPrintArea,
  onPrintAreaDragEnd,
  onPrintAreaTransformEnd,
  onPrintAreaDragMove,
  onLiveToolbarSync,
  onRefreshSkewOverlay,
  onRefreshPerspectiveOverlay,
}: MockupStageViewportProps) {
  const layerOffset = anchorPad / scale;

  return (
    <div
      ref={stageBleedRef}
      style={{
        position: 'absolute',
        top: -anchorPad,
        left: -anchorPad,
        right: -anchorPad,
        bottom: -anchorPad,
        overflow: 'visible',
        pointerEvents: 'auto',
        visibility: showCanvasLoading ? 'hidden' : 'visible',
      }}
    >
      <Stage
        ref={stageRef}
        width={stageWidth}
        height={stageHeight}
        x={0}
        y={0}
        scaleX={scale}
        scaleY={scale}
        onMouseDown={onStagePointerDown}
        onTouchStart={onStagePointerDown}
      >
        <Layer
          name='main'
          x={layerOffset}
          y={layerOffset}
          clipX={0}
          clipY={0}
          clipWidth={width}
          clipHeight={height}
        >
          <BackgroundNode src={null} width={width} height={height} />
          <MockupImageNode
            src={backgroundImage}
            width={width}
            height={height}
            onSelect={onSelectMockupImage}
            onImageReady={onMockupImageReady}
            onImageError={onMockupImageError}
            onDragMove={onMockupImageDragMove}
            onTransform={onMockupImageTransform}
            onDragEnd={onMockupImageDragEnd}
            onTransformEnd={onMockupImageTransformEnd}
          />
          <PrintAreaLayerContent
            shouldRenderPrintAreas={shouldRenderPrintAreas}
            printAreas={printAreas}
            selectedPrintArea={selectedPrintArea}
            selectedNodeId={selectedNodeId}
            isSkewMode={isSkewMode}
            isPerspectiveMode={isPerspectiveMode}
            isWarpMode={isWarpMode}
            handleSelect={onSelectPrintArea}
            handleDragEnd={onPrintAreaDragEnd}
            handleTransformEnd={onPrintAreaTransformEnd}
            handlePrintAreaDragMove={onPrintAreaDragMove}
            scheduleLiveToolbarSync={onLiveToolbarSync}
            refreshSkewHandleOverlay={onRefreshSkewOverlay}
            refreshPerspectiveHandleOverlay={onRefreshPerspectiveOverlay}
          />
        </Layer>
        <MockupInteractionLayer
          anchorPad={layerOffset}
          selectedNodeId={selectedNodeId}
          selectedPrintArea={selectedPrintArea}
          stageRef={stageRef}
          skewOverlayRef={skewOverlayRef}
          perspectiveOverlayRef={perspectiveOverlayRef}
          isSkewMode={isSkewMode}
          isPerspectiveMode={isPerspectiveMode}
          isWarpMode={isWarpMode}
          showSkewOverlay={showSkewOverlay}
          showPerspectiveOverlay={showPerspectiveOverlay}
          showWarpOverlay={showWarpOverlay}
          selectedPrintAreaHasSkew={selectedPrintAreaHasSkew}
          transformLayoutKey={transformLayoutKey}
          groupRotation={groupRotation}
          guides={guides}
          spacingGuides={spacingGuides}
          scale={scale}
        />
      </Stage>
      <PixiPerspectiveOverlay
        hostRef={stageBleedRef}
        stageRef={stageRef}
        printAreaId={showPerspectiveOverlay ? (selectedPrintArea?.id ?? null) : null}
        visible={showPerspectiveOverlay}
      />
    </div>
  );
}
