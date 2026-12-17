'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePerspectiveRenderer } from '@/hooks/editor/printAreaEffect/usePerspectiveRenderer';
import { drawArtworkToPrintAreaCanvas } from '@/lib/campaign/drawArtworkToPrintAreaCanvas';
import type { PixiPerspectiveLiveRenderer } from '@/lib/editor/pixiPerspectiveLiveRenderer';
import { resolvePrintAreaEffectMode } from '@makeit-pod/core/mockup/transform/printAreaEffectMode';
import { buildFinalWarpMesh } from '@makeit-pod/core/mockup/warp/buildFinalWarpMesh';
import {
  buildPerspectiveSourceKey,
  computePerspectiveRenderPixelRatio,
  computePerspectiveSourceSize,
  ensureCanvasBackingSize,
  prepareLogicalSourceCanvas,
  renderWarpedArtwork,
} from '@/lib/editor/printAreaEffect';
import { computePerspectiveCornersFromValues } from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';
import type { CampaignArtworkTransform } from '@makeit-pod/core/placement/model/placement';
import type { CampaignPrintArea } from '@/types/campaign.types';

export interface CampaignArtworkBitmap {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
  width: number;
  height: number;
  version: number;
}

type WarpMesh = ReturnType<typeof buildFinalWarpMesh>;

interface RenderArgs {
  printArea: CampaignPrintArea;
  artworkImage: HTMLImageElement;
  transform: CampaignArtworkTransform;
  sourceCanvas: HTMLCanvasElement | null;
}

type RenderResult = {
  bitmap: Omit<CampaignArtworkBitmap, 'version'>;
  sourceCanvas: HTMLCanvasElement;
} | null;

function renderWarpBitmap({
  printArea,
  artworkImage,
  transform,
  sourceCanvas,
  warpMesh,
}: RenderArgs & { warpMesh: WarpMesh }): RenderResult {
  const pixelRatio = Math.max(1, window.devicePixelRatio || 1);
  const { canvas, context } = prepareLogicalSourceCanvas({
    canvas: sourceCanvas,
    logicalWidth: printArea.width,
    logicalHeight: printArea.height,
    pixelRatio,
  });
  if (!context) return null;

  drawArtworkToPrintAreaCanvas(context, transform, artworkImage);

  return {
    sourceCanvas: canvas,
    bitmap: renderWarpedArtwork({
      sourceCanvas: canvas,
      width: printArea.width,
      height: printArea.height,
      pixelRatio,
      mesh: warpMesh.surface.vertices,
      sourceMesh: warpMesh.surface.uvs,
      triangles: warpMesh.surface.triangles,
    }),
  };
}

function renderPerspectiveBitmap({
  printArea,
  artworkImage,
  transform,
  sourceCanvas,
  renderer,
  syncSource,
}: RenderArgs & {
  renderer: PixiPerspectiveLiveRenderer;
  syncSource: (
    renderer: PixiPerspectiveLiveRenderer,
    canvas: HTMLCanvasElement,
    key: string,
  ) => void;
}): RenderResult {
  const corners = computePerspectiveCornersFromValues(
    printArea.perspective,
    printArea.width,
    printArea.height,
    printArea.width,
    printArea.height,
  );
  if (!corners) return null;

  const devicePixelRatio = window.devicePixelRatio;
  const { sourceWidth, sourceHeight, outputWidth, outputHeight } = computePerspectiveSourceSize({
    renderWidth: printArea.width,
    renderHeight: printArea.height,
    devicePixelRatio,
  });

  const canvas = ensureCanvasBackingSize(sourceCanvas, sourceWidth, sourceHeight);
  const context = canvas.getContext('2d');
  if (!context) return null;

  context.globalCompositeOperation = 'source-over';
  context.globalAlpha = 1;
  context.setTransform(sourceWidth / outputWidth, 0, 0, sourceHeight / outputHeight, 0, 0);
  context.clearRect(0, 0, outputWidth, outputHeight);
  drawArtworkToPrintAreaCanvas(context, transform, artworkImage);

  syncSource(
    renderer,
    canvas,
    buildPerspectiveSourceKey({
      sourceWidth,
      sourceHeight,
      naturalWidth: artworkImage.naturalWidth,
      naturalHeight: artworkImage.naturalHeight,
      layoutKey: [
        transform.x,
        transform.y,
        transform.width,
        transform.height,
        transform.rotation,
        transform.scaleX,
        transform.scaleY,
        artworkImage.src,
      ].join('|'),
    }),
  );

  const rendered = renderer.render(corners, {
    pixelRatio: computePerspectiveRenderPixelRatio({
      sourceRenderWidth: printArea.width,
      sourceRenderHeight: printArea.height,
      quadRenderWidth: printArea.width,
      quadRenderHeight: printArea.height,
      devicePixelRatio,
    }),
  });
  if (!rendered) return null;

  return { sourceCanvas: canvas, bitmap: rendered };
}

interface UseCampaignArtworkEffectArgs {
  printArea: CampaignPrintArea | null;
  artworkImage: HTMLImageElement | undefined;
  transform: CampaignArtworkTransform | null;
}

export function useCampaignArtworkEffect({
  printArea,
  artworkImage,
  transform,
}: UseCampaignArtworkEffectArgs) {
  const mode = resolvePrintAreaEffectMode(printArea);
  const [bitmap, setBitmap] = useState<CampaignArtworkBitmap | null>(null);
  const [rendererReadyToken, setRendererReadyToken] = useState(0);

  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const versionRef = useRef(0);

  const handleRendererReady = useCallback(() => setRendererReadyToken((token) => token + 1), []);
  const { acquireRenderer, syncSource, isUnmountedRef } = usePerspectiveRenderer({
    enabled: mode === 'perspective' && !!artworkImage,
    onReady: handleRendererReady,
  });

  useEffect(
    () => () => {
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
      sourceCanvasRef.current = null;
    },
    [],
  );

  const warpMesh = useMemo(() => {
    if (mode !== 'warp' || !printArea) return null;
    return buildFinalWarpMesh(printArea.width, printArea.height, printArea.warp);
  }, [mode, printArea]);

  useEffect(() => {
    void rendererReadyToken;

    if (mode === 'plain' || !printArea || !artworkImage || !transform) {
      setBitmap(null);
      return;
    }

    if (frameRef.current != null) cancelAnimationFrame(frameRef.current);

    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      if (isUnmountedRef.current) return;

      const args: RenderArgs = {
        printArea,
        artworkImage,
        transform,
        sourceCanvas: sourceCanvasRef.current,
      };

      let result: RenderResult = null;

      if (mode === 'warp' && warpMesh) {
        result = renderWarpBitmap({ ...args, warpMesh });
      } else if (mode === 'perspective') {
        const renderer = acquireRenderer();
        if (!renderer) return;
        result = renderPerspectiveBitmap({ ...args, renderer, syncSource });
      }

      if (isUnmountedRef.current) return;
      if (!result) {
        setBitmap(null);
        return;
      }

      sourceCanvasRef.current = result.sourceCanvas;
      versionRef.current += 1;
      setBitmap({ ...result.bitmap, version: versionRef.current });
    });
  }, [
    acquireRenderer,
    artworkImage,
    isUnmountedRef,
    mode,
    printArea,
    rendererReadyToken,
    syncSource,
    transform,
    warpMesh,
  ]);

  return { mode, bitmap };
}
