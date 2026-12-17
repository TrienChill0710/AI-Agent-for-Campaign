'use client';

import { useCallback, useEffect, useRef } from 'react';
import useImage from 'use-image';
import type Konva from 'konva';
import type { BlendingMode, PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { useMockupEditorStore, usePrintAreas } from '@/stores/mockup';
import { computeArtworkRect } from '@makeit-pod/core/shared/geometry/fit';
import {
  PA_CORNER_ANCHOR,
  PA_HANDLE_BRAND,
  PA_HANDLE_FILL,
  PA_CORNER_STROKE_WIDTH,
  PA_TRANSFORM_BORDER_WIDTH,
} from '@/lib/editor/printAreaHandleStyles';
import {
  getPerspectiveParams,
  getPerspectiveQuadBounds,
} from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';
import { getPrintAreaLocalPerspectiveCorners } from '@/lib/editor/perspectiveKonvaSpace';
import { PixiPerspectiveLiveRenderer } from '@/lib/editor/pixiPerspectiveLiveRenderer';

interface Props {
  hostRef: React.RefObject<HTMLDivElement | null>;
  stageRef: React.RefObject<Konva.Stage | null>;
  printAreaId: string | null;
  visible: boolean;
}

const MIN_PERSPECTIVE_SOURCE_EDGE = 24;
const MAX_PERSPECTIVE_SOURCE_EDGE = 4096;
const PERSPECTIVE_SOURCE_BUCKET = 64;

function blendingModeToCss(mode: BlendingMode): string {
  if (mode === 'normal' || mode === 'hollow') return 'normal';
  return mode;
}

export function PixiPerspectiveOverlay({ hostRef, stageRef, printAreaId, visible }: Props) {
  const printAreas = usePrintAreas();
  const printArea = printAreaId ? (printAreas.find((pa) => pa.id === printAreaId) ?? null) : null;
  const [designImg] = useImage(printArea?.designImage ?? '', 'anonymous');

  const printAreaRef = useRef<PrintAreaData | null>(null);
  const visibleRef = useRef(false);
  const designImgRef = useRef<HTMLImageElement | HTMLCanvasElement | null>(null);

  useEffect(() => {
    printAreaRef.current = printArea;
    visibleRef.current = visible;
    designImgRef.current = designImg as HTMLImageElement | HTMLCanvasElement | null;
  }, [printArea, visible, designImg]);

  const rendererRef = useRef<PixiPerspectiveLiveRenderer | null>(null);
  const rendererInitRef = useRef<Promise<PixiPerspectiveLiveRenderer> | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);
  const srcCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const srcCanvasKeyRef = useRef('');
  const chromeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const srcTextureKeyRef = useRef('');

  const ensureRenderer = useCallback(async () => {
    if (rendererRef.current) return rendererRef.current;
    if (!rendererInitRef.current) {
      rendererInitRef.current = PixiPerspectiveLiveRenderer.create();
    }
    const renderer = await rendererInitRef.current;
    rendererRef.current = renderer;
    return renderer;
  }, []);

  const ensureSourceCanvas = useCallback((pa: PrintAreaData, frameW: number, frameH: number) => {
    const img = designImgRef.current;
    if (!img) return null;

    const outputW = Math.max(1, frameW);
    const outputH = Math.max(1, frameH);
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const minEdge = Math.max(1e-6, Math.min(outputW, outputH));
    const maxEdge = Math.max(outputW, outputH);
    const rawScale = Math.max(dpr, MIN_PERSPECTIVE_SOURCE_EDGE / minEdge);
    const cappedScale = Math.min(rawScale, MAX_PERSPECTIVE_SOURCE_EDGE / maxEdge);
    const sourceW = Math.max(
      PERSPECTIVE_SOURCE_BUCKET,
      Math.ceil((outputW * cappedScale) / PERSPECTIVE_SOURCE_BUCKET) * PERSPECTIVE_SOURCE_BUCKET,
    );
    const sourceH = Math.max(
      PERSPECTIVE_SOURCE_BUCKET,
      Math.ceil((outputH * cappedScale) / PERSPECTIVE_SOURCE_BUCKET) * PERSPECTIVE_SOURCE_BUCKET,
    );

    const natural = img as HTMLImageElement;
    const imgW = natural.naturalWidth || sourceW;
    const imgH = natural.naturalHeight || sourceH;
    const key = [
      pa.id,
      sourceW,
      sourceH,
      imgW,
      imgH,
      pa.artworkFillMode,
      pa.artworkPlacement,
      pa.designImage ?? '',
    ].join('|');

    // Skip re-rasterizing the design image when the source key is unchanged.
    if (srcCanvasKeyRef.current === key && srcCanvasRef.current) {
      return { canvas: srcCanvasRef.current, key };
    }

    const canvas = srcCanvasRef.current ?? document.createElement('canvas');
    if (canvas.width !== sourceW) canvas.width = sourceW;
    if (canvas.height !== sourceH) canvas.height = sourceH;

    const rasterScaleX = sourceW / outputW;
    const rasterScaleY = sourceH / outputH;

    const layout = computeArtworkRect(
      outputW,
      outputH,
      imgW,
      imgH,
      pa.artworkFillMode,
      pa.artworkPlacement,
    );

    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, sourceW, sourceH);
    ctx?.drawImage(
      img,
      layout.x * rasterScaleX,
      layout.y * rasterScaleY,
      layout.width * rasterScaleX,
      layout.height * rasterScaleY,
    );

    srcCanvasRef.current = canvas;
    srcCanvasKeyRef.current = key;
    return { canvas, key };
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: extra deps re-run the effect to restart the rAF loop when visibility/PA/image change
  useEffect(() => {
    unmountedRef.current = false;

    const tick = async () => {
      if (unmountedRef.current) return;

      const host = hostRef.current;
      const stage = stageRef.current;
      const pa = printAreaRef.current;
      const isVisible = visibleRef.current;
      const img = designImgRef.current;

      // Gate: stop the rAF loop when hidden or missing prerequisites.
      // A separate effect (below) restarts the loop when visibility/PA/image change.
      if (!host || !stage || !pa || !isVisible || !img) {
        const renderer = rendererRef.current;
        if (renderer) renderer.getCanvas().style.display = 'none';
        if (chromeCanvasRef.current) {
          const chromeCtx = chromeCanvasRef.current.getContext('2d');
          chromeCtx?.clearRect(0, 0, chromeCanvasRef.current.width, chromeCanvasRef.current.height);
        }
        return;
      }

      const node = stage.findOne(`#${pa.id}`) as Konva.Rect | null;
      if (!node) {
        // The PA node is not on the stage yet (e.g. canvas still loading).
        // Keep polling: the loop below only stops while hidden/missing
        // prerequisites, so the overlay appears as soon as the node exists.
        const renderer = rendererRef.current;
        if (renderer) renderer.getCanvas().style.display = 'none';
        if (chromeCanvasRef.current) {
          const chromeCtx = chromeCanvasRef.current.getContext('2d');
          chromeCtx?.clearRect(0, 0, chromeCanvasRef.current.width, chromeCanvasRef.current.height);
        }
        rafIdRef.current = requestAnimationFrame(() => {
          void tick();
        });
        return;
      }

      const renderer = await ensureRenderer();
      if (unmountedRef.current) return;

      const canvas = renderer.getCanvas();
      if (canvas.parentElement !== host) {
        canvas.style.position = 'absolute';
        canvas.style.pointerEvents = 'none';
        canvas.style.zIndex = '1';
        host.appendChild(canvas);
      }
      canvas.style.mixBlendMode = blendingModeToCss(pa.blendingMode);
      canvas.style.opacity = `${Math.max(0, Math.min(100, pa.opacity ?? 100)) / 100}`;

      let chromeCanvas = chromeCanvasRef.current;
      if (!chromeCanvas) {
        chromeCanvas = document.createElement('canvas');
        chromeCanvas.style.position = 'absolute';
        chromeCanvas.style.left = '0';
        chromeCanvas.style.top = '0';
        chromeCanvas.style.pointerEvents = 'none';
        chromeCanvas.style.zIndex = '2';
        host.appendChild(chromeCanvas);
        chromeCanvasRef.current = chromeCanvas;
      }

      const hostW = Math.max(1, Math.round(host.clientWidth));
      const hostH = Math.max(1, Math.round(host.clientHeight));
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      if (
        chromeCanvas.width !== Math.round(hostW * dpr) ||
        chromeCanvas.height !== Math.round(hostH * dpr)
      ) {
        chromeCanvas.width = Math.round(hostW * dpr);
        chromeCanvas.height = Math.round(hostH * dpr);
        chromeCanvas.style.width = `${hostW}px`;
        chromeCanvas.style.height = `${hostH}px`;
      }

      const localCorners = getPrintAreaLocalPerspectiveCorners(pa, {
        node,
        liveCorners: useMockupEditorStore.getState().perspectiveLiveCorners,
        fallbackParams: getPerspectiveParams(pa, useMockupEditorStore.getState().perspectiveValues),
      });

      const frame = getPerspectiveQuadBounds(localCorners);

      const source = ensureSourceCanvas(pa, frame.w, frame.h);
      if (!source) {
        canvas.style.display = 'none';
        return;
      }

      if (srcTextureKeyRef.current !== source.key) {
        renderer.setSource(source.canvas);
        srcTextureKeyRef.current = source.key;
      } else {
        renderer.updateSource();
      }

      const abs = node.getAbsoluteTransform();
      const stageCorners = localCorners.map((corner) =>
        abs.point({ x: corner.x, y: corner.y }),
      ) as [
        { x: number; y: number },
        { x: number; y: number },
        { x: number; y: number },
        { x: number; y: number },
      ];

      const rendered = renderer.render(stageCorners, {
        mode: 'homography',
        sourceWidth: source.canvas.width,
        sourceHeight: source.canvas.height,
      });
      if (rendered) {
        canvas.style.display = 'block';
        canvas.style.left = `${rendered.x}px`;
        canvas.style.top = `${rendered.y}px`;

        const ctx = chromeCanvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, hostW, hostH);

          ctx.strokeStyle = PA_HANDLE_BRAND;
          ctx.lineWidth = PA_TRANSFORM_BORDER_WIDTH;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(stageCorners[0].x, stageCorners[0].y);
          ctx.lineTo(stageCorners[1].x, stageCorners[1].y);
          ctx.lineTo(stageCorners[2].x, stageCorners[2].y);
          ctx.lineTo(stageCorners[3].x, stageCorners[3].y);
          ctx.closePath();
          ctx.stroke();

          ctx.fillStyle = PA_HANDLE_FILL;
          ctx.strokeStyle = PA_HANDLE_BRAND;
          ctx.lineWidth = PA_CORNER_STROKE_WIDTH;
          const radius = PA_CORNER_ANCHOR / 2;
          for (const corner of stageCorners) {
            ctx.beginPath();
            ctx.arc(corner.x, corner.y, radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      } else {
        canvas.style.display = 'none';
        const ctx = chromeCanvas.getContext('2d');
        ctx?.clearRect(0, 0, chromeCanvas.width, chromeCanvas.height);
      }

      // Continue the loop only while active (visible + PA + image present).
      rafIdRef.current = requestAnimationFrame(() => {
        void tick();
      });
    };

    rafIdRef.current = requestAnimationFrame(() => {
      void tick();
    });

    return () => {
      unmountedRef.current = true;
      if (rafIdRef.current != null) cancelAnimationFrame(rafIdRef.current);

      const renderer = rendererRef.current;
      if (renderer) {
        const canvas = renderer.getCanvas();
        if (canvas.parentElement) {
          canvas.parentElement.removeChild(canvas);
        }
        renderer.destroy();
      }

      if (chromeCanvasRef.current?.parentElement) {
        chromeCanvasRef.current.parentElement.removeChild(chromeCanvasRef.current);
      }
      chromeCanvasRef.current = null;

      rendererRef.current = null;
      rendererInitRef.current = null;
      srcCanvasKeyRef.current = '';
      srcCanvasRef.current = null;
      srcTextureKeyRef.current = '';
    };
  }, [ensureRenderer, ensureSourceCanvas, hostRef, stageRef, visible, printArea, designImg]);

  return null;
}
