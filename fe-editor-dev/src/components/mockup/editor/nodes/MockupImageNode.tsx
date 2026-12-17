'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Group, Image as KonvaImage, Rect } from 'react-konva';
import useImage from 'use-image';
import type Konva from 'konva';
import { PRINT_AREA_MIN_SIZE } from '@makeit-pod/core/mockup/model/defaults';
import { EditMode } from '@/enums/global.enum';
import { computeMockupImageFit } from '@makeit-pod/core/shared/geometry/fit';
import { resolveMockupFrameRect } from '@makeit-pod/core/mockup/transform/mockupImageLayout';
import { useMockupEditorStore } from '@/stores/mockup';
import { MaskedArtworkImage } from './MaskedArtworkImage';

export const MOCKUP_IMAGE_NODE_ID = 'mockup-image-node';

interface MockupImageNodeProps {
  src: string | null;
  width: number;
  height: number;
  onSelect: () => void;
  onImageReady?: () => void;
  onImageError?: () => void;
  onDragEnd?: (x: number, y: number) => void;
  onDragMove?: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onTransform?: (e: Konva.KonvaEventObject<Event>) => void;
  onTransformEnd?: (attrs: {
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
  }) => void;
}

/**
 * Interactive mockup image node — follows the same Rect + content Group pattern
 * as PrintAreaNode so that globalCompositeOperation (blending mode) works correctly.
 *
 * Structure (siblings on the same Layer):
 *   1. Rect — Transformer target, draggable, invisible. Defines the frame.
 *   2. Group — content overlay with clip & globalCompositeOperation.
 *      Position synced imperatively from Rect via syncContent().
 *
 * This avoids wrapping everything in a parent Group which would create an
 * off-screen buffer and break canvas blending modes.
 */
export const MockupImageNode = ({
  src,
  width,
  height,
  onSelect,
  onImageReady,
  onImageError,
  onDragEnd,
  onDragMove,
  onTransform,
  onTransformEnd,
}: MockupImageNodeProps) => {
  const rectRef = useRef<Konva.Rect>(null);
  const contentRef = useRef<Konva.Group>(null);
  const imageRef = useRef<Konva.Image>(null);

  const selectedNodeId = useMockupEditorStore((s) => s.selectedNodeId);
  const mockupTransform = useMockupEditorStore((s) => s.mockupImageTransform);
  const previewMask = useMockupEditorStore((s) => s.previewMask);
  const isWarpMode = useMockupEditorStore((s) => s.rightPanelMode === EditMode.WARP);
  const { opacity, blendingMode, fillMode, rotation, scaleX, scaleY } = mockupTransform;
  const frameW = mockupTransform.width;
  const frameH = mockupTransform.height;
  const isMaskPreviewActive = selectedNodeId === MOCKUP_IMAGE_NODE_ID && !!previewMask;

  // Memoize on the underlying values (masks identity, isMaskPreviewActive,
  // previewMask) so MaskedArtworkImage's effect doesn't re-run on unrelated
  // re-renders (selection/drag/etc.) when the mask set is unchanged.
  const renderedMasks = useMemo(() => {
    const preview =
      isMaskPreviewActive &&
      previewMask &&
      !mockupTransform.masks?.some((m) => m.id === previewMask.id)
        ? [previewMask]
        : [];
    return [...(mockupTransform.masks ?? []), ...preview];
  }, [mockupTransform.masks, isMaskPreviewActive, previewMask]);
  const { x: storeX, y: storeY } = resolveMockupFrameRect(width, height, {
    x: mockupTransform.x,
    y: mockupTransform.y,
    width: frameW,
    height: frameH,
  });

  const [image, imageStatus] = useImage(src ?? '', 'anonymous');

  useEffect(() => {
    if (src && image) onImageReady?.();
  }, [image, onImageReady, src]);

  useEffect(() => {
    if (src && imageStatus === 'failed') onImageError?.();
  }, [imageStatus, onImageError, src]);

  // Imperatively sync content Group position/clip from Rect (Transformer target)
  const syncContent = useCallback(() => {
    const rect = rectRef.current;
    const content = contentRef.current;
    if (!rect || !content) return;

    const sx = rect.scaleX();
    const sy = rect.scaleY();
    const w = rect.width() * Math.abs(sx);
    const h = rect.height() * Math.abs(sy);
    // The plain image is re-fitted to the scaled frame below, so the group only
    // keeps the flip sign; masked content is not re-fitted live and scales with the group.
    const refitsImage = !!imageRef.current && !!image;

    content.x(rect.x());
    content.y(rect.y());
    content.rotation(rect.rotation());
    content.scaleX(refitsImage ? Math.sign(sx) || 1 : sx);
    content.scaleY(refitsImage ? Math.sign(sy) || 1 : sy);
    content.clipX(0);
    content.clipY(0);
    content.clipWidth(refitsImage ? w : rect.width());
    content.clipHeight(refitsImage ? h : rect.height());

    if (imageRef.current && image) {
      const imgWidth = (image as HTMLImageElement).naturalWidth || image.width;
      const imgHeight = (image as HTMLImageElement).naturalHeight || image.height;
      const fm = useMockupEditorStore.getState().mockupImageTransform.fillMode;
      const fit = computeMockupImageFit(w, h, imgWidth, imgHeight, fm);

      imageRef.current.crop(fit.crop ?? { x: 0, y: 0, width: imgWidth, height: imgHeight });
      imageRef.current.x(fit.x);
      imageRef.current.y(fit.y);
      imageRef.current.width(fit.width);
      imageRef.current.height(fit.height);
    }

    content.getLayer()?.batchDraw();
  }, [image]);

  if (!src || !image) {
    return (
      <Rect
        id={MOCKUP_IMAGE_NODE_ID}
        x={storeX}
        y={storeY}
        width={frameW}
        height={frameH}
        rotation={rotation}
        fill='transparent'
        onClick={onSelect}
        onTap={onSelect}
      />
    );
  }

  const imgWidth = image.naturalWidth || image.width;
  const imgHeight = image.naturalHeight || image.height;

  // Initial image layout
  const imgFit = computeMockupImageFit(frameW, frameH, imgWidth, imgHeight, fillMode);
  const imgCrop = imgFit.crop ?? { x: 0, y: 0, width: imgWidth, height: imgHeight };

  const compositeOp = blendingMode === 'normal' ? 'source-over' : blendingMode;

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    const node = e.target;
    onDragEnd?.(node.x(), node.y());
  };

  const handleTransformEnd = () => {
    const rect = rectRef.current;
    if (!rect) return;

    const sx = rect.scaleX();
    const sy = rect.scaleY();
    // Preserve flip sign (±1) like PrintAreaNode does
    const signX = sx < 0 ? -1 : 1;
    const signY = sy < 0 ? -1 : 1;
    const newWidth = Math.max(PRINT_AREA_MIN_SIZE, Math.round(frameW * Math.abs(sx)));
    const newHeight = Math.max(PRINT_AREA_MIN_SIZE, Math.round(frameH * Math.abs(sy)));

    // Normalize rect back to scale=±1 with explicit new dimensions
    rect.width(newWidth);
    rect.height(newHeight);
    rect.scaleX(signX);
    rect.scaleY(signY);

    onTransformEnd?.({
      x: rect.x(),
      y: rect.y(),
      width: newWidth,
      height: newHeight,
      rotation: rect.rotation(),
    });

    // Update scaleX/scaleY in store for flip/rotate transforms - preserve sign
    useMockupEditorStore.setState((s) => ({
      mockupImageTransform: {
        ...s.mockupImageTransform,
        scaleX: signX,
        scaleY: signY,
      },
    }));

    syncContent();
  };

  return (
    <>
      {/* Transformer target — Rect with explicit width/height, draggable.
           scaleX/scaleY are passed as props (same as PrintAreaNode) so the
           Transformer sees the correct bounds for flipped/hosted nodes. */}
      <Rect
        ref={rectRef}
        id={MOCKUP_IMAGE_NODE_ID}
        x={storeX}
        y={storeY}
        width={frameW}
        height={frameH}
        scaleX={scaleX}
        scaleY={scaleY}
        rotation={rotation}
        fill='transparent'
        draggable={!isWarpMode}
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={isWarpMode ? undefined : handleDragEnd}
        onDragMove={(e) => {
          if (!isWarpMode) {
            syncContent();
            onDragMove?.(e);
          }
        }}
        onTransform={(e) => {
          if (!isWarpMode) {
            syncContent();
            onTransform?.(e);
          }
        }}
        onTransformEnd={isWarpMode ? undefined : handleTransformEnd}
      />

      {/* Content overlay — same pattern as PrintAreaNode:
          sibling Group with clip + globalCompositeOperation.
          Position/scale synced imperatively from Rect via syncContent(). */}
      <Group
        ref={contentRef}
        x={storeX}
        y={storeY}
        rotation={rotation}
        scaleX={scaleX}
        scaleY={scaleY}
        clipX={0}
        clipY={0}
        clipWidth={frameW}
        clipHeight={frameH}
        opacity={opacity / 100}
        listening={false}
        globalCompositeOperation={compositeOp as GlobalCompositeOperation}
      >
        {renderedMasks.length > 0 && image ? (
          <MaskedArtworkImage
            designImg={image as HTMLImageElement}
            masks={renderedMasks}
            width={frameW}
            height={frameH}
            scaleX={scaleX}
            scaleY={scaleY}
            fillMode={fillMode}
            placement='center'
          />
        ) : (
          <KonvaImage
            ref={imageRef}
            image={image}
            x={imgFit.x}
            y={imgFit.y}
            width={imgFit.width}
            height={imgFit.height}
            crop={imgCrop}
            perfectDrawEnabled={false}
          />
        )}
      </Group>
    </>
  );
};

export default MockupImageNode;
