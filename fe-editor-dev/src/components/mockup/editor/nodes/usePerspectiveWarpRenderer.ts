'use client';

import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type Konva from 'konva';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { usePerspectiveRenderer } from '@/hooks/editor/printAreaEffect/usePerspectiveRenderer';
import { computeArtworkRect } from '@makeit-pod/core/shared/geometry/fit';
import {
  buildPerspectiveSourceKey,
  computePerspectiveRenderPixelRatio,
  computePerspectiveSourceSize,
  ensureCanvasBackingSize,
} from '@/lib/editor/printAreaEffect';
import { computePerspectiveCornersFromValues } from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';

interface Args {
  data: PrintAreaData;
  designImg: HTMLImageElement | undefined;
  hasPerspective: boolean;
  rectRef: RefObject<Konva.Rect | null>;
}

export function usePerspectiveWarpRenderer({ data, designImg, hasPerspective, rectRef }: Args) {
  const warpedImgRef = useRef<Konva.Image>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isPerspectiveTransformingRef = useRef(false);
  const syncPerspectiveWarpRef = useRef<
    (
      sourceRenderW: number,
      sourceRenderH: number,
      quadRenderW?: number,
      quadRenderH?: number,
    ) => void
  >(() => {});

  const handleRendererReady = useCallback(() => {
    const rect = rectRef.current;
    if (!rect) return;
    const renderW = rect.width() * Math.max(1e-6, Math.abs(rect.scaleX()));
    const renderH = rect.height() * Math.max(1e-6, Math.abs(rect.scaleY()));
    syncPerspectiveWarpRef.current(renderW, renderH);
  }, [rectRef]);

  const { acquireRenderer, syncSource, isUnmountedRef } = usePerspectiveRenderer({
    enabled: hasPerspective && !!designImg,
    onReady: handleRendererReady,
  });

  useEffect(
    () => () => {
      sourceCanvasRef.current = null;
    },
    [],
  );

  const ensurePerspectiveSourceCanvas = useCallback(
    (renderW: number, renderH: number) => {
      if (!designImg) return null;

      const { sourceWidth, sourceHeight, outputWidth, outputHeight } = computePerspectiveSourceSize(
        {
          renderWidth: renderW,
          renderHeight: renderH,
          devicePixelRatio: window.devicePixelRatio,
          floor: isPerspectiveTransformingRef.current
            ? {
                width: sourceCanvasRef.current?.width ?? 0,
                height: sourceCanvasRef.current?.height ?? 0,
              }
            : null,
        },
      );

      const naturalW = designImg.naturalWidth || sourceWidth;
      const naturalH = designImg.naturalHeight || sourceHeight;
      const key = buildPerspectiveSourceKey({
        sourceWidth,
        sourceHeight,
        naturalWidth: naturalW,
        naturalHeight: naturalH,
        layoutKey: [data.artworkFillMode, data.artworkPlacement, data.designImage ?? ''].join('|'),
      });

      const canvas = ensureCanvasBackingSize(sourceCanvasRef.current, sourceWidth, sourceHeight);

      const rasterScaleX = sourceWidth / outputWidth;
      const rasterScaleY = sourceHeight / outputHeight;
      const layout = computeArtworkRect(
        outputWidth,
        outputHeight,
        naturalW,
        naturalH,
        data.artworkFillMode,
        data.artworkPlacement,
      );

      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, sourceWidth, sourceHeight);
      ctx?.drawImage(
        designImg,
        layout.x * rasterScaleX,
        layout.y * rasterScaleY,
        layout.width * rasterScaleX,
        layout.height * rasterScaleY,
      );

      sourceCanvasRef.current = canvas;
      return { canvas, key };
    },
    [data.artworkFillMode, data.artworkPlacement, data.designImage, designImg],
  );

  const computeCorners = useCallback(
    (renderW: number, renderH: number) =>
      computePerspectiveCornersFromValues(
        data.perspective,
        data.width,
        data.height,
        renderW,
        renderH,
      ),
    [data.height, data.perspective, data.width],
  );

  const syncPerspectiveWarp = useCallback(
    (
      sourceRenderW: number,
      sourceRenderH: number,
      quadRenderW = sourceRenderW,
      quadRenderH = sourceRenderH,
    ) => {
      if (!hasPerspective || !designImg || !data.perspective) return;
      const node = warpedImgRef.current;
      if (!node) return;

      const renderer = acquireRenderer();
      if (!renderer) return;

      const source = ensurePerspectiveSourceCanvas(sourceRenderW, sourceRenderH);
      const corners = computeCorners(quadRenderW, quadRenderH);
      if (!source || !corners) return;

      syncSource(renderer, source.canvas, source.key);

      const pixelRatio = computePerspectiveRenderPixelRatio({
        sourceRenderWidth: sourceRenderW,
        sourceRenderHeight: sourceRenderH,
        quadRenderWidth: quadRenderW,
        quadRenderHeight: quadRenderH,
        devicePixelRatio: window.devicePixelRatio,
      });
      const rendered = renderer.render(corners, { pixelRatio });
      if (!rendered || isUnmountedRef.current) return;

      node.image(rendered.canvas);
      node.x(rendered.x);
      node.y(rendered.y);
      node.width(rendered.width);
      node.height(rendered.height);
      node.getLayer()?.batchDraw();
    },
    [
      acquireRenderer,
      computeCorners,
      data.perspective,
      designImg,
      ensurePerspectiveSourceCanvas,
      hasPerspective,
      isUnmountedRef,
      syncSource,
    ],
  );

  useEffect(() => {
    syncPerspectiveWarpRef.current = syncPerspectiveWarp;
  }, [syncPerspectiveWarp]);

  return {
    warpedImgRef,
    isPerspectiveTransformingRef,
    syncPerspectiveWarp,
    computePerspectiveCorners: computeCorners,
  };
}
