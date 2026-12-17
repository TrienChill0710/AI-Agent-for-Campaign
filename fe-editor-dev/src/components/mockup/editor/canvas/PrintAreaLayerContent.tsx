import type Konva from 'konva';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { PrintAreaNode } from '../nodes/PrintAreaNode';
import { PrintAreaSkewNode } from '../nodes/PrintAreaSkewNode';
import { PrintAreaPerspectiveNode } from '../nodes/PrintAreaPerspectiveNode';
import { PrintAreaWarpNode } from '../nodes/PrintAreaWarpNode';

interface PrintAreaLayerContentProps {
  shouldRenderPrintAreas: boolean;
  printAreas: PrintAreaData[];
  selectedPrintArea: PrintAreaData | undefined;
  selectedNodeId: string | null;
  isSkewMode: boolean;
  isPerspectiveMode: boolean;
  isWarpMode: boolean;
  handleSelect: (id: string, e?: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  handleDragEnd: (id: string, x: number, y: number) => void;
  handleTransformEnd: (id: string, attrs: Partial<PrintAreaData>) => void;
  handlePrintAreaDragMove: (id: string, node: Konva.Node) => void;
  scheduleLiveToolbarSync: (id: string, node: Konva.Node) => void;
  refreshSkewHandleOverlay: () => void;
  refreshPerspectiveHandleOverlay: () => void;
}

export function PrintAreaLayerContent({
  shouldRenderPrintAreas,
  printAreas,
  selectedPrintArea,
  selectedNodeId,
  isSkewMode,
  isPerspectiveMode,
  isWarpMode,
  handleSelect,
  handleDragEnd,
  handleTransformEnd,
  handlePrintAreaDragMove,
  scheduleLiveToolbarSync,
  refreshSkewHandleOverlay,
  refreshPerspectiveHandleOverlay,
}: PrintAreaLayerContentProps) {
  if (!shouldRenderPrintAreas) return null;

  return (
    <>
      {printAreas.map((pa) => {
        const activePrintAreaId = selectedPrintArea?.id ?? selectedNodeId;
        const isReadOnlyInTransformMode =
          (isSkewMode || isPerspectiveMode || isWarpMode) && pa.id !== activePrintAreaId;

        const useSkewNode = isSkewMode && pa.id === activePrintAreaId && pa.shape !== 'polygon';
        const usePerspectiveNode = isPerspectiveMode && pa.id === activePrintAreaId;
        const useWarpNode = isWarpMode && pa.id === activePrintAreaId;
        const usePersistedWarpNode = !useWarpNode && !!pa.warp;

        if (useSkewNode) {
          return (
            <PrintAreaSkewNode
              key={pa.id}
              data={pa}
              forceLocked={isReadOnlyInTransformMode}
              onSelect={handleSelect}
              onDragEnd={handleDragEnd}
              onTransformEnd={handleTransformEnd}
              onAfterRectContentSync={refreshSkewHandleOverlay}
            />
          );
        }

        if (usePerspectiveNode) {
          return (
            <PrintAreaPerspectiveNode
              key={pa.id}
              data={pa}
              forceLocked={isReadOnlyInTransformMode}
              onSelect={handleSelect}
              onDragEnd={handleDragEnd}
              onAfterRectSync={refreshPerspectiveHandleOverlay}
              showWarpedImage={false}
            />
          );
        }

        if (useWarpNode) {
          return <PrintAreaWarpNode key={pa.id} />;
        }

        if (usePersistedWarpNode) {
          return (
            <PrintAreaWarpNode
              key={pa.id}
              data={pa}
              forceLocked={isReadOnlyInTransformMode}
              warpData={pa.warp}
              onSelect={handleSelect}
              onDragEnd={handleDragEnd}
              onTransformEnd={handleTransformEnd}
              onDragMove={handlePrintAreaDragMove}
              onTransform={scheduleLiveToolbarSync}
            />
          );
        }

        return (
          <PrintAreaNode
            key={pa.id}
            data={pa}
            forceLocked={isReadOnlyInTransformMode}
            onSelect={handleSelect}
            onDragEnd={handleDragEnd}
            onTransformEnd={handleTransformEnd}
            onDragMove={handlePrintAreaDragMove}
            onTransform={scheduleLiveToolbarSync}
          />
        );
      })}
    </>
  );
}
