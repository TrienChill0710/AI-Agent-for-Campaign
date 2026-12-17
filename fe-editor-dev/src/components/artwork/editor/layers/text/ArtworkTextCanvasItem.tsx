'use client';

import type Konva from 'konva';
import { isArchWarp } from '@/components/artwork/editor/layers/text/artworkTextEditHelpers';
import type React from 'react';
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Group, Rect } from 'react-konva';
import ArtworkHoverBorder from '@/components/artwork/editor/chrome/ArtworkHoverBorder';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import ArtworkTextRenderNode from '@/components/artwork/editor/layers/textRender/ArtworkTextRenderNode';
import ArtworkTextSelectionChrome from '@/components/artwork/editor/layers/text/ArtworkTextSelectionChrome';
import CircleWarpEditOverlay from '@/components/artwork/editor/layers/specialText/CircleWarpEditOverlay';
import DistortWarpEditOverlay from '@/components/artwork/editor/layers/specialText/DistortWarpEditOverlay';
import { useLayerHoverSync } from '@/hooks/artwork/editor/useLayerHoverSync';
import { useIsSelectOnlyWhen } from '@/hooks/artwork/editor/useSharedLayerPickMode';
import { letterSpacingToPx } from '@makeit-pod/core/artwork/engines/text/letterSpacing';
import type {
  ArtworkTextCircleWarpPayload,
  ArtworkTextDistortWarpPayload,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { useFitLayoutSync } from '@/hooks/artwork/editor/warpText/useFitLayoutSync';
import { useArtworkTextItemDrag } from '@/hooks/artwork/editor/warpText/useArtworkTextItemDrag';
import { useArtworkTextWarpState } from '@/hooks/artwork/editor/warpText/useArtworkTextWarpState';
import { useArtworkTextResize } from '@/hooks/artwork/editor/warpText/useArtworkTextResize';
import { useTextDragPreview } from '@/hooks/artwork/editor/warpText/useTextDragPreview';
import { textDragPreviewApplies } from '@/lib/artwork/warpText/textDragPreview';
import { applyTextResize } from '@makeit-pod/core/artwork/layers/text/commands';
import { getTextLayerFramePadding } from '@makeit-pod/core/artwork/layers/text/textFrame';
import { useArtworkTextFrameGeometry } from '@/hooks/artwork/editor/warpText/useArtworkTextFrameGeometry';
import { areTextCanvasItemPropsEqual } from '@/components/artwork/editor/layers/shared/canvasItemPropsEqual';
import { useTextEffectPreview } from '@/hooks/artwork/editor/useTextEffectPreview';
import {
  isAutoHeightText,
  plainTextLayoutSignature,
} from '@makeit-pod/core/artwork/layers/text/textLayoutMode';
import {
  hasActiveTextAffixes,
  withTextAffixes,
} from '@makeit-pod/core/artwork/layers/text/textAffix';
import { isNodeLocked } from '@makeit-pod/core/artwork/engines/scene/visibility';
import { isSharedLayer } from '@makeit-pod/core/artwork/model/sharedLayer';
import { editModelOf } from '@/components/artwork/editor/textWarps/editModel';
import { artworkTextWarps } from '@/lib/artwork/layerSet';
import { PA_HANDLE_BRAND, PA_HANDLE_SHARED } from '@/lib/editor/printAreaHandleStyles';
import { MIN_CONTENT_SIZE } from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';

export { clampTextBoxToBoard } from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';
type ArtworkTextCanvasItemProps = {
  layoutId: string;
  layer: ArtworkTextLayer;
  isSelected: boolean;
  isMultiSelected?: boolean;
  isEditing: boolean;
  caretIndex?: number | null;
  selectionEnd?: number | null;
  // Live content size (plain-text measure) of this distort layer while editing, so
  // the frame extends with the typed text. On commit the mesh is rescaled to the
  // same width, so the warped frame matches and stays in sync with the other modes.
  distortEditSize?: { width: number; height: number } | null;
  zoom?: number;
  /** Sum of object-group ancestor rotations, when rendered inside an entered group. Lets the
   * selection chrome un-rotate pointer deltas by the layer's world rotation so resize/rotate
   * stay correct under a rotated parent. 0 for a top-level layer. */
  ancestorRotation?: number;
  onSelect: (layerId: string, isShift: boolean) => void;
  onMove: (
    layerId: string,
    x: number,
    y: number,
  ) => { layoutId: string; x: number; y: number } | null;
  onEditStart: (layerId: string) => void;
  onDragStart?: (layerId: string, isSelected: boolean) => void;
  onDragCommit?: (
    layerId: string,
    draggedMove?: { layoutId: string; x: number; y: number; isText: boolean },
  ) => void;
  /** Commit the selection to the store on drag end (see useArtworkTextItemDrag). */
  onDragEndSelect?: (layerId: string) => void;
  onDragStateChange?: (isDragging: boolean) => void;
  // Fires on every drag-move of the layer group with the effective board-local
  // coordinates (what xCoordinate/yCoordinate would be after drop). Used by
  // the floating toolbar to follow the layer in real-time without React re-renders
  // and to imperatively move co-selected siblings.
  onLayerDragMove?: (layerId: string, effectiveX: number, effectiveY: number) => void;
  onSnapDragMove?: (
    layerId: string,
    x: number,
    y: number,
    frame?: { x: number; y: number; width: number; height: number },
  ) => { x: number; y: number } | null;
  // Reports the distort frame's shift relative to the un-warped origin, so the
  // edit textarea can be positioned inside the (warped) distort selection frame.
  // Same shift the Konva frame applies via frameShiftX/frameShiftY.
  onDistortFrameShift?: (layerId: string, shiftX: number, shiftY: number) => void;
  onContextMenu?: (layerId: string, event: Konva.KonvaEventObject<MouseEvent>) => void;
};

const ArtworkTextCanvasItem = memo(function ArtworkTextCanvasItem({
  layoutId,
  layer: layerProp,
  isSelected,
  isMultiSelected = false,
  isEditing,
  caretIndex = null,
  selectionEnd = null,
  distortEditSize,
  zoom,
  ancestorRotation = 0,
  onSelect,
  onMove,
  onEditStart,
  onLayerDragMove,
  onSnapDragMove,
  onDistortFrameShift,
  onDragStart: onDragStartProp,
  onDragCommit,
  onDragEndSelect,
  onDragStateChange,
  onContextMenu,
}: ArtworkTextCanvasItemProps): React.ReactElement {
  const groupRef = useRef<Konva.Group | null>(null);

  // A warped text's handle drag (circle handles, mesh box resize) edits this layer outside
  // the store until it ends. An undo that changes the warp type mid-drag outranks it.
  const dragPreview = useTextDragPreview(layerProp.id, layerProp.warp.type !== 'none');
  const layer = useMemo(() => {
    const shown = isEditing ? layerProp : withTextAffixes(layerProp);
    return dragPreview && textDragPreviewApplies(shown, dragPreview)
      ? applyTextResize(shown, dragPreview)
      : shown;
  }, [layerProp, isEditing, dragPreview]);
  const { isHovered } = useLayerHoverSync(layer.id);

  const scaleTextSizingText = useMemo(
    () =>
      isEditing && layerProp.layout.mode === 'scale-text' && hasActiveTextAffixes(layerProp)
        ? withTextAffixes(layerProp).content.text
        : undefined,
    [layerProp, isEditing],
  );
  const isLayerLocked = isNodeLocked(layer);

  const warp = useArtworkTextWarpState({ layoutId, layer });
  const effectPreview = useTextEffectPreview(layer.id, layer.warp.type === 'none');
  const effectPreviewLayer = useMemo<ArtworkTextLayer>(() => {
    if (!effectPreview || layer.warp.type !== 'none') return layer;
    return {
      ...layer,
      stroke: effectPreview.stroke ? { ...layer.stroke, ...effectPreview.stroke } : layer.stroke,
      shadow: effectPreview.shadow ? { ...layer.shadow, ...effectPreview.shadow } : layer.shadow,
      pattern: effectPreview.pattern
        ? { ...layer.pattern, ...effectPreview.pattern }
        : layer.pattern,
    };
  }, [effectPreview, layer]);

  const isDistortWarp = effectPreviewLayer.warp.type === 'distort';
  const isWaveWarp = effectPreviewLayer.warp.type === 'wave';
  const isWrapWarp = effectPreviewLayer.warp.type === 'wrap';
  const isMeshWarp = isDistortWarp || isWaveWarp || isWrapWarp;
  const previewPadding = getTextLayerFramePadding(artworkTextWarps, effectPreviewLayer);

  const resize = useArtworkTextResize({
    layoutId,
    layer: effectPreviewLayer,
    isDistortWarp,
    isWaveWarp,
    isWrapWarp,
    isMeshWarp,
    padLeft: previewPadding.left,
    padRight: previewPadding.right,
    padTop: previewPadding.top,
    padBottom: previewPadding.bottom,
    warpBoundsRef: warp.warpBoundsRef,
    measuredSizeRef: warp.measuredSizeRef,
    setWarpBounds: warp.setWarpBoundsAndCache,
    setMeasuredSize: warp.setMeasuredSizeAndCache,
    bumpRender: warp.bumpRender,
    onDragStateChange,
    onSelect,
  });
  const renderLayer = resize.previewLayer;

  const isMeasureStale =
    renderLayer.warp.type === 'none' &&
    warp.measuredSignature !== plainTextLayoutSignature(renderLayer);

  const {
    isCircleWarp,
    isEnvelopeFrame,
    supportsBoxChrome,
    padLeft,
    padRight,
    padTop,
    padBottom,
    frameX,
    frameY,
    frameWidth,
    frameHeight,
    frameShiftX,
    frameShiftY,
  } = useArtworkTextFrameGeometry({
    layer: renderLayer,
    isEditing,
    distortEditSize,
    measuredSize: warp.measuredSize,
    warpBounds: warp.warpBounds,
    isMeasureStale,
  });

  // While editing, report the envelope frame shift so the parent can place the
  // edit textarea inside the warped selection frame (text on top, as usual).
  useEffect(() => {
    if (!isEnvelopeFrame || !isEditing || !onDistortFrameShift) return;
    if (distortDragState.active || waveDragState.active || wrapDragState.active) return;
    onDistortFrameShift(warp.layerId, frameShiftX, frameShiftY);
  }, [isEnvelopeFrame, isEditing, onDistortFrameShift, warp.layerId, frameShiftX, frameShiftY]);

  // Clear the toolbar's live-drag offset whenever the layer settles at new store coords.
  useLayoutEffect(() => {
    if (!isMeshWarp || !onLayerDragMove) return;
    onLayerDragMove(warp.layerId, layer.xCoordinate, layer.yCoordinate);
  }, [isMeshWarp, layer.xCoordinate, layer.yCoordinate, warp.layerId, onLayerDragMove]);

  const { handleDragStart, handleGroupDragMove, handleDragEnd } = useArtworkTextItemDrag({
    layer: renderLayer,
    layerId: warp.layerId,
    layoutId,
    isSelected,
    groupRef,
    frameWidth,
    frameHeight,
    frameX,
    frameY,
    padLeft,
    padTop,
    frameShiftX,
    frameShiftY,
    onSelect,
    onMove,
    onLayerDragMove,
    onSnapDragMove,
    onDragStart: onDragStartProp,
    onDragCommit,
    onDragEndSelect,
  });

  // `isDragging` (position-drag, provided by the frame shell to children)
  // drives overlay/chrome hiding — single source, no parallel isGroupDragging.
  const handleDoubleClick = (event: Konva.KonvaEventObject<MouseEvent>) => {
    event.cancelBubble = true;
    if (isLayerLocked) return;
    onEditStart(warp.layerId);
  };

  useFitLayoutSync({
    layoutId,
    layer,
    isMeshWarp,
    measuredSize: warp.measuredSize,
    isResizingRef: resize.isResizingRef,
    renderNonce: warp.renderNonce,
    isMeasureStale,
    isMeshMeasureStale: warp.measuredWarp !== layer.warp,
  });

  const isPlainText = renderLayer.warp.type === 'none';
  const editModel = editModelOf(renderLayer.warp.type);
  const isWaveEdit = renderLayer.warp.type === 'wave' && editModel === 'live';
  // Only a text drawing something select-only changes subscribes: its selection chrome,
  // hover border and circle/distort handles below. A new `isSelectOnly` use must widen this.
  const isSelectOnly = useIsSelectOnlyWhen(
    isSelected || isHovered || isCircleWarp || isDistortWarp,
  );
  const showOwnSelection = isSelected && !isMultiSelected;
  const chromeStroke = isSharedLayer(layer) ? PA_HANDLE_SHARED : PA_HANDLE_BRAND;
  // A box-edited warp hides its drawing while the textarea shows the text being typed.
  const showRenderNode = !isEditing || editModel !== 'box';
  const hasCircleTextSelection =
    isEditing &&
    isCircleWarp &&
    caretIndex != null &&
    selectionEnd != null &&
    selectionEnd !== caretIndex;

  const frameLayer = useMemo(
    () => ({
      id: warp.layerId,
      xCoordinate: frameX,
      yCoordinate: frameY,
      width: frameWidth,
      height: frameHeight,
      rotation: renderLayer.rotation ?? 0,
      opacity: 100,
      locked: isLayerLocked,
      hidden: false,
      transform: { flipX: false, flipY: false },
    }),
    [warp.layerId, frameX, frameY, frameWidth, frameHeight, renderLayer.rotation, isLayerLocked],
  );

  return (
    <ArtworkLayerFrame
      layoutId={layoutId}
      layer={frameLayer}
      layerType={renderLayer.type}
      warpType={renderLayer.warp?.type}
      layerGroupRef={groupRef}
      isSelected={isSelected}
      isMultiSelected={isMultiSelected}
      ancestorRotation={ancestorRotation}
      minSize={1}
      onSelect={(isShift) => onSelect(warp.layerId, isShift)}
      onDragStateChange={onDragStateChange}
      zoom={zoom}
      chromeVariant='none'
      chromeSlot={({ width, height, isDragging }) => {
        // Selection chrome phải sống NGOÀI content-clip group (chromeSlot render ở
        // outer group): khi layer thò ra ngoài board, NỘI DUNG bị cắt theo board
        // (đúng) nhưng frame chọn vẫn phải hiện FULL. Các element này trước đây
        // nằm trong children → là con của inner group có clipFunc → frame bị cắt
        // theo board (ví dụ text-circle mất nửa frame khi kéo ra ngoài board).
        const hideOverlay = !isDragging;
        const isArchEdit = isArchWarp(renderLayer);
        const showEditFrameBorder = hideOverlay && isEditing && editModel !== 'live' && !isArchEdit;
        const showCircleOverlay = !isLayerLocked && hideOverlay && isCircleWarp && !isSelectOnly;
        // Wave/Wrap knot handles render in the dedicated `artwork-warp-handles` layer.
        const showDistortOverlay =
          !isLayerLocked && hideOverlay && isDistortWarp && !isEditing && !isSelectOnly;
        const showHoverBorder =
          hideOverlay &&
          ((!isSelected && isHovered && (supportsBoxChrome || isSelectOnly)) ||
            (isSelected && isMultiSelected && !isEditing && (supportsBoxChrome || isCircleWarp)));
        const showSelectionChrome =
          showOwnSelection && !isEditing && (supportsBoxChrome || isSelectOnly);
        const autoHeight = isAutoHeightText(renderLayer);
        return (
          <>
            {showEditFrameBorder ? (
              <ArtworkHoverBorder frameWidth={width} frameHeight={height} />
            ) : null}
            {showCircleOverlay ? (
              <CircleWarpEditOverlay
                layoutId={layoutId}
                layerId={renderLayer.id}
                payload={renderLayer.warp.payload as ArtworkTextCircleWarpPayload}
                frameWidth={width}
                frameHeight={height}
                textArcSpan={renderLayer.content.text ? warp.textArcSpan : 0}
                arcMidOffset={warp.arcMidOffset}
                isSelected={showOwnSelection}
                isEditing={isEditing}
                hasTextSelection={hasCircleTextSelection}
                padLeft={padLeft}
                padRight={padRight}
                padTop={padTop}
                padBottom={padBottom}
                rotation={renderLayer.rotation ?? 0}
                rotateIcon={warp.rotateIcon}
                fontSize={renderLayer.font.size}
                zoom={zoom}
              />
            ) : null}
            {showDistortOverlay ? (
              <DistortWarpEditOverlay
                layoutId={layoutId}
                layerId={renderLayer.id}
                payload={renderLayer.warp.payload as ArtworkTextDistortWarpPayload}
                text={renderLayer.content.text}
                fontSize={renderLayer.font.size}
                fontFamily={renderLayer.font.family}
                fill={renderLayer.fill.color}
                letterSpacing={letterSpacingToPx(
                  renderLayer.layout.letterSpacing,
                  renderLayer.font.size,
                )}
                alignment={renderLayer.layout.align}
                frameWidth={width}
                frameHeight={height}
                padLeft={padLeft}
                padRight={padRight}
                padTop={padTop}
                padBottom={padBottom}
                boundsX={warp.warpBounds.x}
                boundsY={warp.warpBounds.y}
                flipX={renderLayer.transform.flipX}
                flipY={renderLayer.transform.flipY}
                zoom={zoom}
              />
            ) : null}
            {showHoverBorder ? (
              <ArtworkHoverBorder frameWidth={width} frameHeight={height} stroke={chromeStroke} />
            ) : null}
            {showSelectionChrome ? (
              <ArtworkTextSelectionChrome
                frameWidth={width}
                frameHeight={height}
                rotation={renderLayer.rotation ?? 0}
                deltaRotation={(renderLayer.rotation ?? 0) + ancestorRotation}
                rotateIcon={warp.rotateIcon}
                zoom={zoom}
                stroke={chromeStroke}
                layerId={String(layer.id)}
                showCornerHandles={!isDragging && !isSelectOnly}
                showEdgeHandles={isPlainText && !isDragging && !isSelectOnly}
                showVerticalEdgeHandles={!autoHeight}
                showRotateHandle={!isDragging && !isSelectOnly}
                autoHeight={autoHeight}
                contentInsetX={padLeft + padRight}
                contentInsetY={padTop + padBottom}
                minContentSize={MIN_CONTENT_SIZE}
                contentIsLayerSize={isPlainText}
                onResize={resize.handleResize}
                onRotate={resize.handleRotate}
                onTransformStart={resize.handleTransformStart}
                onTransformEnd={resize.handleTransformEnd}
                onTransformInterrupt={resize.handleTransformInterrupt}
              />
            ) : null}
          </>
        );
      }}
      draggableOverride={!isEditing && !isLayerLocked}
      onDoubleClick={handleDoubleClick}
      onGroupDragStart={handleDragStart}
      onGroupDragMove={handleGroupDragMove}
      onGroupDragEnd={handleDragEnd}
      onContextMenu={onContextMenu ? (_layerId, e) => onContextMenu(warp.layerId, e) : undefined}
    >
      {({ width, height }) => (
        <>
          <Rect width={width} height={height} fill='rgba(0,0,0,0)' />
          {showRenderNode ? (
            <Group opacity={(renderLayer.opacity ?? 100) / 100}>
              <ArtworkTextRenderNode
                layer={renderLayer}
                frameWidth={width}
                frameHeight={height}
                paddingLeft={padLeft}
                paddingTop={padTop}
                paddingBottom={padBottom}
                zoom={zoom}
                renderNonce={warp.renderNonce}
                caretIndex={
                  isEditing &&
                  (isPlainText ||
                    isWaveEdit ||
                    (isCircleWarp && !hasCircleTextSelection && !!renderLayer.content.text))
                    ? caretIndex
                    : null
                }
                selectionEnd={isEditing && (isPlainText || isWaveEdit) ? selectionEnd : null}
                caretColor={renderLayer.fill.color}
                scaleTextSizingText={scaleTextSizingText}
                onMeasure={warp.handleMeasure}
                onWarpMeta={warp.handleWarpMeta}
                onDragFrame={warp.handleDragFrame}
                boundsOverride={warp.warpBounds}
              />
            </Group>
          ) : null}
        </>
      )}
    </ArtworkLayerFrame>
  );
}, areTextCanvasItemPropsEqual);

ArtworkTextCanvasItem.displayName = 'ArtworkTextCanvasItem';

export default ArtworkTextCanvasItem;
