import { Layer } from 'react-konva';
import type Konva from 'konva';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import type { GuideLine, SpacingGuide } from '@makeit-pod/core/shared/geometry/snap';
import { ArtworkSmartGuideLines } from '@/components/artwork/editor/canvas/ArtworkSmartGuideLines';
import {
  PerspectiveHandleOverlay,
  type PerspectiveHandleOverlayHandle,
} from '../overlays/PerspectiveHandleOverlay';
import { PrintAreaHoverOutline } from '../overlays/PrintAreaHoverOutline';
import { PrintAreaWarpOverlay } from '../overlays/PrintAreaWarpOverlay';
import { SkewHandleOverlay, type SkewHandleOverlayHandle } from '../overlays/SkewHandleOverlay';
import { TransformerManager } from '../overlays/TransformerManager';

interface MockupInteractionLayerProps {
  anchorPad: number;
  selectedNodeId: string | null;
  selectedPrintArea: PrintAreaData | undefined;
  stageRef: React.RefObject<Konva.Stage | null>;
  skewOverlayRef: React.RefObject<SkewHandleOverlayHandle | null>;
  perspectiveOverlayRef: React.RefObject<PerspectiveHandleOverlayHandle | null>;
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
  scale: number;
}

export function MockupInteractionLayer({
  anchorPad,
  selectedNodeId,
  selectedPrintArea,
  stageRef,
  skewOverlayRef,
  perspectiveOverlayRef,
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
  scale,
}: MockupInteractionLayerProps) {
  return (
    <Layer name='ui' x={anchorPad} y={anchorPad}>
      <PrintAreaHoverOutline />
      <TransformerManager
        selectedId={selectedNodeId}
        stageRef={stageRef}
        isLocked={selectedPrintArea?.locked}
        resizeEnabled={!isSkewMode && !isPerspectiveMode && !isWarpMode}
        rotateEnabled={!isSkewMode && !isPerspectiveMode && !isWarpMode}
        hideVisuals={showSkewOverlay || showPerspectiveOverlay || showWarpOverlay}
        overlayResize={
          selectedPrintAreaHasSkew ||
          (!!selectedPrintArea && selectedPrintArea.shape !== 'polygon' && !selectedPrintArea.warp)
        }
        transformLayoutKey={transformLayoutKey}
        groupRotation={groupRotation}
      />
      {showSkewOverlay && selectedPrintArea && (
        <SkewHandleOverlay ref={skewOverlayRef} printArea={selectedPrintArea} stageRef={stageRef} />
      )}
      {showPerspectiveOverlay && selectedPrintArea && (
        <PerspectiveHandleOverlay
          ref={perspectiveOverlayRef}
          printArea={selectedPrintArea}
          stageRef={stageRef}
        />
      )}
      {showWarpOverlay && selectedPrintArea && <PrintAreaWarpOverlay />}
      <ArtworkSmartGuideLines guides={guides} spacingGuides={spacingGuides} zoom={scale} />
    </Layer>
  );
}
