'use client';

import type React from 'react';
import { useCallback, useEffect, useRef } from 'react';
import type { ArtworkLayoutCamera, ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { isUnknownKindLayer } from '@makeit-pod/core/artwork/model/layoutPredicates';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  ARTWORK_MAX_ZOOM,
  ARTWORK_MIN_ZOOM,
  ARTWORK_ZOOM_BASE_100,
} from '@/constants/artworkEditor.constants';
import { getArtworkLayersVisualContentBounds } from '@makeit-pod/core/artwork/queries/selectionBounds';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';
import { artworkTextWarps } from '@/lib/artwork/layerSet';
type UseArtworkCanvasToolbarOptions = {
  layoutItems: ArtworkLayoutItem[];
  setCamera: (
    next: ArtworkLayoutCamera | ((prev: ArtworkLayoutCamera) => ArtworkLayoutCamera),
  ) => void;
  viewportRef: React.RefObject<HTMLDivElement | null>;
  /** Boards selected on the canvas; used by zoom-to-selection. */
  selectedLayoutIds?: string[];
  /** Selected layers resolved by their layout; used by zoom-to-selection. */
  selectedByLayout?: Map<string, SelectableArtworkLayer[]>;
  minZoom?: number;
  maxZoom?: number;
};

type ArtworkToolbarZoomState = {
  zoomPercent: number;
  handleZoomChange: (nextZoomPercent: number) => void;
  handleZoomToFit: () => void;
  handleZoomToSelection: () => void;
};

const FIT_PADDING = 160; // px of padding to apply when zooming to fit layouts

export function useArtworkCanvasToolbar({
  layoutItems,
  setCamera,
  viewportRef,
  selectedLayoutIds = [],
  selectedByLayout,
  minZoom = ARTWORK_MIN_ZOOM,
  maxZoom = ARTWORK_MAX_ZOOM,
}: UseArtworkCanvasToolbarOptions): ArtworkToolbarZoomState {
  const zoomPercent = useArtworkEditorStore((s) =>
    Math.round((s.camera.zoom / ARTWORK_ZOOM_BASE_100) * 100),
  );

  const handleZoomChange = useCallback(
    (nextZoomPercent: number) => {
      const viewport = viewportRef.current;
      if (!viewport) return;

      const bounds = viewport.getBoundingClientRect();
      const centerX = bounds.width / 2;
      const centerY = bounds.height / 2;
      const cam = useArtworkEditorStore.getState().camera;
      const worldX = (centerX - cam.x) / cam.zoom;
      const worldY = (centerY - cam.y) / cam.zoom;
      const nextZoom = Math.max(
        minZoom,
        Math.min(maxZoom, (nextZoomPercent / 100) * ARTWORK_ZOOM_BASE_100),
      );

      setCamera({
        x: centerX - worldX * nextZoom,
        y: centerY - worldY * nextZoom,
        zoom: nextZoom,
      });
    },
    [maxZoom, minZoom, setCamera, viewportRef],
  );

  // Shared camera math: compute the zoom that fits `rects` inside the viewport
  // (with `FIT_PADDING` on every side) and center the camera on their bbox.
  const fitCameraToRects = useCallback(
    (rects: Array<{ x: number; y: number; width: number; height: number }>) => {
      const viewport = viewportRef.current;
      if (!viewport || rects.length === 0) return;

      const minX = Math.min(...rects.map((rect) => rect.x));
      const minY = Math.min(...rects.map((rect) => rect.y));
      const maxX = Math.max(...rects.map((rect) => rect.x + rect.width));
      const maxY = Math.max(...rects.map((rect) => rect.y + rect.height));

      const bounds = viewport.getBoundingClientRect();
      const availableWidth = Math.max(bounds.width - FIT_PADDING * 2, 1);
      const availableHeight = Math.max(bounds.height - FIT_PADDING * 2, 1);
      const nextZoom = Math.max(
        minZoom,
        Math.min(
          maxZoom,
          Math.min(
            availableWidth / Math.max(maxX - minX, 1),
            availableHeight / Math.max(maxY - minY, 1),
          ),
        ),
      );

      setCamera({
        x: bounds.width / 2 - (minX + (maxX - minX) / 2) * nextZoom,
        y: bounds.height / 2 - (minY + (maxY - minY) / 2) * nextZoom,
        zoom: nextZoom,
      });
    },
    [maxZoom, minZoom, setCamera, viewportRef],
  );

  const handleZoomToFit = useCallback(() => {
    if (layoutItems.length === 0) return;

    // Fit boards AND free-floating canvas layers. The virtual canvas has no
    // meaningful rect (a persisted one is 1x1 at the origin), so only its
    // layers' bounds are counted — otherwise a floating layer placed outside
    // any board is out of the frame after reload (looks "hidden"), and the
    // canvas's own origin point drags the fit bbox away from the content.
    const rects: Array<{ x: number; y: number; width: number; height: number }> = [];
    for (const layout of layoutItems) {
      if (layout.isCanvas) {
        for (const layer of layout.layers ?? []) {
          if (isUnknownKindLayer(layer)) continue;
          rects.push({
            x: layout.xCoordinate + layer.xCoordinate,
            y: layout.yCoordinate + layer.yCoordinate,
            width: layer.width || 1,
            height: layer.height || 1,
          });
        }
        continue;
      }
      rects.push({
        x: layout.xCoordinate,
        y: layout.yCoordinate,
        width: layout.width || 1,
        height: layout.height || 1,
      });
      for (const layer of layout.layers ?? []) {
        if (isUnknownKindLayer(layer)) continue;
        rects.push({
          x: layout.xCoordinate + layer.xCoordinate,
          y: layout.yCoordinate + layer.yCoordinate,
          width: layer.width || 1,
          height: layer.height || 1,
        });
      }
    }

    fitCameraToRects(rects);
  }, [fitCameraToRects, layoutItems]);

  const handleZoomToSelection = useCallback(() => {
    const hasSelectedLayers =
      selectedByLayout !== undefined &&
      Array.from(selectedByLayout.values()).some((layers) => layers.length > 0);
    if (selectedLayoutIds.length === 0 && !hasSelectedLayers) {
      handleZoomToFit();
      return;
    }

    const rects: Array<{ x: number; y: number; width: number; height: number }> = [];
    const coveredLayoutIds = new Set<string>();
    if (selectedByLayout) {
      for (const [layoutId, layers] of selectedByLayout) {
        if (layers.length === 0) continue;
        const layout = layoutItems.find((item) => item.id === layoutId);
        if (!layout) continue;
        coveredLayoutIds.add(layoutId);
        rects.push(
          getArtworkLayersVisualContentBounds(artworkTextWarps, editorTextMeasurements, layers, {
            x: layout.xCoordinate,
            y: layout.yCoordinate,
          }),
        );
      }
    }
    // Board-only selection (no layers picked): fit the board bounds.
    for (const layout of layoutItems) {
      if (!selectedLayoutIds.includes(layout.id) || coveredLayoutIds.has(layout.id)) continue;
      rects.push({
        x: layout.xCoordinate,
        y: layout.yCoordinate,
        width: layout.width || 1,
        height: layout.height || 1,
      });
    }

    if (rects.length === 0) {
      handleZoomToFit();
      return;
    }
    fitCameraToRects(rects);
  }, [fitCameraToRects, handleZoomToFit, layoutItems, selectedByLayout, selectedLayoutIds]);

  // Fit the camera to show every layout while the document loads. The set of
  // layouts hydrates asynchronously (1 placeholder layout → N real ones), so we
  // re-fit whenever the combined bounding box changes — until the user takes
  // over the camera, after which their pan/zoom is never overridden.
  const fitSignatureRef = useRef<string | null>(null);
  const userMovedCameraRef = useRef(false);
  useEffect(() => {
    if (userMovedCameraRef.current || layoutItems.length === 0) return;

    const signature = layoutItems
      .map((b) => `${b.id}:${b.xCoordinate},${b.yCoordinate},${b.width},${b.height}`)
      .join('|');
    if (fitSignatureRef.current === signature) return;

    const raf = requestAnimationFrame(() => {
      if (userMovedCameraRef.current) return;
      handleZoomToFit();
      fitSignatureRef.current = signature;
    });
    return () => cancelAnimationFrame(raf);
  }, [layoutItems, handleZoomToFit]);

  // Once the user pans (pointer drag) or zooms (wheel) the canvas, stop
  // auto-fitting so we never fight their camera.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const markUserMoved = () => {
      userMovedCameraRef.current = true;
    };
    viewport.addEventListener('wheel', markUserMoved, { passive: true });
    viewport.addEventListener('pointerdown', markUserMoved);
    return () => {
      viewport.removeEventListener('wheel', markUserMoved);
      viewport.removeEventListener('pointerdown', markUserMoved);
    };
  }, [viewportRef]);

  return {
    zoomPercent,
    handleZoomChange,
    handleZoomToFit,
    handleZoomToSelection,
  };
}
