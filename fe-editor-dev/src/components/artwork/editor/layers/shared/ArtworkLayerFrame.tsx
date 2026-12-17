'use client';

import type Konva from 'konva';
import type React from 'react';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Group, Rect } from 'react-konva';
import ArtworkHoverBorder from '@/components/artwork/editor/chrome/ArtworkHoverBorder';
import ArtworkTextSelectionChrome, {
  type ArtworkTextResizeAnchor,
} from '@/components/artwork/editor/layers/text/ArtworkTextSelectionChrome';
import { MaskContentClipContext } from '@/components/artwork/editor/layers/shared/MaskContentClipContext';
import { usePersonalizeDimOpacity } from '@/components/artwork/editor/layers/shared/usePersonalizeDimOpacity';
import { useSelectOnlyDraggable } from '@/components/artwork/editor/layers/shared/useSelectOnlyDraggable';
import {
  canBakeCacheRect,
  computeLayerCachePixelRatio,
  computeDisplayCachePixelRatio,
  shouldCacheLayerContent,
} from '@/lib/artwork/displayCachePolicy';
import { mapMaskOutlineToLayerSpace } from '@makeit-pod/core/artwork/layers/object/maskOutlineTransform';
import { selectPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import {
  selectIsCanvasSelectOnly,
  useIsSelectOnlyWhen,
} from '@/hooks/artwork/editor/useSharedLayerPickMode';
import { useLayerHoverSync } from '@/hooks/artwork/editor/useLayerHoverSync';
import { useThemeTokenColor } from '@/hooks/useThemeTokenColor';
import { useDefaultLayerDrag } from '@/hooks/artwork/editor/useDefaultLayerDrag';
import { getRotateCcwKonvaIcon } from '@/lib/editor/loadRotateCcwKonvaIcon';
import { PA_HANDLE_BRAND, PA_HANDLE_SHARED } from '@/lib/editor/printAreaHandleStyles';
import { isInDragOverlay } from '@/lib/artwork/dragOverlayUtils';
import { findLayerInLayouts } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import { isSharedLayer } from '@makeit-pod/core/artwork/model/sharedLayer';
import { isEditorPersonalizeSwitchableLayer } from '@/lib/personalization/designElements';
import { hasLayerAspectLock } from '@/lib/artwork/layerAspectLock';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { isNodeLocked } from '@makeit-pod/core/artwork/engines/scene/visibility';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { ARTWORK_CHROME_NODE_NAME } from '@/lib/artwork/objectThumbnail';

export type ArtworkLayerFrameLayer = {
  id: string;
  xCoordinate: number;
  yCoordinate: number;
  width: number;
  height: number;
  rotation: number;
  opacity?: number;
  locked?: boolean;
  hidden?: boolean;
  transform?: { flipX: boolean; flipY: boolean };
  /** Layer discriminator ('TEXT' | 'IMAGE' | 'VECTOR' | ...) — decides display caching. */
  type?: string;
  /** Mesh-warp config on text layers — warp content is updated imperatively by
   *  fast paths, so it must never be baked into a static cache bitmap. */
  warp?: { type?: string };
};

/**
 * Padding of the no-op clip rect while a layer floats above the boards —
 * large enough to cover drop shadows / blur / warp overscan (the content box
 * itself is usually far smaller), so the clip genuinely never cuts anything.
 */
const FLOAT_CLIP_PAD = 512;

type ArtworkLayerFrameProps = {
  layoutId: string;
  layer: ArtworkLayerFrameLayer;
  isSelected: boolean;
  isMultiSelected?: boolean;
  // Sum of ancestor group rotations, used to un-rotate resize/rotate handle
  // pointer deltas in world space. Without this, resize handles point the
  // wrong way when the layer is nested inside a rotated group (mirror of
  // ArtworkTextCanvasItem / ArtworkStarMapCanvasItem / ArtworkCrosswordCanvasItem).
  ancestorRotation?: number;
  minSize: number;
  /** Resize handles keep the current width/height ratio (e.g. QR codes stay square). */
  lockAspectRatio?: boolean;
  /** Side resize handles; off leaves the four corner ones (e.g. star maps). */
  edgeHandles?: boolean;
  /** Gap between the layer box and its selection / hover frame, as a share of its shorter side. */
  frameGap?: number;
  /** On-screen width of the selection / hover frame line. */
  frameLineWidth?: number;
  onSelect: (isShift: boolean) => void;
  onDragStart?: (layerId: string, isSelected: boolean) => void;
  onDragEndSelect?: (layerId: string) => void;
  onDragStateChange?: (isDragging: boolean) => void;
  // Effective board-local position of the layer's origin during a drag.
  onLayerDragMove?: (layerId: string, effectiveX: number, effectiveY: number) => void;
  onSnapDragMove?: (
    layerId: string,
    x: number,
    y: number,
    frame?: { x: number; y: number; width: number; height: number },
  ) => { x: number; y: number } | null;
  zoom?: number;
  /** Explicit layer discriminator — overrides `layer.type`. Required by items
   *  that pass a projected layer (ArtworkTextCanvasItem drops `type`). */
  layerType?: string;
  /** Explicit mesh-warp type — overrides `layer.warp?.type` for the same reason. */
  warpType?: string;
  /** Children draw an already rasterised display bitmap: never cache it again (it blurs). */
  rasterContent?: boolean;
  children: (ctx: { width: number; height: number; isDragging: boolean }) => React.ReactNode;
  onContextMenu?: (layerId: string, event: Konva.KonvaEventObject<MouseEvent>) => void;
  /** Pluggable drag handler overrides. When provided, replace the default handlers. */
  onGroupDragStart?: (event: Konva.KonvaEventObject<DragEvent>) => void;
  onGroupDragMove?: (event: Konva.KonvaEventObject<DragEvent>) => void;
  onGroupDragEnd?: (event: Konva.KonvaEventObject<DragEvent>) => void;
  onDoubleClick?: (event: Konva.KonvaEventObject<MouseEvent>) => void;
  draggableOverride?: boolean;
  /** Chrome variant: 'default' uses ArtworkTextSelectionChrome, 'object'/'none' suppress default chrome. */
  chromeVariant?: 'default' | 'object' | 'none';
  /** External ref to the underlying Konva Group (used by Text for drag hook). */
  layerGroupRef?: React.MutableRefObject<Konva.Group | null>;
  /** Chrome elements rendered at the outer Group level (not clipped by content clip). */
  chromeSlot?: (ctx: { width: number; height: number; isDragging: boolean }) => React.ReactNode;
};

function DropTargetHighlight({
  layerId,
  width,
  height,
}: {
  layerId: string;
  width: number;
  height: number;
}) {
  const isDropTarget = useArtworkEditorStore((s) => s.dropTargetLayerId === layerId);
  const fill = useThemeTokenColor('--content-info-default', '#1188ff');
  if (!isDropTarget) return null;
  return (
    <Rect
      name={ARTWORK_CHROME_NODE_NAME}
      width={width}
      height={height}
      fill={fill}
      opacity={0.1}
      listening={false}
    />
  );
}

export default function ArtworkLayerFrame({
  layoutId,
  layer,
  isSelected,
  isMultiSelected = false,
  ancestorRotation = 0,
  minSize,
  lockAspectRatio = false,
  edgeHandles = true,
  frameGap = 0,
  frameLineWidth,
  onSelect,
  onDragStart,
  onDragEndSelect,
  onDragStateChange,
  onLayerDragMove,
  onSnapDragMove,
  onContextMenu,
  zoom,
  layerType,
  warpType,
  rasterContent = false,
  children,
  onGroupDragStart,
  onGroupDragMove,
  onGroupDragEnd,
  onDoubleClick,
  draggableOverride,
  chromeVariant,
  layerGroupRef,
  chromeSlot,
}: ArtworkLayerFrameProps): React.ReactElement {
  const internalGroupRef = useRef<Konva.Group | null>(null);
  const groupRef = layerGroupRef ?? internalGroupRef;
  // Inner group (node mang clipFunc) — cần ref riêng để đọc absolute transform
  // trong contentClipFunc (outer groupRef chỉ cho vị trí drag live).
  const contentGroupRef = useRef<Konva.Group | null>(null);
  // Display-resolution cache target — wraps the rendered content INSIDE the
  // clip group so board clipping keeps applying live around the cached bitmap.
  const cacheGroupRef = useRef<Konva.Group | null>(null);
  const resizeStartPosRef = useRef({ x: 0, y: 0 });
  const resizeMinRef = useRef({ width: minSize, height: minSize });
  const [previewBounds, setPreviewBounds] = useState<{
    width: number;
    height: number;
    x: number;
    y: number;
  } | null>(null);
  const isLayerLocked = isNodeLocked(layer);
  // Select-only canvas (Personalize, shared-layer pick): only the layer showing handles
  // subscribes, to hide them. Every other layer reads the flag at event time and gets its
  // `draggable` from `useSelectOnlyDraggable`, so entering those modes does not re-render
  // (and re-bake) every layer on the board.
  const hidesHandles = useIsSelectOnlyWhen(isSelected && !isMultiSelected);
  useSelectOnlyDraggable(groupRef, draggableOverride ?? !isLayerLocked);
  const { isHovered, hoverHandlers } = useLayerHoverSync(String(layer.id));
  const isLockedSelected = useArtworkEditorStore(
    (s) => isLayerLocked && s.selectedLayers.some((selected) => selected.id === String(layer.id)),
  );
  const rotateIcon = getRotateCcwKonvaIcon();
  const chromeStroke = isSharedLayer(layer) ? PA_HANDLE_SHARED : PA_HANDLE_BRAND;
  const [isDragging, setIsDragging] = useState(false);

  const { xCoordinate: x, yCoordinate: y, width, height, rotation } = layer;
  const displayWidth = previewBounds?.width ?? width;
  const displayHeight = previewBounds?.height ?? height;
  const displayX = previewBounds?.x ?? x;
  const displayY = previewBounds?.y ?? y;
  const { flipX = false, flipY = false } = layer.transform ?? {};
  const opacity = (layer.opacity ?? 100) / 100;
  usePersonalizeDimOpacity(contentGroupRef, layoutId, String(layer.id), opacity);

  const boardWidth = useArtworkEditorStore(
    (s) => s.layoutItems.find((l) => l.id === layoutId)?.width ?? 0,
  );
  const boardHeight = useArtworkEditorStore(
    (s) => s.layoutItems.find((l) => l.id === layoutId)?.height ?? 0,
  );
  // Board position (layer space) is read inside clipFunc at draw time, NOT subscribed:
  // a subscription re-rendered every layer of a dragged board on each drag frame, and
  // each render re-bakes the display cache (a board drag with many layers dropped to
  // ~2 fps). Moving the board redraws the Konva layer, so the clip still sees the new
  // position.
  // US-12H: mask outline (toạ độ BOX của mask group) — khi drill-down child trong
  // mask, content được cắt theo shape này, còn chrome (selection frame) nằm ở
  // outer group nên KHÔNG bị cắt.
  const maskContentClip = useContext(MaskContentClipContext);

  // The virtual canvas has no bounds — its free-floating layers must never be
  // clipped to the (persisted 1x1) canvas rect, otherwise they render invisible.
  const isCanvasLayout = useArtworkEditorStore(
    (s) => s.layoutItems.find((l) => l.id === layoutId)?.isCanvas ?? false,
  );

  // Display-resolution cache: bake unselected, passive layer content into a
  // bitmap sized to the on-screen scale so pan/zoom redraws are cheap
  // drawImage calls. Re-bakes when the layer content changes, when the zoom
  // bucket boundary is crossed, or when selection flips cache on/off.
  const devicePixelRatio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  const cachePixelRatio = computeDisplayCachePixelRatio(zoom, devicePixelRatio);
  const resolvedLayerType = layerType ?? layer.type;
  const resolvedWarpType = warpType ?? layer.warp?.type;
  const shouldCache = shouldCacheLayerContent({
    layerType: resolvedLayerType,
    warpType: resolvedWarpType,
    isSelected,
    isMultiSelected,
    cachePixelRatio,
    rasterContent,
  });

  // Re-bake on EVERY render (latest-ref pattern, mirroring ctxRef below). A
  // render is the only reliable "content may have changed" signal: some items
  // render async content (starmap raster, fonts) that replaces the subtree
  // WITHOUT the layer object changing identity, so dep-keyed effects would go
  // stale. Idle pan/zoom don't re-render the frame (memo + imperative camera),
  // so the cache stays warm; any store/state change re-bakes once at the new
  // display resolution. clearCache() first so a blank/stale bake never sticks.
  const cacheJobRef = useRef<() => void>(() => {});
  cacheJobRef.current = () => {
    const node = cacheGroupRef.current;
    if (!node) return;
    const rect = node.getClientRect({
      skipTransform: true,
      relativeTo: node.getParent() ?? undefined,
    });
    node.clearCache();
    const bakePixelRatio =
      resolvedLayerType === 'VECTOR'
        ? computeLayerCachePixelRatio(zoom, devicePixelRatio, rect.width, rect.height)
        : cachePixelRatio;
    if (!shouldCache || !canBakeCacheRect(rect.width, rect.height, bakePixelRatio)) return;
    node.cache({ pixelRatio: bakePixelRatio });
  };

  useEffect(() => {
    cacheJobRef.current();
  });

  const contentClipFunc = useCallback(
    (clipCtx: Konva.Context) => {
      if (isCanvasLayout) return;
      // Lifted into the always-on-top drag overlay during a cross-layout drag:
      // render the layer in full above every board instead of clipping it to
      // the source board (the source board no longer contains it visually).
      if (isInDragOverlay(groupRef.current)) {
        // Konva applies context.clip() right after clipFunc returns — leave a
        // path covering the whole content (padded for shadows / warp overscan)
        // so the clip is a no-op. An empty path would make the clip region
        // empty and hide the layer.
        clipCtx.rect(
          -FLOAT_CLIP_PAD,
          -FLOAT_CLIP_PAD,
          displayWidth + FLOAT_CLIP_PAD * 2,
          displayHeight + FLOAT_CLIP_PAD * 2,
        );
        return;
      }
      // Read the Konva node's real-time position (updated by Konva drag every
      // frame) instead of the stored position (which may lag behind during drag
      // for layer types that only commit to the store on drag end).
      const node = groupRef.current;
      const realX = node ? node.x() - node.offsetX() : displayX;
      const realY = node ? node.y() - node.offsetY() : displayY;
      // Konva gọi clipFunc với context đã transform sang local space của node
      // mang clip (inner group) — space này bao gồm rotation của outer group +
      // ancestor group rotation + flip, nên vẽ rect axis-aligned ở đây là sai
      // khi rotation ≠ 0 (rect bị xoay theo layer). Map các điểm từ layer space
      // về local space qua inverse của absolute transform (xem Container.js
      // `_drawChildren`: context.transform(getAbsoluteTransform(top)) trước
      // clipFunc). Fallback chỉ bù translate khi node chưa attach (hiếm).
      const inner = contentGroupRef.current;
      const layerNode = inner?.getLayer();
      const toLocal =
        inner && layerNode ? inner.getAbsoluteTransform(layerNode).copy().invert() : null;

      const tracePath = (points: Array<{ x: number; y: number }>) => {
        if (points.length < 2) return;
        clipCtx.beginPath();
        const first = points[0];
        clipCtx.moveTo(first.x, first.y);
        for (let i = 1; i < points.length; i += 1) {
          clipCtx.lineTo(points[i].x, points[i].y);
        }
        clipCtx.closePath();
      };
      // Layer space → local space của content group (fallback chỉ bù translate
      // khi node chưa attach — hiếm).
      const mapToLocal = (p: { x: number; y: number }): { x: number; y: number } =>
        toLocal ? toLocal.point(p) : { x: p.x - realX, y: p.y - realY };

      if (maskContentClip && maskContentClip.outline.length >= 2) {
        // Mask path (toạ độ BOX của mask group) → layer space (gồm rotation của
        // mask layer) → local space của content group.
        const layerPoints = mapMaskOutlineToLayerSpace(maskContentClip.outline, {
          xCoordinate: maskContentClip.x,
          yCoordinate: maskContentClip.y,
          rotation: maskContentClip.rotation,
          width: maskContentClip.width,
          height: maskContentClip.height,
        });
        tracePath(layerPoints.map(mapToLocal));
        return;
      }
      if (!boardWidth || !boardHeight) return;
      // Board position (layer space) at draw time. Layer space excludes stage pan/zoom
      // (those live on the Stage), so the board rect is (xCoordinate, yCoordinate, w, h).
      const board = useArtworkEditorStore
        .getState()
        .layoutItems.find((item) => item.id === layoutId);
      const boardX = board?.xCoordinate ?? 0;
      const boardY = board?.yCoordinate ?? 0;
      // Board rect (layer space) → local space.
      const corners = [
        { x: boardX, y: boardY },
        { x: boardX + boardWidth, y: boardY },
        { x: boardX + boardWidth, y: boardY + boardHeight },
        { x: boardX, y: boardY + boardHeight },
      ];
      tracePath(corners.map(mapToLocal));
    },
    [
      layoutId,
      boardWidth,
      boardHeight,
      displayX,
      displayY,
      displayWidth,
      displayHeight,
      groupRef,
      maskContentClip,
      isCanvasLayout,
    ],
  );

  const handleSelect = useCallback(
    (event: Konva.KonvaEventObject<MouseEvent | PointerEvent | TouchEvent>) => {
      event.cancelBubble = true;
      const state = useArtworkEditorStore.getState();
      const isSelectOnly = selectIsCanvasSelectOnly(state);
      if (isSelectOnly) {
        if (selectPersonalizeMode(state)) {
          const live = findLayerInLayouts(artworkLayerSet, state.layoutItems, String(layer.id))
            ?.context.layer;
          if (!live || !isEditorPersonalizeSwitchableLayer(live)) return;
        }
      }
      onSelect(!isSelectOnly && Boolean((event.evt as MouseEvent | PointerEvent).shiftKey));
    },
    [onSelect, layer.id],
  );

  const handleDoubleClick = useCallback(
    (event: Konva.KonvaEventObject<MouseEvent>) => {
      if (selectIsCanvasSelectOnly(useArtworkEditorStore.getState())) return;
      onDoubleClick?.(event);
    },
    [onDoubleClick],
  );

  const handleMouseDown = useCallback((event: Konva.KonvaEventObject<MouseEvent>) => {
    // Stop the board background from clearing the current selection on pointer
    // down. The layer's own click handler will set the selection, so keeping it
    // across the mouse-down/click gap prevents the toolbar/chrome from flickering.
    event.cancelBubble = true;
  }, []);

  const defaultDrag = useDefaultLayerDrag({
    layoutId,
    layerId: layer.id,
    layerX: layer.xCoordinate,
    layerY: layer.yCoordinate,
    width,
    height,
    isSelected,
    onDragStart,
    onDragEndSelect,
    onDragStateChange,
    onLayerDragMove,
    onSnapDragMove,
    onSelect,
  });

  // Single source of "is position-dragging" for chrome hiding. Wraps BOTH the
  // default (useDefaultLayerDrag) and custom (onGroupDrag*) handlers so every
  // layer type flips isDragging on drag start/end uniformly. Custom handlers
  // no longer need their own chrome-hide state (Text's isGroupDragging /
  // Object's missing gate are replaced by this).
  const baseDragStart = onGroupDragStart ?? defaultDrag.handleDragStart;
  const baseDragMove = onGroupDragMove ?? defaultDrag.handleDragMove;
  const baseDragEnd = onGroupDragEnd ?? defaultDrag.handleDragEnd;

  const handleDragStart = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>) => {
      setIsDragging(true);
      onDragStateChange?.(true);
      baseDragStart(event);
    },
    [baseDragStart, onDragStateChange],
  );

  const handleDragMove = baseDragMove;

  const handleDragEnd = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>) => {
      setIsDragging(false);
      onDragStateChange?.(false);
      baseDragEnd(event);
    },
    [baseDragEnd, onDragStateChange],
  );

  const handleResize = useCallback(
    (
      newWidth: number,
      newHeight: number,
      dx: number,
      dy: number,
      _anchor: ArtworkTextResizeAnchor,
    ) => {
      setPreviewBounds({
        width: Math.max(resizeMinRef.current.width, newWidth),
        height: Math.max(resizeMinRef.current.height, newHeight),
        x: resizeStartPosRef.current.x + dx,
        y: resizeStartPosRef.current.y + dy,
      });
    },
    [],
  );

  const handleRotate = useCallback(
    (nextRotation: number) => {
      useArtworkEditorStore.getState().updateLayerBounds(layoutId, layer.id, {
        rotation: Math.round(nextRotation),
      });
    },
    [layoutId, layer.id],
  );

  const handleTransformStart = useCallback(() => {
    onDragStateChange?.(true);
    resizeStartPosRef.current = { x, y };
    const keepsRatio = lockAspectRatio || hasLayerAspectLock(String(layer.id));
    resizeMinRef.current = {
      width: keepsRatio ? Math.min(minSize, width) : minSize,
      height: keepsRatio ? Math.min(minSize, height) : minSize,
    };
  }, [x, y, width, height, minSize, lockAspectRatio, layer.id, onDragStateChange]);

  const showHandles = !isDragging && !hidesHandles;
  // Live size, so the gap keeps its share while a resize drags.
  const framePad = frameGap * Math.min(displayWidth, displayHeight);

  const handleTransformEnd = useCallback(() => {
    onDragStateChange?.(false);
    onSelect(false);
    if (previewBounds) {
      useArtworkEditorStore.getState().updateLayerBounds(layoutId, layer.id, {
        width: previewBounds.width,
        height: previewBounds.height,
        xCoordinate: previewBounds.x,
        yCoordinate: previewBounds.y,
      });
    }
    setPreviewBounds(null);
    useArtworkEditorStore.getState().commitCanvas();
  }, [layoutId, layer.id, onSelect, onDragStateChange, previewBounds]);

  return (
    <Group
      ref={groupRef}
      id={String(layer.id)}
      x={displayX + displayWidth / 2}
      y={displayY + displayHeight / 2}
      offsetX={displayWidth / 2}
      offsetY={displayHeight / 2}
      rotation={rotation}
      // US-12C EC-04 + canvas-interaction-rules §2.3: locked layer is click-through
      // on canvas — skip hit-test so clicks select the layer behind instead.
      listening={!isLayerLocked}
      onMouseDown={handleMouseDown}
      onClick={handleSelect}
      onTap={handleSelect}
      onDblClick={onDoubleClick ? handleDoubleClick : undefined}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onContextMenu={onContextMenu ? (e) => onContextMenu(String(layer.id), e) : undefined}
      {...hoverHandlers}
    >
      <Group
        ref={contentGroupRef}
        x={flipX ? displayWidth : 0}
        y={flipY ? displayHeight : 0}
        scaleX={flipX ? -1 : 1}
        scaleY={flipY ? -1 : 1}
        clipFunc={
          !isCanvasLayout && (maskContentClip || (boardWidth > 0 && boardHeight > 0))
            ? contentClipFunc
            : undefined
        }
      >
        <Group ref={cacheGroupRef}>
          {children({ width: displayWidth, height: displayHeight, isDragging })}
        </Group>
      </Group>
      <DropTargetHighlight layerId={String(layer.id)} width={displayWidth} height={displayHeight} />
      {chromeSlot?.({ width: displayWidth, height: displayHeight, isDragging })}
      {isSelected && !isMultiSelected ? (
        chromeVariant === 'object' || chromeVariant === 'none' ? null : (
          <ArtworkTextSelectionChrome
            frameWidth={displayWidth}
            frameHeight={displayHeight}
            rotation={rotation}
            deltaRotation={rotation + ancestorRotation}
            rotateIcon={rotateIcon}
            zoom={zoom}
            stroke={chromeStroke}
            layerId={String(layer.id)}
            showCornerHandles={showHandles}
            showEdgeHandles={showHandles && edgeHandles}
            showRotateHandle={showHandles}
            framePadding={framePad * (zoom ?? 1)}
            frameLineWidth={frameLineWidth}
            lockAspectRatio={lockAspectRatio}
            minContentSize={minSize}
            contentIsLayerSize
            onResize={handleResize}
            onRotate={handleRotate}
            onTransformStart={handleTransformStart}
            onTransformEnd={handleTransformEnd}
          />
        )
      ) : ((isSelected && isMultiSelected) || isLockedSelected || (isHovered && !isLayerLocked)) &&
        chromeVariant !== 'none' &&
        !isDragging ? (
        <ArtworkHoverBorder
          x={-framePad}
          y={-framePad}
          frameWidth={displayWidth + 2 * framePad}
          frameHeight={displayHeight + 2 * framePad}
          stroke={chromeStroke}
          lineWidth={frameLineWidth}
        />
      ) : null}
    </Group>
  );
}
