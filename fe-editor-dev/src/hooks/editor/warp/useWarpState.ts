'use client';

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import useImage from 'use-image';
import { toast } from 'sonner';
import { toAlphaMask } from '@/components/mockup/editor/nodes/MaskOverlay';
import { computeArtworkRect } from '@makeit-pod/core/shared/geometry/fit';
import { layoutPrintAreaDesignImageInScaledGroup } from '@makeit-pod/core/placement/printAreaArtworkRect';
import { prepareLogicalSourceCanvas, renderWarpedArtwork } from '@/lib/editor/printAreaEffect';
import { paintPrintAreaPlaceholder } from '@/lib/editor/printAreaPlaceholder';
import { boxQuad } from '@makeit-pod/core/shared/geometry/homography';
import { warpMeshToDisplaySpace } from '@makeit-pod/core/mockup/warp/warpMeshToDisplaySpace';
import { normalizeWarpData } from '@makeit-pod/core/mockup/warp/normalizeWarpData';
import { buildWarpSurface } from '@makeit-pod/core/mockup/warp/warpSurface';
import { loadMaskImageCached } from '@/lib/editor/warp';
import { getWarpSurfaceBounds } from '@/lib/editor/warp/warpBounds';
import type { RenderedWarpBitmap } from '@/lib/editor/warp/renderWarpMeshToCanvas';
import { useMockupEditorStore, usePrintAreas } from '@/stores/mockup';
import type {
  MaskData,
  PrintAreaData,
  WarpAnchor,
  WarpEdge,
  WarpPoint,
  WarpTriangle,
  WarpValues,
} from '@makeit-pod/core/mockup/model/mockup';
import type { WarpSurface } from '@makeit-pod/core/mockup/warp/warpSurface';
import { useWarpDragPreview } from './useWarpDragPreview';

interface WarpCanvasStateOptions {
  printArea?: PrintAreaData | null;
  warpValues?: WarpValues;
  warpMeshHandles?: WarpPoint[];
  warpSourceMeshHandles?: WarpPoint[];
  warpMeshTriangles?: WarpTriangle[];
  warpMeshEdges?: WarpEdge[];
  warpAnchors?: WarpAnchor[];
}

export interface WarpRenderedCanvasOptions extends WarpCanvasStateOptions {}

export function useSelectedWarpPrintArea() {
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const printAreas = usePrintAreas();

  return useMemo(
    () => printAreas.find((printArea) => printArea.id === selectedPrintAreaId) ?? null,
    [printAreas, selectedPrintAreaId],
  );
}

export function getWarpSessionSnapshot() {
  const state = useMockupEditorStore.getState();
  return {
    sliders: { ...state.warpValues },
    meshHandles: state.warpMeshHandles.map((point) => ({ ...point })),
    sourceMeshHandles: state.warpSourceMeshHandles.map((point) => ({ ...point })),
    meshTriangles: state.warpMeshTriangles.map((triangle) => [...triangle] as WarpTriangle),
    meshEdges: state.warpMeshEdges.map((edge) => [...edge] as WarpEdge),
    anchors: state.warpAnchors.map((anchor) => ({
      ...anchor,
      handles: anchor.handles.map((handle) => ({ ...handle })) as typeof anchor.handles,
    })),
  };
}

export function useWarpCanvasState(options?: WarpCanvasStateOptions) {
  const selectedPrintArea = useSelectedWarpPrintArea();
  const printArea = options?.printArea ?? selectedPrintArea;
  const stageRef = useMockupEditorStore((s) => s.stageRef);
  const sessionWarpValues = useMockupEditorStore((s) => s.warpValues);
  const sessionWarpMeshHandles = useMockupEditorStore((s) => s.warpMeshHandles);
  const sessionWarpSourceMeshHandles = useMockupEditorStore((s) => s.warpSourceMeshHandles);
  const sessionWarpMeshTriangles = useMockupEditorStore((s) => s.warpMeshTriangles);
  const sessionWarpMeshEdges = useMockupEditorStore((s) => s.warpMeshEdges);
  const sessionWarpAnchors = useMockupEditorStore((s) => s.warpAnchors);
  const dragPreview = useWarpDragPreview();
  const warpValues = options?.warpValues ?? sessionWarpValues;
  const warpMeshHandles =
    options?.warpMeshHandles ?? dragPreview.warpMeshHandles ?? sessionWarpMeshHandles;
  const warpSourceMeshHandles = options?.warpSourceMeshHandles ?? sessionWarpSourceMeshHandles;
  const warpMeshTriangles = options?.warpMeshTriangles ?? sessionWarpMeshTriangles;
  const warpMeshEdges = options?.warpMeshEdges ?? sessionWarpMeshEdges;
  const warpAnchors = options?.warpAnchors ?? dragPreview.warpAnchors ?? sessionWarpAnchors;

  const normalizedWarp = useMemo(() => {
    if (!printArea) return null;

    return normalizeWarpData(printArea.width, printArea.height, {
      sliders: warpValues,
      meshHandles: warpMeshHandles,
      sourceMeshHandles: warpSourceMeshHandles,
      meshTriangles: warpMeshTriangles,
      meshEdges: warpMeshEdges,
      anchors: warpAnchors,
    });
  }, [
    printArea,
    warpAnchors,
    warpMeshEdges,
    warpMeshHandles,
    warpMeshTriangles,
    warpSourceMeshHandles,
    warpValues,
  ]);

  const surface = useMemo(
    () =>
      normalizedWarp
        ? buildWarpSurface(
            normalizedWarp.meshHandles,
            normalizedWarp.sourceMeshHandles,
            normalizedWarp.anchors,
          )
        : null,
    [normalizedWarp],
  );

  return {
    printArea,
    stageRef,
    warpAnchors: normalizedWarp?.anchors ?? [],
    warpMeshHandles: normalizedWarp?.meshHandles ?? [],
    warpSourceMeshHandles: normalizedWarp?.sourceMeshHandles ?? [],
    warpMeshTriangles: normalizedWarp?.meshTriangles ?? [],
    warpMeshEdges: normalizedWarp?.meshEdges ?? [],
    surface,
  };
}

export function useWarpRenderedCanvas(options?: WarpRenderedCanvasOptions) {
  const { printArea, surface, warpMeshHandles, warpSourceMeshHandles, warpAnchors } =
    useWarpCanvasState(options);
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const previewMask = useMockupEditorStore((s) => s.previewMask);
  const [designImg] = useImage(printArea?.designImage ?? '', 'anonymous');
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const outputCanvasRef = useRef<RenderedWarpBitmap | null>(null);
  const [renderVersion, setRenderVersion] = useState(0);
  const liveTokenRef = useRef(0);
  // Tags the bitmap currently in outputCanvasRef with the space it was baked
  // in: 'frame' = print-area local dims (steady state / commit), 'live' =
  // display size (area × |rect scale|) during a resize drag. The node places
  // a 'live' bitmap in local coords ÷ the CURRENT group scale; a 'frame'
  // bitmap needs frame-ratio compensation while the frame changes. Set in the
  // same publish that writes outputCanvasRef so they always pair up.
  const outputSpaceRef = useRef<'frame' | 'live'>('frame');
  // Last LIVE bake dims — renderForLiveSize de-dups sub-pixel drag steps.
  const lastLiveDimsRef = useRef({ width: 0, height: 0 });

  const surfaceBounds = useMemo(() => getWarpSurfaceBounds(surface), [surface]);

  const hasDesign = !!printArea?.designImage;
  const renderedMasks = useMemo(() => {
    if (!printArea) return [] as MaskData[];

    const isMaskPreviewActive = selectedPrintAreaId === printArea.id && !!previewMask;
    const previewMasks =
      isMaskPreviewActive &&
      previewMask &&
      !printArea.masks?.some((mask) => mask.id === previewMask.id)
        ? [previewMask]
        : [];

    return [...(printArea.masks ?? []), ...previewMasks];
  }, [previewMask, printArea, selectedPrintAreaId]);

  const dimensions = useMemo(
    () => ({
      width: printArea?.width ?? 0,
      height: printArea?.height ?? 0,
      scaleX: printArea?.scaleX ?? 1,
      scaleY: printArea?.scaleY ?? 1,
      fillMode: printArea?.artworkFillMode ?? 'fill',
      placement: printArea?.artworkPlacement ?? 'center',
    }),
    [printArea],
  );

  const renderWarpBitmap = useCallback(
    async (
      width: number,
      height: number,
      layout: { x: number; y: number; width: number; height: number },
      warpSurface: WarpSurface,
      isStale: () => boolean,
      space: 'frame' | 'live',
    ) => {
      if (!printArea || (printArea.designImage && !designImg)) return;
      // Match the non-warp MaskedArtworkImage path: precompose at device
      // pixel ratio so mask fidelity is identical between warp and
      // non-warp on Retina. Without this, the warp source canvas is at
      // logical px and the fidelity mask compositing diverges.
      const pixelRatio = Math.max(1, window.devicePixelRatio || 1);
      // Draw in logical coordinates via a DPR transform so existing
      // layout / mask drawImage calls (which use logical dims) stay
      // unchanged — mirrors MaskedArtworkImage.tsx.
      const { canvas: sourceCanvas, context } = prepareLogicalSourceCanvas({
        canvas: sourceCanvasRef.current,
        logicalWidth: width,
        logicalHeight: height,
        pixelRatio,
      });
      sourceCanvasRef.current = sourceCanvas;

      if (designImg) {
        context?.drawImage(designImg, layout.x, layout.y, layout.width, layout.height);
      } else if (context) {
        paintPrintAreaPlaceholder(context, boxQuad(width, height));
      }

      if (context && renderedMasks.length > 0) {
        const maskImages = await Promise.all(
          renderedMasks.map(async (mask) => {
            const raw = await loadMaskImageCached(mask.src);
            return toAlphaMask(raw) ?? raw;
          }),
        );

        if (isStale()) return;

        context.globalCompositeOperation = 'destination-in';
        for (const maskImage of maskImages) {
          context.drawImage(maskImage, 0, 0, width, height);
        }
        context.globalCompositeOperation = 'source-over';
      }

      if (isStale()) return;

      outputCanvasRef.current = renderWarpedArtwork({
        sourceCanvas,
        width,
        height,
        pixelRatio,
        mesh: warpSurface.vertices,
        sourceMesh: warpSurface.uvs,
        triangles: warpSurface.triangles,
      });
      outputSpaceRef.current = space;
    },
    [designImg, printArea, renderedMasks],
  );

  /**
   * Re-bakes the warp bitmap for an arbitrary display size.
   * Called on every resize-drag tick so the baked source layout/crop follows
   * the LIVE display size (area × |rect scale|) — exactly like the non-warp
   * path (syncPrintAreaDesignImageForLiveRectScale). Without this, the drag
   * shows the old crop and the final commit snaps to the new crop = flicker.
   *
   * The bake is STARTED synchronously on the transform tick (no rAF): with
   * cached masks the render completes in a microtask — before the next paint
   * — so every painted frame shows the warp content for the CURRENT frame
   * size, like the non-warp node. An rAF-deferred bake lags 1+ frames behind
   * the drag (rasterizing a DPR canvas per tick is too slow to keep up), so
   * the content visibly trails the frame and snaps when the bake lands.
   */
  const renderForLiveSize = useCallback(
    (width: number, height: number) => {
      if (!printArea || !designImg) return;
      const safeWidth = Math.max(1, width);
      const safeHeight = Math.max(1, height);
      if (safeWidth === printArea.width && safeHeight === printArea.height) return;

      const lastLive = lastLiveDimsRef.current;
      if (
        lastLive.width > 0 &&
        Math.abs(safeWidth - lastLive.width) < 1 &&
        Math.abs(safeHeight - lastLive.height) < 1
      ) {
        return;
      }

      const token = ++liveTokenRef.current;
      const imageWidth = designImg.naturalWidth || safeWidth;
      const imageHeight = designImg.naturalHeight || safeHeight;

      // Display-space layout (no ÷scale): the bitmap is placed in local
      // coords ÷ liveScale by the node and the group provides the scale.
      const layout = computeArtworkRect(
        safeWidth,
        safeHeight,
        imageWidth,
        imageHeight,
        dimensions.fillMode,
        dimensions.placement,
      );

      const displaySpace = warpMeshToDisplaySpace(
        warpMeshHandles,
        warpAnchors,
        warpSourceMeshHandles,
        printArea.width,
        printArea.height,
        safeWidth,
        safeHeight,
      );
      const liveSurface = buildWarpSurface(
        displaySpace.mesh,
        displaySpace.sourceMesh,
        displaySpace.anchors,
      );

      // Record the live bake dims so the next tick can de-dup.
      lastLiveDimsRef.current = { width: safeWidth, height: safeHeight };

      void renderWarpBitmap(
        safeWidth,
        safeHeight,
        layout,
        liveSurface,
        () => token !== liveTokenRef.current,
        'live',
      )
        .then(() => {
          if (token !== liveTokenRef.current) return;
          setRenderVersion((version) => version + 1);
        })
        .catch(() => {
          toast.error('Failed to apply mask on warped print area.');
        });
    },
    [
      designImg,
      dimensions.fillMode,
      dimensions.placement,
      printArea,
      renderWarpBitmap,
      warpAnchors,
      warpMeshHandles,
      warpSourceMeshHandles,
    ],
  );

  // Render BEFORE paint (useLayoutEffect) and synchronously so the bitmap
  // shown in a given commit is always rendered for that commit's frame —
  // otherwise a resize commit paints one frame with the stale bitmap baked
  // for the old frame (old source layout / mesh geometry / mask placement)
  // before the async render lands, which reads as a visible flicker/snap.
  // The render itself is synchronous once the design image and masks are
  // cached; only the first mask decode remains async.
  useLayoutEffect(() => {
    if (!printArea || !surface || (printArea.designImage && !designImg)) return;
    let cancelled = false;

    // Invalidate any in-flight live bake so a stale display-size bitmap never
    // overwrites the frame-size render (or vice versa).
    liveTokenRef.current += 1;
    lastLiveDimsRef.current = { width: 0, height: 0 };

    const layout = layoutPrintAreaDesignImageInScaledGroup(
      dimensions.width,
      dimensions.height,
      dimensions.scaleX,
      dimensions.scaleY,
      designImg?.naturalWidth || dimensions.width,
      designImg?.naturalHeight || dimensions.height,
      dimensions.fillMode,
      dimensions.placement,
    );

    void renderWarpBitmap(
      dimensions.width,
      dimensions.height,
      layout,
      surface,
      () => cancelled,
      'frame',
    )
      .then(() => {
        if (cancelled) return;
        setRenderVersion((version) => version + 1);
      })
      .catch(() => {
        toast.error('Failed to apply mask on warped print area.');
      });

    return () => {
      cancelled = true;
    };
  }, [designImg, dimensions, surface, printArea, renderWarpBitmap]);

  return {
    printArea,
    surfaceBounds,
    warpedCanvas: outputCanvasRef.current,
    hasDesign,
    renderVersion,
    renderForLiveSize,
    // 'frame' | 'live' for the CURRENT bitmap — the node branches placement
    // on this (never on the mutable lastLiveDimsRef, which can be ahead of
    // the bitmap during the bake gap).
    outputSpace: outputSpaceRef.current,
  };
}
