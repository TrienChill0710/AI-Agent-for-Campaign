import { useCallback, useEffect } from 'react';
import type Konva from 'konva';
import { useMockupEditorStore } from '@/stores/mockup';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { createDefaultPrintArea } from '@/types/editor.types';
import { generateId } from '@makeit-pod/core/shared/id';
import { normalizeRotationDeg } from '@makeit-pod/core/shared/geometry/normalizeRotationDeg';
import {
  DEFAULT_PRINT_AREA_HEIGHT,
  DEFAULT_PRINT_AREA_WIDTH,
  PRINT_AREA_OFFSET_X,
  PRINT_AREA_OFFSET_Y,
  PRINT_AREAS_PER_ROW,
} from '@makeit-pod/core/mockup/model/defaults';
import { checkOutOfView } from './useOutOfViewToast';
import { scaleWarpDataToSize } from '@makeit-pod/core/mockup/warp/scaleWarpDataToSize';

interface UsePrintAreaInteractionsParams {
  width: number;
  height: number;
  printAreas: PrintAreaData[];
  setPrintAreas: (updater: (prev: PrintAreaData[]) => PrintAreaData[]) => void;
  addPrintArea: (printArea: PrintAreaData) => void;
  triggerAddPrintArea: boolean;
  pendingConfig: { width?: number; height?: number };
  skipNextTransformSync: () => void;
  clearGuides: () => void;
  computeSnap: (
    node: Konva.Node,
    id: string,
    printAreas: PrintAreaData[],
  ) => { x: number; y: number };
  scheduleLiveToolbarSync: (id: string, node: Konva.Node) => void;
}

export function usePrintAreaInteractions({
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
}: UsePrintAreaInteractionsParams) {
  useEffect(() => {
    if (!triggerAddPrintArea) return;

    const configWidth = pendingConfig.width || DEFAULT_PRINT_AREA_WIDTH;
    const configHeight = pendingConfig.height || DEFAULT_PRINT_AREA_HEIGHT;
    const maxWidth = width * 0.9;
    const maxHeight = height * 0.9;
    const aspectRatio = configWidth / configHeight;

    let paWidth: number;
    let paHeight: number;

    if (aspectRatio >= 1) {
      paWidth = Math.min(configWidth, maxWidth);
      paHeight = paWidth / aspectRatio;
      if (paHeight > maxHeight) {
        paHeight = maxHeight;
        paWidth = paHeight * aspectRatio;
      }
    } else {
      paHeight = Math.min(configHeight, maxHeight);
      paWidth = paHeight * aspectRatio;
      if (paWidth > maxWidth) {
        paWidth = maxWidth;
        paHeight = paWidth / aspectRatio;
      }
    }

    paWidth = Math.round(paWidth);
    paHeight = Math.round(paHeight);

    const currentCount = printAreas.length;
    const offsetX = (currentCount % PRINT_AREAS_PER_ROW) * PRINT_AREA_OFFSET_X;
    const offsetY = Math.floor(currentCount / PRINT_AREAS_PER_ROW) * PRINT_AREA_OFFSET_Y;

    const id = `pa_${generateId()}`;
    const newPrintArea = createDefaultPrintArea(id, width, height, {
      name: `Print Area ${currentCount + 1}`,
      left: (width - paWidth) / 2 + offsetX,
      top: (height - paHeight) / 2 + offsetY,
      width: paWidth,
      height: paHeight,
    });

    addPrintArea(newPrintArea);
  }, [triggerAddPrintArea, pendingConfig, width, height, addPrintArea, printAreas.length]);

  const handleDragEnd = useCallback(
    (id: string, x: number, y: number) => {
      setPrintAreas((prev) => prev.map((pa) => (pa.id === id ? { ...pa, left: x, top: y } : pa)));
      clearGuides();
      queueMicrotask(() => checkOutOfView(width, height));
    },
    [setPrintAreas, width, height, clearGuides],
  );

  const handleSmartGuideDragMove = useCallback(
    (id: string, node: Konva.Node) => {
      const snapped = computeSnap(node, id, printAreas);
      node.x(snapped.x);
      node.y(snapped.y);
    },
    [computeSnap, printAreas],
  );

  const handleTransformEnd = useCallback(
    (id: string, attrs: Partial<PrintAreaData>) => {
      const attrsNorm =
        attrs.rotation != null
          ? { ...attrs, rotation: normalizeRotationDeg(attrs.rotation) }
          : attrs;
      setPrintAreas((prev) =>
        prev.map((pa) => {
          if (pa.id !== id) return pa;

          const nextWidth = attrsNorm.width ?? pa.width;
          const nextHeight = attrsNorm.height ?? pa.height;

          if (!pa.warp || (nextWidth === pa.width && nextHeight === pa.height)) {
            return { ...pa, ...attrsNorm };
          }

          return {
            ...pa,
            ...attrsNorm,
            warp: scaleWarpDataToSize(pa.warp, nextWidth, nextHeight, pa.width, pa.height),
          };
        }),
      );
      queueMicrotask(() => checkOutOfView(width, height));

      if (id === useMockupEditorStore.getState().selectedPrintAreaId) {
        skipNextTransformSync();
        useMockupEditorStore.setState((s) => ({
          printAreaTransform: {
            ...s.printAreaTransform,
            ...(attrsNorm.rotation != null ? { rotation: attrsNorm.rotation } : {}),
          },
        }));
      }
    },
    [setPrintAreas, skipNextTransformSync, width, height],
  );

  const handlePrintAreaDragMove = useCallback(
    (id: string, node: Konva.Node) => {
      handleSmartGuideDragMove(id, node);
      scheduleLiveToolbarSync(id, node);
    },
    [handleSmartGuideDragMove, scheduleLiveToolbarSync],
  );

  return { handleDragEnd, handleTransformEnd, handlePrintAreaDragMove };
}
