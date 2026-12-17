'use client';

import { useRef } from 'react';
import { Rect, Group, Image as KonvaImage } from 'react-konva';
import useImage from 'use-image';
import type Konva from 'konva';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { PRINT_AREA_MIN_SIZE } from '@makeit-pod/core/mockup/model/defaults';
import { layoutPrintAreaDesignImageInScaledGroup } from '@makeit-pod/core/placement/printAreaArtworkRect';
import { syncPrintAreaDesignImageForLiveRectScale } from '@/lib/editor/printAreaArtworkRect';
import { konvaSkewToDeg, skewDegToKonva } from '@makeit-pod/core/shared/geometry/skew';
import { normalizeRotationDeg } from '@makeit-pod/core/shared/geometry/normalizeRotationDeg';
import { getPrintAreaCompositeOperation } from '@/lib/editor/printAreaRender';
import { boxQuad } from '@makeit-pod/core/shared/geometry/homography';
import { PA_HANDLE_BRAND, PA_TRANSFORM_BORDER_WIDTH } from '@/lib/editor/printAreaHandleStyles';
import {
  effectiveSkewRotation,
  effectiveSkewScaleY,
} from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';
import { PrintAreaPlaceholder } from './PrintAreaPlaceholder';

interface Props {
  data: PrintAreaData;
  /** Khóa tạm thời (read-only) trong transform mode mà không clone data. */
  forceLocked?: boolean;
  onSelect: (id: string, e?: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onDragEnd: (id: string, x: number, y: number) => void;
  onTransformEnd: (id: string, attrs: Partial<PrintAreaData>) => void;
  /** Sau mỗi lần mirror Rect → Group (drag/transform) — dùng để refresh overlay canvas (ví dụ skew pills). */
  onAfterRectContentSync?: () => void;
}

export const PrintAreaSkewNode = ({
  data,
  forceLocked = false,
  onSelect,
  onDragEnd,
  onTransformEnd,
  onAfterRectContentSync,
}: Props) => {
  const hasDesign = !!data.designImage;

  const rectRef = useRef<Konva.Rect>(null);
  const contentRef = useRef<Konva.Group>(null);
  const borderRef = useRef<Konva.Rect>(null);
  const designImgRef = useRef<Konva.Image>(null);

  const [designImg] = useImage(data.designImage ?? '', 'anonymous');

  const stableBorderWidth = PA_TRANSFORM_BORDER_WIDTH;
  const borderStroke = PA_HANDLE_BRAND;
  const borderDash: number[] = [];

  const effRot = effectiveSkewRotation(data);
  const effSY = effectiveSkewScaleY(data);

  const syncContent = () => {
    const rect = rectRef.current;
    if (!rect) return;

    const content = contentRef.current;
    const border = borderRef.current;
    if (content) {
      const sx = rect.scaleX();
      const sy = rect.scaleY();
      const rw = rect.width();
      const rh = rect.height();
      content.x(rect.x());
      content.y(rect.y());
      content.rotation(rect.rotation());
      content.skewX(rect.skewX());
      content.skewY(rect.skewY());
      content.scaleX(sx);
      content.scaleY(sy);
      content.clipX(0);
      content.clipY(0);
      content.clipWidth(rw);
      content.clipHeight(rh);

      if (designImgRef.current) {
        syncPrintAreaDesignImageForLiveRectScale(
          designImgRef.current,
          rw,
          rh,
          sx,
          sy,
          data.artworkFillMode,
          data.artworkPlacement,
        );
      }
    }

    if (border) {
      border.x(rect.x());
      border.y(rect.y());
      border.width(rect.width());
      border.height(rect.height());
      border.scaleX(rect.scaleX());
      border.scaleY(rect.scaleY());
      border.rotation(rect.rotation());
      border.skewX(rect.skewX());
      border.skewY(rect.skewY());
      border.opacity(rect.opacity());
      border.visible(rect.visible());
    }

    rect.getLayer()?.batchDraw();
    onAfterRectContentSync?.();
  };

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    onDragEnd(data.id, e.target.x(), e.target.y());
  };

  const handleTransformEnd = () => {
    const node = rectRef.current;
    if (!node) return;

    const sx = node.scaleX();
    const sy = node.scaleY();
    const newWidth = Math.max(PRINT_AREA_MIN_SIZE, node.width() * Math.abs(sx));
    const newHeight = Math.max(PRINT_AREA_MIN_SIZE, node.height() * Math.abs(sy));
    const signX = sx < 0 ? -1 : 1;
    const signY = sy < 0 ? -1 : 1;

    node.width(newWidth);
    node.height(newHeight);
    node.scaleX(signX);
    node.scaleY(signY);

    const pr = data.skewPresetRotate ?? 0;
    const baseRotation = normalizeRotationDeg(node.rotation() - pr);
    node.rotation(baseRotation + pr);
    syncContent();

    onTransformEnd(data.id, {
      left: node.x(),
      top: node.y(),
      width: newWidth,
      height: newHeight,
      scaleX: signX,
      scaleY: signY,
      rotation: baseRotation,
      skewX: Math.round(konvaSkewToDeg(node.skewX())),
      skewY: Math.round(konvaSkewToDeg(node.skewY())),
    });
  };

  const showContent = data.visible && data.blendingMode !== 'hollow' && (!hasDesign || designImg);

  const getPlaceholderQuad = () => {
    const rect = rectRef.current;
    return rect ? boxQuad(rect.width(), rect.height()) : null;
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
        scaleX={data.scaleX}
        scaleY={effSY}
        rotation={effRot}
        skewX={skewDegToKonva(data.skewX)}
        skewY={skewDegToKonva(data.skewY)}
        opacity={(data.opacity ?? 100) / 100}
        visible={data.visible}
        draggable={!forceLocked && !data.locked}
        listening={!forceLocked && !data.locked}
        fill='transparent'
        strokeEnabled={false}
        onClick={(e) => onSelect(data.id, e)}
        onTap={(e) => onSelect(data.id, e)}
        onDragEnd={handleDragEnd}
        onDragMove={syncContent}
        onTransform={syncContent}
        onTransformEnd={handleTransformEnd}
      />

      {showContent ? (
        <Group
          ref={contentRef}
          x={data.left}
          y={data.top}
          rotation={effRot}
          scaleX={data.scaleX}
          scaleY={effSY}
          skewX={skewDegToKonva(data.skewX)}
          skewY={skewDegToKonva(data.skewY)}
          opacity={(data.opacity ?? 100) / 100}
          clipX={0}
          clipY={0}
          clipWidth={data.width}
          clipHeight={data.height}
          listening={false}
          globalCompositeOperation={
            hasDesign ? getPrintAreaCompositeOperation(data.blendingMode) : 'source-over'
          }
        >
          {!designImg ? (
            <PrintAreaPlaceholder getQuad={getPlaceholderQuad} />
          ) : (
            (() => {
              const imgW = (designImg as HTMLImageElement).naturalWidth;
              const imgH = (designImg as HTMLImageElement).naturalHeight;
              const layout = layoutPrintAreaDesignImageInScaledGroup(
                data.width,
                data.height,
                data.scaleX,
                effSY,
                imgW,
                imgH,
                data.artworkFillMode,
                data.artworkPlacement,
              );
              return (
                <KonvaImage
                  ref={designImgRef}
                  image={designImg}
                  x={layout.x}
                  y={layout.y}
                  width={layout.width}
                  height={layout.height}
                  listening={false}
                />
              );
            })()
          )}
        </Group>
      ) : null}

      <Rect
        ref={borderRef}
        x={data.left}
        y={data.top}
        width={data.width}
        height={data.height}
        scaleX={data.scaleX}
        scaleY={effSY}
        rotation={effRot}
        skewX={skewDegToKonva(data.skewX)}
        skewY={skewDegToKonva(data.skewY)}
        opacity={(data.opacity ?? 100) / 100}
        visible={data.visible}
        listening={false}
        fillEnabled={false}
        stroke={borderStroke}
        strokeWidth={stableBorderWidth}
        strokeScaleEnabled={false}
        strokeEnabled
        dash={borderDash}
      />
    </>
  );
};
