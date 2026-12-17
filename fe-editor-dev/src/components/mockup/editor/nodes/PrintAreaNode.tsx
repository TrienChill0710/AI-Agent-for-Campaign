'use client';

import { useMemo, useRef, useCallback, useLayoutEffect, useEffect } from 'react';
import { Rect, Group, Text, Image as KonvaImage } from 'react-konva';
import useImage from 'use-image';
import type Konva from 'konva';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { useMockupEditorStore } from '@/stores/mockup';
import { MaskOverlay } from './MaskOverlay';
import { MaskedArtworkImage } from './MaskedArtworkImage';
import { layoutPrintAreaDesignImageInScaledGroup } from '@makeit-pod/core/placement/printAreaArtworkRect';
import { syncPrintAreaDesignImageForLiveRectScale } from '@/lib/editor/printAreaArtworkRect';
import { konvaSkewToDeg, skewDegToKonva } from '@makeit-pod/core/shared/geometry/skew';
import { normalizeRotationDeg } from '@makeit-pod/core/shared/geometry/normalizeRotationDeg';
import { matchPrintAreaFlipEncoding } from '@makeit-pod/core/mockup/transform/printAreaFlipEncoding';
import { getPrintAreaCompositeOperation } from '@/lib/editor/printAreaRender';
import { boxQuad } from '@makeit-pod/core/shared/geometry/homography';
import { PRINT_AREA_MIN_SIZE } from '@makeit-pod/core/mockup/model/defaults';
import { PRINT_AREA_FILL, PRINT_AREA_STROKE } from '@/constants/editor.constants';
import { PrintAreaPlaceholder } from './PrintAreaPlaceholder';
import { PrintAreaPolygonNode } from './PrintAreaPolygonNode';
import { usePerspectiveWarpRenderer } from './usePerspectiveWarpRenderer';
import {
  effectiveSkewRotation,
  effectiveSkewScaleY,
  getNextPerspectiveAfterResize,
  hasPrintAreaPerspective,
} from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';

interface Props {
  data: PrintAreaData;
  /** Khóa tạm thời (read-only) trong transform mode mà không clone data. */
  forceLocked?: boolean;
  onSelect: (id: string, e?: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onDragEnd: (id: string, x: number, y: number) => void;
  onTransformEnd: (id: string, attrs: Partial<PrintAreaData>) => void;
  onDragMove?: (id: string, node: Konva.Node) => void;
  onTransform?: (id: string, node: Konva.Node) => void;
  /** Sau mỗi lần mirror Rect → Group (drag/transform) — dùng để refresh overlay canvas (ví dụ skew pills). */
  onAfterRectContentSync?: () => void;
}

const ICON_FRAME = 24;
const TEXT_FONT_SIZE = 14;
const TEXT_LINE_HEIGHT = 20;
const TEXT_LINE_HEIGHT_EM = TEXT_LINE_HEIGHT / TEXT_FONT_SIZE;
const ICON_TEXT_GAP = 8;
const SPINNER_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${PRINT_AREA_STROKE}" stroke-width="3" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>`,
)}`;

export const PrintAreaNode = ({
  data,
  forceLocked = false,
  onSelect,
  onDragEnd,
  onTransformEnd,
  onDragMove,
  onTransform,
  onAfterRectContentSync,
}: Props) => {
  const isLocked = forceLocked || data.locked;
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const previewMask = useMockupEditorStore((s) => s.previewMask);
  const hasDesign = !!data.designImage;

  const hasPerspective = hasPrintAreaPerspective(data);

  const isMaskPreviewActive = selectedPrintAreaId === data.id && !!previewMask;
  // Memoize on the underlying values (data.masks identity, isMaskPreviewActive,
  // previewMask) so MaskedArtworkImage's effect doesn't re-run on unrelated
  // re-renders (selection/drag/etc.) when the mask set is unchanged.
  const renderedMasks = useMemo(() => {
    const preview =
      isMaskPreviewActive && previewMask && !data.masks?.some((mask) => mask.id === previewMask.id)
        ? [previewMask]
        : [];
    return [...(data.masks ?? []), ...preview];
  }, [data.masks, isMaskPreviewActive, previewMask]);

  // Rect is the Transformer target — explicit width/height gives Transformer a clean bounding box.
  const rectRef = useRef<Konva.Rect>(null);
  // contentRef Group mirrors Rect position/rotation/clip imperatively on every transform tick.
  const contentRef = useRef<Konva.Group>(null);
  // Track mask overlay nodes directly instead of `content.find('.maskOverlay')`
  // on every drag tick (avoids a name-based tree walk in the hot path).
  const maskOverlayRefs = useRef(new Map<string, Konva.Image>());
  const registerMaskOverlay = useCallback(
    (id: string) => (node: Konva.Image | null) => {
      if (node) {
        maskOverlayRefs.current.set(id, node);
      } else {
        maskOverlayRefs.current.delete(id);
      }
    },
    [],
  );
  const designImgRef = useRef<Konva.Image>(null);
  const perspectiveGroupRef = useRef<Konva.Group>(null);
  const spinnerRef = useRef<Konva.Image>(null);
  const loadingTextRef = useRef<Konva.Text>(null);

  const [spinnerIcon] = useImage(SPINNER_URL);
  const isDesignImageUploading = !!data.designImageUploading && !hasDesign;
  const [designImg] = useImage(data.designImage ?? '', 'anonymous');
  const {
    warpedImgRef,
    isPerspectiveTransformingRef,
    syncPerspectiveWarp,
    computePerspectiveCorners,
  } = usePerspectiveWarpRenderer({
    data,
    designImg: designImg as HTMLImageElement | undefined,
    hasPerspective,
    rectRef,
  });

  useLayoutEffect(() => {
    const rect = rectRef.current;
    if (!rect) return;
    if (!hasPerspective || !designImg || !data.perspective) return;
    const renderW = rect.width() * Math.max(1e-6, Math.abs(rect.scaleX()));
    const renderH = rect.height() * Math.max(1e-6, Math.abs(rect.scaleY()));
    syncPerspectiveWarp(renderW, renderH);
  }, [hasPerspective, designImg, data.perspective, syncPerspectiveWarp]);

  useEffect(() => {
    if (!spinnerIcon) return;
    const node = spinnerRef.current;
    if (!node || !isDesignImageUploading) return;
    let rafId: number;
    const start = performance.now();
    const tick = (now: number) => {
      node.rotation(((now - start) / 4) % 360);
      node.getLayer()?.batchDraw();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      // The Konva node may be reused by the placeholder/design branch on the
      // next render — reset imperative rotation so it isn't carried over.
      node.rotation(0);
    };
  }, [isDesignImageUploading, spinnerIcon]);

  const effRot = effectiveSkewRotation(data);
  const effSY = effectiveSkewScaleY(data);

  const getFlatPlaceholderQuad = () => {
    const rect = rectRef.current;
    return rect ? boxQuad(rect.width(), rect.height()) : null;
  };

  const getPerspectivePlaceholderQuad = () => {
    const rect = rectRef.current;
    if (!rect) return null;
    return computePerspectiveCorners(
      rect.width() * Math.max(1e-6, Math.abs(rect.scaleX())),
      rect.height() * Math.max(1e-6, Math.abs(rect.scaleY())),
    );
  };

  // Called on every onTransform + onDragMove tick.
  // Reads live Konva attrs from rectRef and pushes them to content siblings imperatively
  // so content stays in sync without waiting for React reconcile.
  const syncContent = () => {
    const rect = rectRef.current;
    if (!rect) return;

    const content = contentRef.current;
    const sx = rect.scaleX();
    const sy = rect.scaleY();
    const rw = rect.width();
    const rh = rect.height();

    if (content) {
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
    }

    const pg = perspectiveGroupRef.current;
    if (pg) {
      const isLivePerspectiveImageTransform = isPerspectiveTransformingRef.current && !!designImg;
      const absSx = Math.max(1e-6, Math.abs(sx));
      const absSy = Math.max(1e-6, Math.abs(sy));
      const renderW = rw * absSx;
      const renderH = rh * absSy;
      const quadRenderW = isLivePerspectiveImageTransform ? rw : renderW;
      const quadRenderH = isLivePerspectiveImageTransform ? rh : renderH;

      pg.x(rect.x());
      pg.y(rect.y());
      pg.rotation(rect.rotation());
      pg.skewX(rect.skewX());
      pg.skewY(rect.skewY());
      pg.scaleX(isLivePerspectiveImageTransform ? sx : sx < 0 ? -1 : 1);
      pg.scaleY(isLivePerspectiveImageTransform ? sy : sy < 0 ? -1 : 1);
      pg.clipX(0);
      pg.clipY(0);
      pg.clipWidth(quadRenderW);
      pg.clipHeight(quadRenderH);

      if (hasPerspective && designImg) {
        syncPerspectiveWarp(renderW, renderH, quadRenderW, quadRenderH);
      }
    }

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

    // Sync mask overlays to match current print area dimensions
    maskOverlayRefs.current.forEach((node) => {
      node.width(rw);
      node.height(rh);
    });
    if (isDesignImageUploading && spinnerRef.current) {
      const absSx = Math.abs(sx);
      const absSy = Math.abs(sy);
      const localIconW = ICON_FRAME / absSx;
      const localIconH = ICON_FRAME / absSy;
      const localGap = ICON_TEXT_GAP / absSy;
      const localTextH = TEXT_LINE_HEIGHT / absSy;
      const localBSY = (rh - (localIconH + localGap + localTextH)) / 2;
      spinnerRef.current.x(rw / 2);
      spinnerRef.current.y(localBSY + localIconH / 2);
      spinnerRef.current.width(localIconW);
      spinnerRef.current.height(localIconH);
      spinnerRef.current.offsetX(localIconW / 2);
      spinnerRef.current.offsetY(localIconH / 2);
      if (loadingTextRef.current) {
        loadingTextRef.current.y(localBSY + localIconH + localGap);
        loadingTextRef.current.scaleX(1 / absSx);
        loadingTextRef.current.scaleY(1 / absSy);
        loadingTextRef.current.width(rw * absSx);
        loadingTextRef.current.fontSize(TEXT_FONT_SIZE);
      }
    }

    rect.getLayer()?.batchDraw();
    onAfterRectContentSync?.();
  };

  const handleDragMove = (e: Konva.KonvaEventObject<DragEvent>) => {
    if (onDragMove) {
      onDragMove(data.id, e.target);
    }
    syncContent();
  };

  const handleTransform = () => {
    syncContent();
    if (onTransform && rectRef.current) {
      onTransform(data.id, rectRef.current);
    }
  };

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    onDragEnd(data.id, e.target.x(), e.target.y());
  };

  const handleTransformStart = () => {
    isPerspectiveTransformingRef.current = true;
  };

  const handleTransformEnd = () => {
    const node = rectRef.current;
    if (!node) return;

    const encoded = matchPrintAreaFlipEncoding(
      { scaleX: node.scaleX(), scaleY: node.scaleY(), rotation: node.rotation() },
      data.scaleX,
      effSY,
    );
    const sx = encoded.scaleX;
    const sy = encoded.scaleY;
    const psy = data.skewPresetScaleY ?? 1;
    // Use abs() so flipped PAs still get positive dimensions
    const newWidth = Math.max(PRINT_AREA_MIN_SIZE, node.width() * Math.abs(sx));
    const newHeight = Math.max(PRINT_AREA_MIN_SIZE, (node.height() * Math.abs(sy)) / psy);
    // Preserve the flip sign (±1) instead of resetting to 1
    const signX = sx < 0 ? -1 : 1;
    const signY = sy < 0 ? -1 : 1;

    // Normalize rect back to scale=±1 with explicit new dimensions,
    // then call syncContent once more so content matches before React reconciles.
    node.width(newWidth);
    node.height(newHeight);
    node.scaleX(signX);
    node.scaleY(signY * psy);

    const pr = data.skewPresetRotate ?? 0;
    const baseRotation = normalizeRotationDeg(encoded.rotation - pr);
    node.rotation(baseRotation + pr);
    isPerspectiveTransformingRef.current = false;
    syncContent();

    const nextPerspective = getNextPerspectiveAfterResize(data, newWidth, newHeight);

    onTransformEnd(data.id, {
      left: node.x(),
      top: node.y(),
      width: newWidth,
      height: newHeight,
      scaleX: signX,
      scaleY: signY,
      rotation: baseRotation,
      skewX: konvaSkewToDeg(node.skewX()),
      skewY: konvaSkewToDeg(node.skewY()),
      ...(nextPerspective ? { perspective: nextPerspective } : {}),
    });
  };

  // --- Polygon branch ---
  if (data.shape === 'polygon' && data.points && data.points.length >= 3) {
    return (
      <PrintAreaPolygonNode
        data={data}
        forceLocked={forceLocked}
        effectiveRotation={effRot}
        effectiveScaleY={effSY}
        onSelect={onSelect}
        onTransformEnd={onTransformEnd}
      />
    );
  }

  // --- Rectangle branch (default) ---
  const blockStartY = (data.height - (ICON_FRAME + ICON_TEXT_GAP + TEXT_LINE_HEIGHT)) / 2;

  return (
    <>
      {/* Transformer target — Rect has explicit width/height so bounding box is always correct. */}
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
        draggable={!isLocked}
        listening={!isLocked}
        fill={
          isDesignImageUploading && data.blendingMode !== 'hollow' && !hasPerspective
            ? PRINT_AREA_FILL
            : 'transparent'
        }
        strokeEnabled={false}
        onClick={(e) => onSelect(data.id, e)}
        onTap={(e) => onSelect(data.id, e)}
        onDragEnd={handleDragEnd}
        onDragMove={handleDragMove}
        onTransformStart={handleTransformStart}
        onTransform={handleTransform}
        onTransformEnd={handleTransformEnd}
      />

      {/* Content overlay — always mounted so contentRef is always valid.
          Position/clip synced imperatively via syncContent on every transform tick.
          Hollow mode: only the border is shown — content is hidden.
          Perspective + no-image: hidden here, rendered as projected polygon below. */}
      {data.visible && data.blendingMode !== 'hollow' && !hasPerspective && (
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
          {hasDesign && designImg && !hasPerspective ? (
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
                <>
                  {renderedMasks.length > 0 ? (
                    <MaskedArtworkImage
                      designImg={designImg as HTMLImageElement}
                      masks={renderedMasks}
                      width={data.width}
                      height={data.height}
                      scaleX={data.scaleX}
                      scaleY={effSY}
                      fillMode={data.artworkFillMode}
                      placement={data.artworkPlacement}
                    />
                  ) : (
                    <KonvaImage
                      key='design-image'
                      ref={designImgRef}
                      image={designImg}
                      x={layout.x}
                      y={layout.y}
                      width={layout.width}
                      height={layout.height}
                      listening={false}
                    />
                  )}
                </>
              );
            })()
          ) : (
            <>
              {isDesignImageUploading ? (
                <>
                  {spinnerIcon && (
                    <KonvaImage
                      key='spinner-icon'
                      ref={spinnerRef}
                      image={spinnerIcon}
                      x={data.width / 2}
                      y={blockStartY + ICON_FRAME / 2}
                      offsetX={ICON_FRAME / 2}
                      offsetY={ICON_FRAME / 2}
                      width={ICON_FRAME}
                      height={ICON_FRAME}
                      listening={false}
                    />
                  )}
                  <Text
                    ref={loadingTextRef}
                    x={0}
                    y={blockStartY + ICON_FRAME + ICON_TEXT_GAP}
                    width={data.width}
                    text='Uploading…'
                    align='center'
                    fill={PRINT_AREA_STROKE}
                    fontSize={TEXT_FONT_SIZE}
                    lineHeight={TEXT_LINE_HEIGHT_EM}
                    fontStyle='bold'
                    fontFamily='Inter, -apple-system, sans-serif'
                    listening={false}
                  />
                </>
              ) : (
                !hasDesign && <PrintAreaPlaceholder getQuad={getFlatPlaceholderQuad} />
              )}
              {renderedMasks.map((mask) => (
                <MaskOverlay
                  key={mask.id}
                  src={mask.src}
                  width={data.width}
                  height={data.height}
                  nodeRef={registerMaskOverlay(mask.id)}
                />
              ))}
            </>
          )}
        </Group>
      )}

      {data.visible && hasPerspective && (
        <Group
          ref={perspectiveGroupRef}
          x={data.left}
          y={data.top}
          rotation={effRot}
          scaleX={data.scaleX < 0 ? -1 : 1}
          scaleY={effSY < 0 ? -1 : 1}
          skewX={skewDegToKonva(data.skewX)}
          skewY={skewDegToKonva(data.skewY)}
          clipX={0}
          clipY={0}
          clipWidth={data.width * Math.max(1e-6, Math.abs(data.scaleX))}
          clipHeight={data.height * Math.max(1e-6, Math.abs(effSY))}
          opacity={(data.opacity ?? 100) / 100}
          listening={false}
          globalCompositeOperation={
            hasDesign ? getPrintAreaCompositeOperation(data.blendingMode) : 'source-over'
          }
        >
          {hasDesign && designImg && data.blendingMode !== 'hollow' && (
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

          {!hasDesign && !designImg && data.blendingMode !== 'hollow' && (
            <PrintAreaPlaceholder getQuad={getPerspectivePlaceholderQuad} />
          )}
        </Group>
      )}
    </>
  );
};
