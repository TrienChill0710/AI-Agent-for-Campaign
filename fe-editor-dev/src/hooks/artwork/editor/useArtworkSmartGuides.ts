'use client';

import { useCallback, useMemo } from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { InsertionRect } from '@makeit-pod/core/artwork/insertion/insertionSizing';
import {
  computeAlignmentSnap,
  computeLayerSnap,
  type GuideLine,
  type SpacingGuide,
} from '@makeit-pod/core/shared/geometry/snap';
import {
  EMPTY_GUIDES,
  EMPTY_SPACING,
  snapThresholdsForZoom,
  useSnapGuideState,
} from '@/hooks/editor/useSnapGuideState';

const DROP_SNAP_ID = '__drop-placement__';

function snapThresholdsFromCamera(): { threshold: number; releaseThreshold: number } {
  return snapThresholdsForZoom(useArtworkEditorStore.getState().camera.zoom);
}

export interface ArtworkSmartGuidesApi {
  guides: GuideLine[];
  spacingGuides: SpacingGuide[];
  computeLayoutSnap: (
    layout: ArtworkLayoutItem,
    x: number,
    y: number,
    allLayouts: readonly ArtworkLayoutItem[],
    enabled?: boolean,
  ) => { x: number; y: number };
  computeLayerSnapInLayout: (
    layer: SelectableArtworkLayer,
    x: number,
    y: number,
    layout: ArtworkLayoutItem,
    allLayersInLayout: readonly SelectableArtworkLayer[],
    enabled?: boolean,
    dragFrame?: { x: number; y: number; width: number; height: number },
  ) => { x: number; y: number; snapped: boolean };
  computeDropSnapInLayout: (
    placement: InsertionRect,
    layout: ArtworkLayoutItem,
    allLayersInLayout: readonly SelectableArtworkLayer[],
  ) => { x: number; y: number };
  clearGuides: () => void;
}

export function useArtworkSmartGuides(): ArtworkSmartGuidesApi {
  const { guides, spacingGuides, altKeyRef, heldRef, finishSnapTick, clearGuides } =
    useSnapGuideState();

  const computeLayoutSnap = useCallback(
    (
      layout: ArtworkLayoutItem,
      x: number,
      y: number,
      allLayouts: readonly ArtworkLayoutItem[],
      enabled = true,
    ): { x: number; y: number } => {
      if (!enabled || altKeyRef.current) {
        finishSnapTick({ x, y, guides: EMPTY_GUIDES, spacingGuides: EMPTY_SPACING });
        return { x, y };
      }

      const result = computeAlignmentSnap({
        dragId: layout.id,
        dragX: x,
        dragY: y,
        dragWidth: layout.width,
        dragHeight: layout.height,
        others: allLayouts as ArtworkLayoutItem[],
        ...snapThresholdsFromCamera(),
        held: heldRef.current,
      });

      finishSnapTick(result);
      return { x: result.x, y: result.y };
    },
    [altKeyRef, heldRef, finishSnapTick],
  );

  const computeLayerSnapInLayout = useCallback(
    (
      layer: SelectableArtworkLayer,
      x: number,
      y: number,
      layout: ArtworkLayoutItem,
      allLayersInLayout: readonly SelectableArtworkLayer[],
      enabled = true,
      dragFrame?: { x: number; y: number; width: number; height: number },
    ): { x: number; y: number; snapped: boolean } => {
      if (!enabled || altKeyRef.current) {
        finishSnapTick({ x, y, guides: EMPTY_GUIDES, spacingGuides: EMPTY_SPACING });
        return { x, y, snapped: false };
      }

      const result = computeLayerSnap({
        dragId: layer.id,
        dragX: x,
        dragY: y,
        dragWidth: layer.width,
        dragHeight: layer.height,
        layout,
        layers: allLayersInLayout as SelectableArtworkLayer[],
        ...snapThresholdsFromCamera(),
        held: heldRef.current,
        dragFrame,
      });

      finishSnapTick(result);
      return { x: result.x, y: result.y, snapped: result.guides.length > 0 };
    },
    [altKeyRef, heldRef, finishSnapTick],
  );

  const computeDropSnapInLayout = useCallback(
    (
      placement: InsertionRect,
      layout: ArtworkLayoutItem,
      allLayersInLayout: readonly SelectableArtworkLayer[],
    ): { x: number; y: number } => {
      if (altKeyRef.current) {
        finishSnapTick({
          x: placement.x,
          y: placement.y,
          guides: EMPTY_GUIDES,
          spacingGuides: EMPTY_SPACING,
        });
        return { x: placement.x, y: placement.y };
      }

      const result = computeLayerSnap({
        dragId: DROP_SNAP_ID,
        dragX: placement.x,
        dragY: placement.y,
        dragWidth: placement.width,
        dragHeight: placement.height,
        layout,
        layers: allLayersInLayout as SelectableArtworkLayer[],
        ...snapThresholdsFromCamera(),
        held: heldRef.current,
      });

      finishSnapTick(result);
      return { x: result.x, y: result.y };
    },
    [altKeyRef, heldRef, finishSnapTick],
  );

  return useMemo(
    () => ({
      guides,
      spacingGuides,
      computeLayoutSnap,
      computeLayerSnapInLayout,
      computeDropSnapInLayout,
      clearGuides,
    }),
    [
      guides,
      spacingGuides,
      computeLayoutSnap,
      computeLayerSnapInLayout,
      computeDropSnapInLayout,
      clearGuides,
    ],
  );
}
