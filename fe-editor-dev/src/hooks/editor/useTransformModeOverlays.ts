import { useCallback, useEffect, useLayoutEffect, useMemo, type RefObject } from 'react';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { EditMode } from '@/enums/global.enum';
import {
  selectIsPerspectiveEditMode,
  selectIsSkewEditMode,
  useMockupEditorStore,
} from '@/stores/mockup';
import type { SkewHandleOverlayHandle } from '@/components/mockup/editor/overlays/SkewHandleOverlay';
import type { PerspectiveHandleOverlayHandle } from '@/components/mockup/editor/overlays/PerspectiveHandleOverlay';

function isSkewableRectPrintArea(pa: PrintAreaData | undefined): pa is PrintAreaData {
  return pa != null && pa.shape !== 'polygon';
}

function printAreaHasNonZeroSkew(pa: PrintAreaData): boolean {
  return Math.abs(pa.skewX) > 0 || Math.abs(pa.skewY) > 0;
}

interface UseTransformModeOverlaysParams {
  selectedPrintArea: PrintAreaData | undefined;
  printAreasRendered: boolean;
  skewOverlayRef: RefObject<SkewHandleOverlayHandle | null>;
  perspectiveOverlayRef: RefObject<PerspectiveHandleOverlayHandle | null>;
}

export function useTransformModeOverlays({
  selectedPrintArea,
  printAreasRendered,
  skewOverlayRef,
  perspectiveOverlayRef,
}: UseTransformModeOverlaysParams) {
  const isSkewMode = useMockupEditorStore(selectIsSkewEditMode);
  const isPerspectiveMode = useMockupEditorStore(selectIsPerspectiveEditMode);
  const panelMode = useMockupEditorStore((s) => s.rightPanelMode);
  const isWarpMode = panelMode === EditMode.WARP;

  useEffect(() => {
    if (!isPerspectiveMode) {
      useMockupEditorStore.getState().setPerspectiveLiveCorners(null);
    }
  }, [isPerspectiveMode]);

  const selectedPaCanUseSkewTools = isSkewableRectPrintArea(selectedPrintArea);
  const showSkewOverlay = printAreasRendered && isSkewMode && selectedPaCanUseSkewTools;
  const selectedPrintAreaHasSkew =
    !isSkewMode && selectedPaCanUseSkewTools && printAreaHasNonZeroSkew(selectedPrintArea);
  const showPerspectiveOverlay = printAreasRendered && isPerspectiveMode && !!selectedPrintArea;
  const showWarpOverlay = printAreasRendered && isWarpMode && !!selectedPrintArea;

  const refreshSkewHandleOverlay = useCallback(() => {
    skewOverlayRef.current?.refresh();
  }, [skewOverlayRef]);

  const refreshPerspectiveHandleOverlay = useCallback(() => {
    perspectiveOverlayRef.current?.refresh();
  }, [perspectiveOverlayRef]);

  useLayoutEffect(() => {
    if (!showSkewOverlay) return;
    const id = requestAnimationFrame(() => skewOverlayRef.current?.refresh());
    return () => cancelAnimationFrame(id);
  }, [showSkewOverlay, skewOverlayRef]);

  useLayoutEffect(() => {
    if (!showPerspectiveOverlay) return;
    const id = requestAnimationFrame(() => perspectiveOverlayRef.current?.refresh());
    return () => cancelAnimationFrame(id);
  }, [showPerspectiveOverlay, perspectiveOverlayRef]);

  const perspectiveLayoutKey = useMemo(
    () =>
      selectedPrintArea
        ? [
            selectedPrintArea.perspective?.xRotate ?? 0,
            selectedPrintArea.perspective?.yRotate ?? 0,
            selectedPrintArea.perspective?.zRotate ?? 0,
            selectedPrintArea.perspective?.fov ?? 0,
            selectedPrintArea.width,
            selectedPrintArea.height,
            selectedPrintArea.left,
            selectedPrintArea.top,
            selectedPrintArea.perspective?.cornerDelta
              ?.map((corner) => `${corner.x},${corner.y}`)
              .join('|') ?? 'no-corner-delta',
          ].join('|')
        : '',
    [selectedPrintArea],
  );

  useLayoutEffect(() => {
    if (!showPerspectiveOverlay || !perspectiveLayoutKey) return;
    const id = requestAnimationFrame(() => perspectiveOverlayRef.current?.refresh());
    return () => cancelAnimationFrame(id);
  }, [perspectiveLayoutKey, showPerspectiveOverlay, perspectiveOverlayRef]);

  return {
    isSkewMode,
    isPerspectiveMode,
    isWarpMode,
    showSkewOverlay,
    showPerspectiveOverlay,
    showWarpOverlay,
    selectedPrintAreaHasSkew,
    refreshSkewHandleOverlay,
    refreshPerspectiveHandleOverlay,
  };
}
