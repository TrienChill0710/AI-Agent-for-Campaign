'use client';

import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import type Konva from 'konva';
import type { PrintAreaData, WarpData } from '@makeit-pod/core/mockup/model/mockup';
import { Group, Image as KonvaImage, Rect } from 'react-konva';
import { PRINT_AREA_MIN_SIZE } from '@makeit-pod/core/mockup/model/defaults';
import { getPrintAreaCompositeOperation } from '@/lib/editor/printAreaRender';
import { skewDegToKonva } from '@makeit-pod/core/shared/geometry/skew';
import { computeBitmapCompensation } from '@makeit-pod/core/mockup/warp/computeBitmapCompensation';
import type { RenderedWarpBitmap } from '@/lib/editor/warp/renderWarpMeshToCanvas';
import { useWarpNodeSelection, useWarpRenderedCanvas } from '@/hooks/editor/warp';
import {
  applyLinear,
  printAreaLinearAttrs,
  type LinearAttrs,
  type WarpBounds,
} from '@/lib/editor/warp/warpBounds';

interface PrintAreaWarpNodeProps {
  data?: PrintAreaData;
  warpData?: WarpData;
  /** Khóa tạm thời (read-only) trong transform mode mà không clone data. */
  forceLocked?: boolean;
  onSelect?: (id: string, e?: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onDragEnd?: (id: string, x: number, y: number) => void;
  onTransformEnd?: (id: string, attrs: Partial<PrintAreaData>) => void;
  onDragMove?: (id: string, node: Konva.Node) => void;
  onTransform?: (id: string, node: Konva.Node) => void;
}

const nodeLinearAttrs = (node: Konva.Node): LinearAttrs => ({
  rotation: node.rotation(),
  skewX: node.skewX(),
  skewY: node.skewY(),
  scaleX: node.scaleX(),
  scaleY: node.scaleY(),
});

export const PrintAreaWarpNode = ({
  data: overrideData,
  warpData,
  forceLocked = false,
  onSelect,
  onDragEnd,
  onTransformEnd,
  onDragMove,
  onTransform,
}: PrintAreaWarpNodeProps = {}) => {
  const {
    printArea: data,
    warpedCanvas,
    hasDesign,
    renderForLiveSize,
    outputSpace,
    surfaceBounds,
  } = useWarpRenderedCanvas(
    overrideData
      ? {
          printArea: overrideData,
          warpValues: warpData?.sliders,
          warpMeshHandles: warpData?.meshHandles,
          warpSourceMeshHandles: warpData?.sourceMeshHandles ?? [],
          warpMeshTriangles: warpData?.meshTriangles ?? [],
          warpMeshEdges: warpData?.meshEdges ?? [],
          warpAnchors: warpData?.anchors,
        }
      : undefined,
  );
  const rectRef = useRef<Konva.Rect>(null);
  const contentRef = useRef<Konva.Group>(null);
  const warpedImageRef = useRef<Konva.Image>(null);
  const { selectWarpPrintArea } = useWarpNodeSelection(data?.id ?? null);

  const frameWidth = data?.width ?? 0;
  const frameHeight = data?.height ?? 0;
  const bounds = useMemo<WarpBounds>(
    () =>
      overrideData && surfaceBounds
        ? surfaceBounds
        : { x: 0, y: 0, width: frameWidth, height: frameHeight },
    [frameHeight, frameWidth, overrideData, surfaceBounds],
  );
  const geometryRef = useRef({ bounds, frameWidth, frameHeight });
  geometryRef.current = { bounds, frameWidth, frameHeight };

  const getFrame = useCallback((rect: Konva.Node) => {
    const geometry = geometryRef.current;
    const ratioX = rect.width() / Math.max(1e-6, geometry.bounds.width);
    const ratioY = rect.height() / Math.max(1e-6, geometry.bounds.height);
    const offset = applyLinear(nodeLinearAttrs(rect), {
      x: geometry.bounds.x * ratioX,
      y: geometry.bounds.y * ratioY,
    });
    return {
      x: rect.x() - offset.x,
      y: rect.y() - offset.y,
      width: geometry.frameWidth * ratioX,
      height: geometry.frameHeight * ratioY,
    };
  }, []);

  const getScaledFrameSize = useCallback(
    (rect: Konva.Node) => {
      const frame = getFrame(rect);
      const boxWidth = rect.width() * Math.abs(rect.scaleX());
      const boxHeight = rect.height() * Math.abs(rect.scaleY());
      return {
        width:
          (frame.width * Math.abs(rect.scaleX()) * Math.max(PRINT_AREA_MIN_SIZE, boxWidth)) /
          Math.max(1e-6, boxWidth),
        height:
          (frame.height * Math.abs(rect.scaleY()) * Math.max(PRINT_AREA_MIN_SIZE, boxHeight)) /
          Math.max(1e-6, boxHeight),
      };
    },
    [getFrame],
  );

  // The warp bitmap is produced asynchronously (useWarpRenderedCanvas), so
  // after a resize commit there is a frame gap where data.width/height are
  // already the new values but the bitmap is still the one rendered for the
  // old frame. Track the bitmap currently shown plus the frame it was
  // rendered for, and compensate the image node by the FRAME ratio so the
  // stale bitmap keeps filling the frame exactly until the new bitmap
  // arrives (no flicker / wrong scale flash). The bitmap lives in
  // print-area-local coordinates, so scaling by its own bbox ratio would
  // squish any mesh whose bounds deviate from the frame (overflow/underflow).
  // Runs in useLayoutEffect so it lands before paint and after react-konva
  // has applied the commit's props to the Konva nodes.
  const bitmapIdentityRef = useRef<RenderedWarpBitmap | null>(null);
  const renderedFrameRef = useRef({ width: 0, height: 0 });
  // True when the CURRENT bitmap was baked at the LIVE display size (resize
  // drag). Tagged in the identity effect from outputSpace, which the hook
  // publishes together with the bitmap, so it is always paired with the
  // bitmap — never ahead of it like the mutable live-scale flag would be.
  const isLiveBitmapRef = useRef(false);

  const applyBitmapCompensation = useCallback((frameWidth: number, frameHeight: number) => {
    const img = warpedImageRef.current;
    const bd = bitmapIdentityRef.current;
    if (!img || !bd) return;
    const sx = Math.max(1e-6, Math.abs(rectRef.current?.scaleX() ?? 1));
    const sy = Math.max(1e-6, Math.abs(rectRef.current?.scaleY() ?? 1));
    if (isLiveBitmapRef.current) {
      // The bitmap is baked at the LIVE display size (same layout/crop the
      // commit will produce) but positioned in print-area-local coordinates,
      // so divide by the group scale — the group re-applies it and the
      // bitmap displays at exactly its baked size.
      img.x(bd.x / sx);
      img.y(bd.y / sy);
      img.scaleX(1);
      img.scaleY(1);
      img.width(bd.width / sx);
      img.height(bd.height / sy);
      return;
    }
    const comp = computeBitmapCompensation(bd, renderedFrameRef.current, {
      width: frameWidth,
      height: frameHeight,
    });
    img.x(comp.x);
    img.y(comp.y);
    img.scaleX(comp.scaleX);
    img.scaleY(comp.scaleY);
    img.width(comp.width);
    img.height(comp.height);
  }, []);

  const syncContent = useCallback(() => {
    const rect = rectRef.current;
    const content = contentRef.current;
    if (!rect || !content) return;

    const frame = getFrame(rect);
    content.x(frame.x);
    content.y(frame.y);
    content.rotation(rect.rotation());
    content.scaleX(rect.scaleX());
    content.scaleY(rect.scaleY());
    content.skewX(rect.skewX());
    content.skewY(rect.skewY());

    applyBitmapCompensation(frame.width, frame.height);
  }, [applyBitmapCompensation, getFrame]);

  useLayoutEffect(() => {
    const img = warpedImageRef.current;
    if (!img) return;

    if (warpedCanvas && warpedCanvas !== bitmapIdentityRef.current) {
      bitmapIdentityRef.current = warpedCanvas;
      renderedFrameRef.current = { width: data?.width ?? 0, height: data?.height ?? 0 };
      isLiveBitmapRef.current = outputSpace === 'live';
      img.image(warpedCanvas.canvas);
    }

    applyBitmapCompensation(data?.width ?? 0, data?.height ?? 0);
    img.getLayer()?.batchDraw();
  }, [data?.height, data?.width, warpedCanvas, outputSpace, applyBitmapCompensation]);

  useLayoutEffect(() => {
    syncContent();
  }, [syncContent]);

  if (!data) return null;

  const boundsOffset = applyLinear(printAreaLinearAttrs(data), bounds);

  return (
    <>
      <Rect
        ref={rectRef}
        id={data.id}
        name={`printArea_${data.id}`}
        x={data.left + boundsOffset.x}
        y={data.top + boundsOffset.y}
        width={bounds.width}
        height={bounds.height}
        scaleX={data.scaleX}
        scaleY={data.scaleY}
        rotation={data.rotation}
        skewX={skewDegToKonva(data.skewX)}
        skewY={skewDegToKonva(data.skewY)}
        opacity={(data.opacity ?? 100) / 100}
        visible={data.visible}
        draggable={!forceLocked && !data.locked && !!onDragEnd}
        listening={!forceLocked && !data.locked}
        fill='transparent'
        stroke='transparent'
        onClick={(e) => (onSelect ? onSelect(data.id, e) : selectWarpPrintArea())}
        onTap={(e) => (onSelect ? onSelect(data.id, e) : selectWarpPrintArea())}
        onDragMove={(e) => {
          // The drag-move callback snaps the node, so the content follows afterwards.
          onDragMove?.(data.id, e.target);
          syncContent();
        }}
        onDragEnd={(e) => {
          syncContent();
          const frame = getFrame(e.target);
          onDragEnd?.(data.id, frame.x, frame.y);
        }}
        onTransform={(e) => {
          syncContent();
          const liveSize = getScaledFrameSize(e.target);
          renderForLiveSize(liveSize.width, liveSize.height);
          onTransform?.(data.id, e.target);
        }}
        onTransformEnd={(e) => {
          const node = e.target as Konva.Rect;
          const nextScaleX = node.scaleX();
          const nextScaleY = node.scaleY();
          const { width: nextWidth, height: nextHeight } = getScaledFrameSize(node);

          node.width((bounds.width * nextWidth) / Math.max(1e-6, data.width));
          node.height((bounds.height * nextHeight) / Math.max(1e-6, data.height));
          node.scaleX(nextScaleX < 0 ? -1 : 1);
          node.scaleY(nextScaleY < 0 ? -1 : 1);
          syncContent();
          const frame = getFrame(node);

          onTransformEnd?.(data.id, {
            left: frame.x,
            top: frame.y,
            width: nextWidth,
            height: nextHeight,
            rotation: node.rotation(),
            scaleX: node.scaleX(),
            scaleY: node.scaleY(),
          });
        }}
      />

      {data.visible && data.blendingMode !== 'hollow' && (
        <Group
          ref={contentRef}
          x={data.left}
          y={data.top}
          rotation={data.rotation}
          scaleX={data.scaleX}
          scaleY={data.scaleY}
          skewX={skewDegToKonva(data.skewX)}
          skewY={skewDegToKonva(data.skewY)}
          opacity={(data.opacity ?? 100) / 100}
          listening={false}
          globalCompositeOperation={
            hasDesign ? getPrintAreaCompositeOperation(data.blendingMode) : 'source-over'
          }
        >
          {warpedCanvas && (
            <KonvaImage
              ref={warpedImageRef}
              image={warpedCanvas.canvas}
              x={warpedCanvas.x}
              y={warpedCanvas.y}
              width={warpedCanvas.width}
              height={warpedCanvas.height}
            />
          )}
        </Group>
      )}
    </>
  );
};
