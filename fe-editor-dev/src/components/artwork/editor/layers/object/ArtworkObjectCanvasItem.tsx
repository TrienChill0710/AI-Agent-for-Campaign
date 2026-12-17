'use client';

import type Konva from 'konva';
import type React from 'react';
import { memo, useCallback, useMemo, useRef } from 'react';
import { Group, Rect } from 'react-konva';
import ArtworkHoverBorder from '@/components/artwork/editor/chrome/ArtworkHoverBorder';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import { areObjectCanvasItemPropsEqual } from '@/components/artwork/editor/layers/shared/canvasItemPropsEqual';
import ArtworkMultiSelectionChrome, {
  ARTWORK_OBJECT_CHROME_GREEN,
} from '@/components/artwork/editor/chrome/multiSelection/ArtworkMultiSelectionChrome';
import { useLayerHoverSync } from '@/hooks/artwork/editor/useLayerHoverSync';
import { DimmedAncestorContext } from '@/components/artwork/editor/layers/shared/DimmedLayersContext';
import { selectIsLayerDimmed } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import { findArtworkObjectChildAtLocalPoint } from '@makeit-pod/core/artwork/queries/hitTest';
import { getArtworkObjectLocalContentBounds } from '@makeit-pod/core/artwork/queries/selectionBounds';
import { invertAncestorTransform } from '@makeit-pod/core/artwork/engines/scene/worldTransform';
import {
  type ArtworkLayerContext,
  getMaskBaseLayer,
} from '@makeit-pod/core/artwork/layers/object/tree';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import {
  artworkTextWarps,
  getArtworkLayerKind,
  isSelectableArtworkLayer,
} from '@/lib/artwork/layerSet';
import { PA_HANDLE_BRAND } from '@/lib/editor/printAreaHandleStyles';
import { commitCrossLayoutDragEnd } from '@/lib/artwork/commitCrossLayoutDragEnd';
import {
  isInDragOverlay,
  getBoardOrigin,
  syncNodeDragOverlay,
} from '@/lib/artwork/dragOverlayUtils';
import {
  type ArtworkObjectLayer,
  isArtworkObjectLayer,
  isLayerMaskGroup,
} from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayerKind } from '@makeit-pod/core/artwork/model/layerKind';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import {
  type ArtworkEditorState,
  getArtworkLayerKey,
  useArtworkEditorStore,
  useSettledCameraZoom,
} from '@/stores/artworkEditorStore';
import { layerUI } from '@/components/artwork/editor/layerKinds';
import { layerUIOf } from '@/components/artwork/editor/layers/layerUIOf';
import { useMaskClipFunc } from '@/hooks/artwork/editor/useMaskClipFunc';
import { isEditorPersonalizeSwitchableLayer } from '@/lib/personalization/designElements';
import { selectPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import { selectSharedLayerPickLayoutId } from '@/hooks/artwork/editor/useSharedLayerPickMode';
import { isNodeHidden, isNodeLocked } from '@makeit-pod/core/artwork/engines/scene/visibility';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';
import { EMPTY_MARQUEE_HIT_LAYER_IDS } from '@/stores/artwork/artworkSnapshot';

type ArtworkObjectCanvasItemProps = {
  layoutId: string;
  layer: ArtworkObjectLayer;
  isSelected: boolean;
  isMultiSelected?: boolean;
  rotateIcon: HTMLImageElement | null;
  onSelect: (layerId: string, mode: ArtworkLayerKind, isShift: boolean) => void;
  onDragStart?: (layerId: string, isSelected: boolean) => void;
  // Effective board-local position of the layer's origin during a drag.
  onLayerDragMove?: (layerId: string, effectiveX: number, effectiveY: number) => void;
  onSnapDragMove?: (
    layerId: string,
    x: number,
    y: number,
    frame?: { x: number; y: number; width: number; height: number },
  ) => { x: number; y: number } | null;
  onDragCommit?: (
    layerId: string,
    draggedMove?: {
      layoutId: string;
      x: number;
      y: number;
      isText: boolean;
      alreadyMoved?: boolean;
    },
  ) => void;
  onDragEndSelect?: (layerId: string) => void;
  onDragStateChange?: (isDragging: boolean) => void;
  onInteractStart?: () => void;
  hideChildren?: boolean;
  onEnterChild?: (childId: string, mode: ArtworkLayerKind) => void;
  onContextMenu?: (layerId: string, event: Konva.KonvaEventObject<MouseEvent>) => void;
};

export function ArtworkObjectRotatedFrame({
  width,
  height,
  rotation,
  innerRef,
  children,
}: {
  width: number;
  height: number;
  rotation?: number;
  innerRef?: React.Ref<Konva.Group>;
  children: React.ReactNode;
}): React.ReactElement {
  const centerX = width / 2;
  const centerY = height / 2;
  return (
    <Group
      ref={innerRef}
      x={centerX}
      y={centerY}
      offsetX={centerX}
      offsetY={centerY}
      rotation={rotation ?? 0}
    >
      {children}
    </Group>
  );
}

export function renderArtworkObjectChild(
  layoutId: string,
  child: SelectableArtworkLayer,
  hoveredChildId?: string | null,
  zoom?: number,
): React.ReactNode {
  const highlighted = hoveredChildId ? new Set([hoveredChildId]) : EMPTY_MARQUEE_HIT_LAYER_IDS;
  return renderObjectChild(layoutId, child, highlighted, zoom);
}

/** Panel hover highlights the hovered nested child on canvas (R-L01). */
export function isNestedChildHovered(
  child: SelectableArtworkLayer,
  highlightedChildIds: ReadonlySet<string>,
): boolean {
  if (!highlightedChildIds.has(String(child.id))) return false;
  // Locked matches stay dark per G-L10.
  return !isNodeLocked(child);
}

/**
 * Marquee-highlighted ids inside this object's subtree (not the object itself),
 * joined into a string key so a store selector stays referentially stable — a
 * marquee over other layers must not re-render (and re-bake) this object.
 */
export function marqueeHitKeyInSubtree(
  layer: ArtworkObjectLayer,
  marqueeHitLayerIds: ReadonlySet<string>,
): string {
  if (marqueeHitLayerIds.size === 0) return '';
  const ids: string[] = [];
  for (const id of marqueeHitLayerIds) {
    if (id !== String(layer.id) && findNodeContext(layer.layers, id)) ids.push(id);
  }
  return ids.join('\n');
}

/**
 * Whether a text thumbnail draws its own hover border. Mirrors `supportsBoxChrome`
 * in `useArtworkTextFrameGeometry` (warp-active text has no box chrome, so the
 * explicit border in `renderObjectChild` covers it). Keep in sync with that file.
 */
export function textThumbnailSupportsBoxChrome(child: SelectableArtworkLayer): boolean {
  const warp = (child as unknown as { warp?: { type?: string; payload?: { mode?: string } } }).warp;
  if (!warp || warp.type === 'none') return true;
  if (warp.type === 'circle') return false;
  if (warp.type === 'distort' || warp.type === 'wave' || warp.type === 'wrap') {
    return (warp.payload?.mode ?? 'normal') === 'normal';
  }
  return true;
}

/**
 * `zoom` must reach every child: it drives each child frame's display-cache
 * resolution and the vector raster size. Without it children bake/rasterize at
 * scale 1 (print resolution) however far the camera is zoomed out.
 */
function renderObjectChild(
  layoutId: string,
  child: SelectableArtworkLayer,
  highlightedChildIds: ReadonlySet<string>,
  zoom?: number,
): React.ReactNode {
  // US-12D: hidden layers are removed from canvas entirely — including nested
  // children. (Top-level layers are already skipped by their own renderers.)
  if (isNodeHidden(child)) return null;
  // Group nesting stays bespoke (recursive).
  if (isArtworkObjectLayer(child)) {
    const childBounds = getArtworkObjectLocalContentBounds(
      artworkTextWarps,
      editorTextMeasurements,
      child,
    );
    // R-L01: hovering a (nested) group row in the panel highlights that group on
    // canvas. Leaf children self-highlight via their own frames; nested groups
    // have no frame here so the border is drawn explicitly.
    const isHoveredChild = isNestedChildHovered(child, highlightedChildIds);
    return (
      <Group key={child.id} x={child.xCoordinate} y={child.yCoordinate}>
        <ArtworkObjectRotatedFrame
          width={child.width}
          height={child.height}
          rotation={child.rotation}
        >
          <Rect
            x={childBounds.x}
            y={childBounds.y}
            width={childBounds.width}
            height={childBounds.height}
            fill='rgba(0,0,0,0)'
          />
          <Group listening={false} opacity={(child.opacity ?? 100) / 100}>
            {child.layers.map((nested) =>
              renderObjectChild(layoutId, nested, highlightedChildIds, zoom),
            )}
          </Group>
          {isHoveredChild ? (
            <ArtworkHoverBorder
              x={childBounds.x}
              y={childBounds.y}
              frameWidth={childBounds.width}
              frameHeight={childBounds.height}
            />
          ) : null}
        </ArtworkObjectRotatedFrame>
      </Group>
    );
  }

  // Text thumbnail inside group needs bespoke props (isEditing/onMove/onEditStart).
  // Keep it explicit; every other kind draws its layer UI's canvas item.
  if (isArtworkTextLayer(child)) {
    const key = getArtworkLayerKey(child);
    const TextItem = layerUI.text.CanvasItem as unknown as React.ComponentType<{
      layoutId: string;
      layer: typeof child;
      isSelected: boolean;
      isMultiSelected: boolean;
      isEditing: boolean;
      zoom?: number;
      onSelect: () => void;
      onMove: () => null;
      onEditStart: () => void;
      key: string;
    }>;
    // Warp-active text draws no box chrome of its own (see
    // `textThumbnailSupportsBoxChrome`) — draw the hover border explicitly so
    // panel hover still highlights it (R-L01). The wrapper stays mounted so
    // hover toggles never remount the thumbnail (measurement re-runs are costly).
    const showExplicitHover =
      isNestedChildHovered(child, highlightedChildIds) && !textThumbnailSupportsBoxChrome(child);
    return (
      <Group key={key}>
        <TextItem
          key={key}
          layoutId={layoutId}
          layer={child}
          isSelected={false}
          isMultiSelected={false}
          isEditing={false}
          zoom={zoom}
          onSelect={() => {}}
          onMove={() => null}
          onEditStart={() => {}}
        />
        {showExplicitHover ? (
          <Group x={child.xCoordinate} y={child.yCoordinate}>
            <ArtworkObjectRotatedFrame
              width={child.width}
              height={child.height}
              rotation={child.rotation}
            >
              <ArtworkHoverBorder x={0} y={0} frameWidth={child.width} frameHeight={child.height} />
            </ArtworkObjectRotatedFrame>
          </Group>
        ) : null}
      </Group>
    );
  }

  // A layer of a kind the editor has no plugin for has no UI and draws nothing.
  const ui = layerUIOf(child);
  if (!ui) return null;
  const CanvasItem = ui.CanvasItem as unknown as React.ComponentType<{
    layoutId: string;
    layer: typeof child;
    isSelected: boolean;
    isMultiSelected: boolean;
    zoom?: number;
    onSelect: () => void;
    key: string;
  }>;
  return (
    <CanvasItem
      key={getArtworkLayerKey(child as { id: string })}
      layoutId={layoutId}
      layer={child}
      isSelected={false}
      isMultiSelected={false}
      zoom={zoom}
      onSelect={() => {}}
    />
  );
}

function renderDescendantHoverBorder({ layer, ancestors }: ArtworkLayerContext): React.ReactNode {
  const bounds = isArtworkObjectLayer(layer)
    ? getArtworkObjectLocalContentBounds(artworkTextWarps, editorTextMeasurements, layer)
    : { x: 0, y: 0, width: layer.width, height: layer.height };
  return ancestors.reduceRight<React.ReactNode>(
    (inner, ancestor) => (
      <Group key={ancestor.id} x={ancestor.xCoordinate} y={ancestor.yCoordinate}>
        <ArtworkObjectRotatedFrame
          width={ancestor.width}
          height={ancestor.height}
          rotation={ancestor.rotation}
        >
          {inner}
        </ArtworkObjectRotatedFrame>
      </Group>
    ),
    <Group x={layer.xCoordinate} y={layer.yCoordinate}>
      <ArtworkObjectRotatedFrame
        width={layer.width}
        height={layer.height}
        rotation={layer.rotation}
      >
        <ArtworkHoverBorder
          x={bounds.x}
          y={bounds.y}
          frameWidth={bounds.width}
          frameHeight={bounds.height}
        />
      </ArtworkObjectRotatedFrame>
    </Group>,
  );
}

const ArtworkObjectCanvasItem = memo(function ArtworkObjectCanvasItem({
  layoutId,
  layer,
  isSelected,
  isMultiSelected = false,
  rotateIcon,
  onSelect,
  onDragStart,
  onLayerDragMove,
  onSnapDragMove,
  onDragCommit,
  onDragEndSelect,
  onDragStateChange,
  onInteractStart,
  hideChildren = false,
  onEnterChild,
  onContextMenu,
}: ArtworkObjectCanvasItemProps): React.ReactElement {
  const groupRef = useRef<Konva.Group | null>(null);
  const contentGroupRef = useRef<Konva.Group | null>(null);
  const { isHovered } = useLayerHoverSync(String(layer.id));
  const isLayerLocked = isNodeLocked(layer);
  // Panel hover on a nested child highlights that child on canvas (R-L01).
  // Only ids inside this object's subtree matter, so every other hover maps to
  // null — hovering one layer must not re-render (and re-bake) every object.
  const hoveredLayerId = useArtworkEditorStore(
    useCallback(
      (s: { hoveredLayerId: string | null }) => {
        const id = s.hoveredLayerId;
        if (id === null || id === String(layer.id)) return null;
        return findNodeContext(layer.layers, id) ? id : null;
      },
      [layer],
    ),
  );
  // Layers under a marquee being dragged are highlighted like a panel hover (#646).
  const marqueeChildKey = useArtworkEditorStore(
    useCallback(
      (s: { marqueeHitLayerIds: ReadonlySet<string> }) =>
        marqueeHitKeyInSubtree(layer, s.marqueeHitLayerIds),
      [layer],
    ),
  );
  const objectId = String(layer.id);
  const readIsDimmed = useCallback(
    (s: ArtworkEditorState) => selectIsLayerDimmed(s, layoutId, objectId),
    [layoutId, objectId],
  );
  // The dim only changes the highlights inside the object, so only an object with a
  // hovered or marquee-hit child subscribes: entering Personalize re-renders no object.
  const isDimmed = useArtworkEditorStore(
    (s) => (hoveredLayerId !== null || marqueeChildKey !== '') && readIsDimmed(s),
  );
  const highlightedChildIds = useMemo((): ReadonlySet<string> => {
    if (isDimmed) return EMPTY_MARQUEE_HIT_LAYER_IDS;
    const ids = marqueeChildKey ? marqueeChildKey.split('\n') : [];
    if (hoveredLayerId !== null) ids.push(hoveredLayerId);
    return ids.length > 0 ? new Set(ids) : EMPTY_MARQUEE_HIT_LAYER_IDS;
  }, [isDimmed, marqueeChildKey, hoveredLayerId]);
  const hoveredDescendant = useMemo(() => {
    if (!isDimmed || hoveredLayerId === null) return null;
    const context = findNodeContext(layer.layers, hoveredLayerId);
    if (!context || isNodeHidden(context.layer)) return null;
    return isNestedChildHovered(context.layer, new Set([hoveredLayerId])) ? context : null;
  }, [isDimmed, hoveredLayerId, layer]);
  const contentBounds = useMemo(
    () => getArtworkObjectLocalContentBounds(artworkTextWarps, editorTextMeasurements, layer),
    [layer],
  );
  const chromeColor = layer.objectRole === 'group' ? PA_HANDLE_BRAND : ARTWORK_OBJECT_CHROME_GREEN;
  const chromeOffset = useMemo(
    () => ({ x: layer.xCoordinate, y: layer.yCoordinate }),
    [layer.xCoordinate, layer.yCoordinate],
  );
  // Settled: holds still during a camera animation so children re-bake once at the end.
  const cameraZoom = useSettledCameraZoom();
  // US-12H: mask group → children bị clip theo alpha của mask layer gốc
  const isMaskGroup = useMemo(() => isLayerMaskGroup(layer), [layer]);
  // Khuôn (mask base) không render lên canvas — chỉ cung cấp alpha để cắt children
  const maskBase = useMemo(
    () => (isMaskGroup ? (getMaskBaseLayer(layer) ?? null) : null),
    [isMaskGroup, layer],
  );
  const maskClipFunc = useMaskClipFunc(maskBase, layer.width, layer.height);

  const handleDblClick = useCallback(
    (event: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      // R-L20: double-click vào mask group / group → drill-down chọn layer con theo toạ độ nhấp
      if ((layer.objectRole !== 'group' && !isMaskGroup) || !onEnterChild) return;
      const stage = event.target.getStage();
      const pointer = stage?.getPointerPosition();
      const contentGroup = contentGroupRef.current;
      if (!stage || !pointer || !contentGroup) return;
      const localPoint = contentGroup.getAbsoluteTransform().copy().invert().point(pointer);
      const child = findArtworkObjectChildAtLocalPoint(layer, localPoint);
      if (!child) return;
      if (selectSharedLayerPickLayoutId(useArtworkEditorStore.getState())) return;
      if (
        selectPersonalizeMode(useArtworkEditorStore.getState()) &&
        !isEditorPersonalizeSwitchableLayer(child)
      ) {
        return;
      }
      event.cancelBubble = true;
      onEnterChild(child.id, getArtworkLayerKind(child));
    },
    [isMaskGroup, layer, onEnterChild],
  );

  const handleDragStart = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>) => {
      event.cancelBubble = true;
      onDragStart?.(layer.id, isSelected);
    },
    [isSelected, layer.id, onDragStart],
  );

  const handleDragMove = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>) => {
      event.cancelBubble = true;
      let rawX = event.target.x();
      let rawY = event.target.y();
      const inOverlay = isInDragOverlay(event.target);
      if (inOverlay) {
        const origin = getBoardOrigin(layoutId);
        rawX -= origin.x;
        rawY -= origin.y;
      }
      let newX = rawX - layer.width / 2;
      let newY = rawY - layer.height / 2;

      // Top-level groups snap and float; group children use group-local coords.
      const selectableLayers = (
        useArtworkEditorStore.getState().layoutItems.find((item) => item.id === layoutId)?.layers ??
        []
      ).filter(isSelectableArtworkLayer);
      const context = findNodeContext(selectableLayers, layer.id);
      const isNested = (context?.ancestors.length ?? 0) > 0 && !inOverlay;

      // Snap for top-level groups only.
      if (onSnapDragMove && !isNested) {
        const snapped = onSnapDragMove(layer.id, Math.round(newX), Math.round(newY), {
          x: Math.round(newX),
          y: Math.round(newY),
          width: layer.width,
          height: layer.height,
        });
        if (snapped) {
          newX = snapped.x;
          newY = snapped.y;
          if (inOverlay) {
            const origin = getBoardOrigin(layoutId);
            event.target.position({
              x: newX + layer.width / 2 + origin.x,
              y: newY + layer.height / 2 + origin.y,
            });
          } else {
            event.target.position({ x: newX + layer.width / 2, y: newY + layer.height / 2 });
          }
        }
      }

      // Cross-layout float (kept in sync every tick): lift the node into the
      // always-on-top drag overlay — and drop the board clip — while a majority
      // of the group has left its source board, so it renders fully above the
      // boards.
      syncNodeDragOverlay(
        event.target,
        layoutId,
        { x: newX, y: newY, width: layer.width, height: layer.height },
        !isNested,
      );

      onLayerDragMove?.(layer.id, newX, newY);
    },
    [layer.id, layer.width, layer.height, layoutId, onLayerDragMove, onSnapDragMove],
  );

  const handleDragEnd = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>) => {
      event.cancelBubble = true;
      onDragStateChange?.(false);

      let rawX = event.target.x();
      let rawY = event.target.y();
      const inOverlay = isInDragOverlay(event.target);
      if (inOverlay) {
        const origin = getBoardOrigin(layoutId);
        rawX -= origin.x;
        rawY -= origin.y;
      }
      let newX = Math.round(rawX - layer.width / 2);
      let newY = Math.round(rawY - layer.height / 2);

      // Apply snap on drop for top-level groups.
      if (onSnapDragMove) {
        const selectableForSnap = (
          useArtworkEditorStore.getState().layoutItems.find((item) => item.id === layoutId)
            ?.layers ?? []
        ).filter(isSelectableArtworkLayer);
        const snapCtx = findNodeContext(selectableForSnap, layer.id);
        const isNestedSnap = (snapCtx?.ancestors.length ?? 0) > 0 && !inOverlay;
        if (!isNestedSnap) {
          const snapped = onSnapDragMove(layer.id, newX, newY, {
            x: newX,
            y: newY,
            width: layer.width,
            height: layer.height,
          });
          if (snapped) {
            newX = snapped.x;
            newY = snapped.y;
          }
        }
      }
      const selectableLayers = (
        useArtworkEditorStore.getState().layoutItems.find((item) => item.id === layoutId)?.layers ??
        []
      ).filter(isSelectableArtworkLayer);
      const context = findNodeContext(selectableLayers, layer.id);
      const isNested = (context?.ancestors.length ?? 0) > 0;
      const local =
        isNested && context
          ? invertAncestorTransform(context.ancestors, { x: newX, y: newY })
          : { x: newX, y: newY };
      const { resolvedMove } = commitCrossLayoutDragEnd(event, {
        sourceLayoutId: layoutId,
        layerId: layer.id,
        newX: local.x,
        newY: local.y,
        layerWidth: layer.width,
        layerHeight: layer.height,
        prevX: layer.xCoordinate,
        prevY: layer.yCoordinate,
        coordinateOrigin: 'center',
        activeLayoutId: layoutId,
        skipCrossLayout: isNested,
        skipRestoreToBoard: isNested,
        skipCommit: true,
      });

      onDragCommit?.(layer.id, resolvedMove ? { ...resolvedMove, alreadyMoved: true } : undefined);
      // Search all layouts — the layer may have moved to canvas or another board.
      const allLayouts = useArtworkEditorStore.getState().layoutItems;
      let committedLayout: (typeof allLayouts)[number] | undefined;
      let committed: SelectableArtworkLayer | undefined;
      for (const layout of allLayouts) {
        const found = findNodeContext(
          (layout.layers ?? []).filter(isSelectableArtworkLayer),
          layer.id,
        )?.layer;
        if (found) {
          committedLayout = layout;
          committed = found;
          break;
        }
      }
      if (committed) {
        if (isInDragOverlay(event.target) && committedLayout) {
          event.target.position({
            x: committed.xCoordinate + committedLayout.xCoordinate + layer.width / 2,
            y: committed.yCoordinate + committedLayout.yCoordinate + layer.height / 2,
          });
        } else {
          event.target.position({
            x: committed.xCoordinate + layer.width / 2,
            y: committed.yCoordinate + layer.height / 2,
          });
        }
      }

      onDragEndSelect?.(layer.id);
    },
    [
      layoutId,
      layer.id,
      layer.width,
      layer.height,
      layer.xCoordinate,
      layer.yCoordinate,
      onDragCommit,
      onDragEndSelect,
      onDragStateChange,
      onSnapDragMove,
    ],
  );

  const showHoverBorder =
    !hideChildren &&
    !isLayerLocked &&
    ((!isSelected && isHovered) || (isSelected && isMultiSelected));

  const frameLayer = useMemo(
    () => ({
      id: String(layer.id),
      xCoordinate: layer.xCoordinate,
      yCoordinate: layer.yCoordinate,
      width: layer.width,
      height: layer.height,
      rotation: 0,
      opacity: 100,
      locked: isLayerLocked,
      hidden: false,
      transform: { flipX: false, flipY: false },
    }),
    [layer.id, layer.xCoordinate, layer.yCoordinate, layer.width, layer.height, isLayerLocked],
  );

  return (
    <ArtworkLayerFrame
      layoutId={layoutId}
      layer={frameLayer}
      layerGroupRef={groupRef}
      isSelected={isSelected}
      isMultiSelected={isMultiSelected}
      // The frame layer is a projection without `type`; name it explicitly so
      // the display-cache policy skips OBJECT (children bake themselves) and
      // the bake ratio follows the camera instead of print resolution.
      layerType='OBJECT'
      zoom={cameraZoom}
      minSize={1}
      onSelect={(isShift) => onSelect(layer.id, 'object', isShift)}
      onDragStateChange={onDragStateChange}
      chromeVariant='none'
      chromeSlot={({ isDragging }) =>
        isSelected && !isMultiSelected ? (
          <ArtworkMultiSelectionChrome
            layoutId={layoutId}
            layers={layer.layers}
            rotateIcon={rotateIcon}
            zoom={cameraZoom}
            variant='object'
            chromeColor={chromeColor}
            pointerCoordinateOffset={chromeOffset}
            objectRootLayer={layer}
            hideHandles={isDragging}
            onInteractStart={onInteractStart}
            onTransformStateChange={onDragStateChange}
          />
        ) : hoveredDescendant ? (
          <ArtworkObjectRotatedFrame
            width={layer.width}
            height={layer.height}
            rotation={layer.rotation}
          >
            {renderDescendantHoverBorder(hoveredDescendant)}
          </ArtworkObjectRotatedFrame>
        ) : showHoverBorder && !isDragging ? (
          <ArtworkObjectRotatedFrame
            width={layer.width}
            height={layer.height}
            rotation={layer.rotation}
          >
            <ArtworkHoverBorder
              x={contentBounds.x}
              y={contentBounds.y}
              frameWidth={contentBounds.width}
              frameHeight={contentBounds.height}
              stroke={chromeColor}
            />
          </ArtworkObjectRotatedFrame>
        ) : null
      }
      onDoubleClick={handleDblClick}
      onGroupDragStart={handleDragStart}
      onGroupDragMove={handleDragMove}
      onGroupDragEnd={handleDragEnd}
      onContextMenu={
        onContextMenu ? (_layerId, e) => onContextMenu(String(layer.id), e) : undefined
      }
    >
      {() => (
        <ArtworkObjectRotatedFrame
          width={layer.width}
          height={layer.height}
          rotation={layer.rotation}
          innerRef={contentGroupRef}
        >
          <DimmedAncestorContext.Provider value={readIsDimmed}>
            <Rect
              x={contentBounds.x}
              y={contentBounds.y}
              width={contentBounds.width}
              height={contentBounds.height}
              fill='rgba(0,0,0,0)'
            />
            {hideChildren ? null : isMaskGroup ? (
              <Group
                listening={false}
                opacity={(layer.opacity ?? 100) / 100}
                clipFunc={maskClipFunc}
              >
                {layer.layers
                  .filter((child) => child !== maskBase)
                  .map((child) =>
                    renderObjectChild(layoutId, child, highlightedChildIds, cameraZoom),
                  )}
              </Group>
            ) : (
              <Group listening={false} opacity={(layer.opacity ?? 100) / 100}>
                {layer.layers.map((child) =>
                  renderObjectChild(layoutId, child, highlightedChildIds, cameraZoom),
                )}
              </Group>
            )}
          </DimmedAncestorContext.Provider>
        </ArtworkObjectRotatedFrame>
      )}
    </ArtworkLayerFrame>
  );
}, areObjectCanvasItemPropsEqual);

ArtworkObjectCanvasItem.displayName = 'ArtworkObjectCanvasItem';

export default ArtworkObjectCanvasItem;
