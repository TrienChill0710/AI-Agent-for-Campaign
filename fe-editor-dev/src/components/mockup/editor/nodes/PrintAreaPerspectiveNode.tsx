'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Group, Rect, Image as KonvaImage } from 'react-konva';
import useImage from 'use-image';
import type Konva from 'konva';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { useMockupEditorStore } from '@/stores/mockup';
import type { Pt2D } from '@makeit-pod/core/shared/geometry/perspectiveProjection';
import { skewDegToKonva } from '@makeit-pod/core/shared/geometry/skew';
import { layoutPrintAreaDesignImageInScaledGroup } from '@makeit-pod/core/placement/printAreaArtworkRect';
import { PixiPerspectiveLiveRenderer } from '@/lib/editor/pixiPerspectiveLiveRenderer';
import {
  getPrintAreaLocalFrame,
  getPrintAreaLocalPerspectiveCorners,
} from '@/lib/editor/perspectiveKonvaSpace';
import {
  effectiveSkewRotation,
  effectiveSkewScaleY,
  getPerspectiveParams,
  getPerspectiveQuadBounds,
} from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';
import { PrintAreaPlaceholder } from './PrintAreaPlaceholder';

interface Props {
  data: PrintAreaData;
  /** Khóa tạm thời (read-only) trong transform mode mà không clone data. */
  forceLocked?: boolean;
  onSelect: (id: string, e?: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onDragEnd: (id: string, x: number, y: number) => void;
  onAfterRectSync?: () => void;
  showWarpedImage?: boolean;
}

export const PrintAreaPerspectiveNode = ({
  data,
  forceLocked = false,
  onSelect,
  onDragEnd,
  onAfterRectSync,
  showWarpedImage = true,
}: Props) => {
  const [designImg] = useImage(data.designImage ?? '', 'anonymous');
  const perspectiveLiveCorners = useMockupEditorStore((s) => s.perspectiveLiveCorners);

  const rectRef = useRef<Konva.Rect>(null);
  const perspectiveGroupRef = useRef<Konva.Group>(null);
  const warpedImgRef = useRef<Konva.Image>(null);
  const isBodyDraggingRef = useRef(false);
  const bodyDragPosRef = useRef({ x: 0, y: 0 });

  const srcCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const srcCanvasKeyRef = useRef('');
  const srcTextureKeyRef = useRef('');
  const liveRendererRef = useRef<PixiPerspectiveLiveRenderer | null>(null);
  const liveRendererInitRef = useRef<Promise<PixiPerspectiveLiveRenderer> | null>(null);
  const pendingCornersRef = useRef<[Pt2D, Pt2D, Pt2D, Pt2D] | null>(null);
  const warpRafIdRef = useRef<number | null>(null);
  const warpInFlightRef = useRef(false);
  const warpRetryCountRef = useRef(0);
  const isUnmountedRef = useRef(false);

  const syncLayoutKey = useMemo(
    () =>
      [
        data.left,
        data.top,
        data.width,
        data.height,
        data.rotation,
        data.scaleX,
        data.scaleY,
        data.skewX,
        data.skewY,
        data.perspective?.xRotate,
        data.perspective?.yRotate,
        data.perspective?.zRotate,
        data.perspective?.fov,
        data.artworkFillMode,
        data.artworkPlacement,
        data.perspective?.cornerDelta?.map((corner) => `${corner.x},${corner.y}`).join('|') ??
          'no-corner-delta',
        perspectiveLiveCorners?.map((corner) => `${corner.x},${corner.y}`).join('|') ??
          'no-live-corners',
      ].join('|'),
    [
      data.left,
      data.top,
      data.width,
      data.height,
      data.rotation,
      data.scaleX,
      data.scaleY,
      data.skewX,
      data.skewY,
      data.perspective?.xRotate,
      data.perspective?.yRotate,
      data.perspective?.zRotate,
      data.perspective?.fov,
      data.artworkFillMode,
      data.artworkPlacement,
      data.perspective?.cornerDelta,
      perspectiveLiveCorners,
    ],
  );

  const warpRenderKey = useMemo(
    () =>
      [
        syncLayoutKey,
        data.designImage ?? 'no-design',
        data.artworkFillMode,
        data.artworkPlacement,
      ].join('|'),
    [syncLayoutKey, data.designImage, data.artworkFillMode, data.artworkPlacement],
  );

  const effRot = effectiveSkewRotation(data);
  const effSY = effectiveSkewScaleY(data);

  const computeLocalCorners = useCallback(
    (node: Konva.Rect) => {
      return getPrintAreaLocalPerspectiveCorners(data, {
        node,
        liveCorners: useMockupEditorStore.getState().perspectiveLiveCorners,
        fallbackParams: getPerspectiveParams(
          data,
          useMockupEditorStore.getState().perspectiveValues,
        ),
      });
    },
    [data],
  );

  const ensureSourceCanvas = useCallback(
    (corners?: [Pt2D, Pt2D, Pt2D, Pt2D]) => {
      const rect = rectRef.current;
      if (!rect || !designImg) return null;

      const frame = corners
        ? getPerspectiveQuadBounds(corners)
        : getPrintAreaLocalFrame(rect, data);
      const imgW = (designImg as HTMLImageElement).naturalWidth || frame.w;
      const imgH = (designImg as HTMLImageElement).naturalHeight || frame.h;

      const key = [
        frame.w,
        frame.h,
        rect.scaleX(),
        rect.scaleY(),
        imgW,
        imgH,
        data.artworkFillMode,
        data.artworkPlacement,
        data.designImage ?? '',
      ].join('|');

      if (srcCanvasRef.current && srcCanvasKeyRef.current === key) {
        return { canvas: srcCanvasRef.current, key };
      }

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(frame.w));
      canvas.height = Math.max(1, Math.round(frame.h));

      const layout = layoutPrintAreaDesignImageInScaledGroup(
        frame.w,
        frame.h,
        rect.scaleX(),
        rect.scaleY(),
        imgW,
        imgH,
        data.artworkFillMode,
        data.artworkPlacement,
      );

      const ctx = canvas.getContext('2d');
      ctx?.drawImage(designImg, layout.x, layout.y, layout.width, layout.height);

      srcCanvasRef.current = canvas;
      srcCanvasKeyRef.current = key;
      return { canvas, key };
    },
    [data, designImg],
  );

  const ensureLiveRenderer = useCallback(async () => {
    if (liveRendererRef.current) return liveRendererRef.current;
    if (!liveRendererInitRef.current) {
      liveRendererInitRef.current = PixiPerspectiveLiveRenderer.create();
    }
    const renderer = await liveRendererInitRef.current;
    if (isUnmountedRef.current) return null;
    liveRendererRef.current = renderer;
    return renderer;
  }, []);

  const runWarpFrame = useCallback(async () => {
    if (warpInFlightRef.current) return;

    const corners = pendingCornersRef.current;
    const node = warpedImgRef.current;
    if (!corners || !node || !designImg || !showWarpedImage) return;

    warpInFlightRef.current = true;

    try {
      const source = ensureSourceCanvas(corners);
      if (!source) return;

      const renderer = await ensureLiveRenderer();
      if (!renderer) return;
      if (srcTextureKeyRef.current !== source.key) {
        renderer.setSource(source.canvas);
        srcTextureKeyRef.current = source.key;
      }

      pendingCornersRef.current = null;
      warpRetryCountRef.current = 0;
      if (isUnmountedRef.current) return;

      const liveNode = warpedImgRef.current;
      if (!liveNode) return;

      const rendered = renderer.render(corners, {
        mode: 'homography',
        sourceWidth: source.canvas.width,
        sourceHeight: source.canvas.height,
      });
      if (!rendered) return;
      liveNode.image(rendered.canvas);
      liveNode.width(rendered.width);
      liveNode.height(rendered.height);
      liveNode.x(rendered.x);
      liveNode.y(rendered.y);
      liveNode.getLayer()?.batchDraw();
    } catch {
      // Preserve pending corners so a retried frame can attempt again.
      // Do NOT clear pendingCornersRef here — only clear on success (line above).
      // Guard against infinite retry loops: after 5 consecutive failures,
      // give up and clear the pending corners.
      warpRetryCountRef.current += 1;
      if (warpRetryCountRef.current >= 5) {
        pendingCornersRef.current = null;
        warpRetryCountRef.current = 0;
      }
    } finally {
      warpInFlightRef.current = false;
    }

    if (pendingCornersRef.current && warpRafIdRef.current == null) {
      warpRafIdRef.current = requestAnimationFrame(() => {
        warpRafIdRef.current = null;
        void runWarpFrame();
      });
    }
  }, [designImg, ensureLiveRenderer, ensureSourceCanvas, showWarpedImage]);

  const scheduleWarp = useCallback(
    (corners: [Pt2D, Pt2D, Pt2D, Pt2D]) => {
      pendingCornersRef.current = corners;
      if (warpRafIdRef.current != null) return;
      warpRafIdRef.current = requestAnimationFrame(() => {
        warpRafIdRef.current = null;
        void runWarpFrame();
      });
    },
    [runWarpFrame],
  );

  const syncContent = useCallback(() => {
    const rect = rectRef.current;
    if (!rect) return;

    const group = perspectiveGroupRef.current;
    if (group) {
      group.x(rect.x());
      group.y(rect.y());
      group.rotation(rect.rotation());
      group.skewX(rect.skewX());
      group.skewY(rect.skewY());
      group.scaleX(rect.scaleX());
      group.scaleY(rect.scaleY());
    }

    if (warpedImgRef.current) {
      const corners = computeLocalCorners(rect) as [Pt2D, Pt2D, Pt2D, Pt2D];
      const xs = corners.map((c) => c.x);
      const ys = corners.map((c) => c.y);
      warpedImgRef.current.x(Math.min(...xs));
      warpedImgRef.current.y(Math.min(...ys));
      if (designImg) scheduleWarp(corners);
    }

    rect.getLayer()?.batchDraw();
    onAfterRectSync?.();
  }, [computeLocalCorners, designImg, onAfterRectSync, scheduleWarp]);

  useEffect(() => {
    void warpRenderKey;

    if (!designImg || !showWarpedImage) return;
    const rect = rectRef.current;
    if (!rect) return;

    const corners = computeLocalCorners(rect) as [Pt2D, Pt2D, Pt2D, Pt2D];
    ensureSourceCanvas(corners);
    scheduleWarp(corners);
  }, [
    computeLocalCorners,
    designImg,
    ensureSourceCanvas,
    scheduleWarp,
    showWarpedImage,
    warpRenderKey,
  ]);

  useEffect(() => {
    return () => {
      isUnmountedRef.current = true;
      if (warpRafIdRef.current != null) {
        cancelAnimationFrame(warpRafIdRef.current);
      }

      liveRendererRef.current?.destroy();
      liveRendererRef.current = null;
      liveRendererInitRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const rect = rectRef.current;
    if (rect && isBodyDraggingRef.current) {
      rect.x(bodyDragPosRef.current.x);
      rect.y(bodyDragPosRef.current.y);
    }
  });

  useLayoutEffect(() => {
    void syncLayoutKey;
    syncContent();
  }, [syncContent, syncLayoutKey]);

  const handleDragStart = () => {
    const rect = rectRef.current;
    if (!rect) return;
    isBodyDraggingRef.current = true;
    bodyDragPosRef.current = { x: rect.x(), y: rect.y() };
  };

  const handleDragMove = (e: Konva.KonvaEventObject<DragEvent>) => {
    const t = e.target;
    bodyDragPosRef.current = { x: t.x(), y: t.y() };
    syncContent();
  };

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    isBodyDraggingRef.current = false;
    onDragEnd(data.id, e.target.x(), e.target.y());
  };

  const showDesign =
    showWarpedImage &&
    data.visible &&
    data.blendingMode !== 'hollow' &&
    !!data.designImage &&
    !!designImg;
  const showPlaceholder = data.visible && data.blendingMode !== 'hollow' && !data.designImage;

  const getPlaceholderQuad = () => {
    const rect = rectRef.current;
    return rect ? computeLocalCorners(rect) : null;
  };

  return (
    <>
      <Rect
        ref={rectRef}
        id={data.id}
        name={`printArea_${data.id}`}
        x={data.left}
        y={data.top}
        width={data.width}
        height={data.height}
        scaleX={data.scaleX ?? 1}
        scaleY={effSY}
        rotation={effRot}
        skewX={skewDegToKonva(data.skewX ?? 0)}
        skewY={skewDegToKonva(data.skewY ?? 0)}
        opacity={(data.opacity ?? 100) / 100}
        visible={data.visible}
        draggable={!forceLocked && !data.locked}
        listening={!forceLocked && !data.locked}
        fill='transparent'
        strokeEnabled={false}
        onClick={(e) => onSelect(data.id, e)}
        onTap={(e) => onSelect(data.id, e)}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
      />

      {(showDesign || showPlaceholder) && (
        <Group
          ref={perspectiveGroupRef}
          x={data.left}
          y={data.top}
          rotation={effRot}
          scaleX={data.scaleX ?? 1}
          scaleY={effSY}
          skewX={skewDegToKonva(data.skewX ?? 0)}
          skewY={skewDegToKonva(data.skewY ?? 0)}
          opacity={(data.opacity ?? 100) / 100}
          listening={false}
          visible={data.visible}
          globalCompositeOperation={
            showPlaceholder || data.blendingMode === 'normal'
              ? 'source-over'
              : (data.blendingMode as GlobalCompositeOperation)
          }
        >
          {showPlaceholder ? (
            <PrintAreaPlaceholder getQuad={getPlaceholderQuad} />
          ) : (
            <KonvaImage
              ref={warpedImgRef}
              image={undefined}
              x={0}
              y={0}
              width={0}
              height={0}
              listening={false}
            />
          )}
        </Group>
      )}
    </>
  );
};
