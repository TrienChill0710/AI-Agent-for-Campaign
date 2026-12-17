'use client';

import type Konva from 'konva';
import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Circle, Group, Rect } from 'react-konva';
import ArtworkHoverBorder from '@/components/artwork/editor/chrome/ArtworkHoverBorder';
import RotateHandle from '@/components/artwork/editor/chrome/RotateHandle';
import {
  handleCursor,
  handleCursorReset,
  pinNode,
  scaleHandleCanvas,
} from '@/components/artwork/editor/chrome/canvasUtils';
import { ARTWORK_CHROME_NODE_NAME } from '@/lib/artwork/objectThumbnail';
import {
  PA_CORNER_ANCHOR,
  PA_CORNER_STROKE_WIDTH,
  PA_HANDLE_BRAND,
  PA_HANDLE_FILL,
  PA_HANDLE_SHARED,
} from '@/lib/editor/printAreaHandleStyles';
import { getPrintAreaResizeCursor } from '@/lib/editor/printAreaTransformerCursors';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { useArtworkMultiSelection } from '@/hooks/artwork/editor/useArtworkMultiSelection';
import { boxCenter, type RotatedRect } from '@makeit-pod/core/shared/geometry/bounds';
import {
  getArtworkLayerVisualBounds,
  padSelectionFrame,
} from '@makeit-pod/core/artwork/queries/selectionBounds';
import { type Point, ZERO_POINT } from '@makeit-pod/core/shared/geometry/point';

import { useTextEffectPreviewVersion } from '@/hooks/artwork/editor/useTextEffectPreview';
import { withTextEffectPreview } from '@/lib/artwork/textEffectPreview';

import {
  ARTWORK_OBJECT_CHROME_GREEN,
  buildChromeBox,
  isSameChromeBox,
  type Box,
  type ChromeVariant,
  type CornerAnchor,
} from './multiSelectionChromeHelpers';
import { useMultiSelectionGesture } from './useMultiSelectionGesture';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';
import { artworkLayerSet, artworkTextWarps } from '@/lib/artwork/layerSet';
import { findTopLevelLayerAtPoint } from '@makeit-pod/core/artwork/queries/hitTest';
import { resolveSelectedLayerMode } from '@makeit-pod/core/artwork/commands/layerTree';
import { isSharedLayer } from '@makeit-pod/core/artwork/model/sharedLayer';

export { ARTWORK_OBJECT_CHROME_GREEN } from './multiSelectionChromeHelpers';

const CORNER_HANDLE_RADIUS = PA_CORNER_ANCHOR / 2;

type ArtworkMultiSelectionChromeProps = {
  layoutId: string;
  layers: SelectableArtworkLayer[];
  rotateIcon: HTMLImageElement | null;
  zoom?: number;
  variant?: ChromeVariant;
  chromeColor?: string;
  layerCoordinateOffset?: Point;
  pointerCoordinateOffset?: Point;
  onInteractStart?: () => void;
  onTransformStateChange?: (isTransforming: boolean) => void;
  objectRootLayer?: SelectableArtworkLayer;
  hideHandles?: boolean;
};

export default function ArtworkMultiSelectionChrome({
  layoutId,
  layers,
  rotateIcon,
  zoom = 1,
  variant = 'multi',
  chromeColor: chromeColorProp,
  layerCoordinateOffset,
  pointerCoordinateOffset,
  onInteractStart,
  onTransformStateChange,
  objectRootLayer,
  hideHandles = false,
}: ArtworkMultiSelectionChromeProps): React.ReactElement | null {
  const boxRotation = useArtworkEditorStore((s) => s.multiSelectionBoxRotation);
  const layoutItems = useArtworkEditorStore((s) => s.layoutItems);
  const selectedLayoutIds = useArtworkEditorStore((s) => s.selectedLayoutIds);
  const coordinateOffset = layerCoordinateOffset ?? ZERO_POINT;
  const pointerOffset = pointerCoordinateOffset ?? ZERO_POINT;
  const { byLayout } = useArtworkMultiSelection();
  const spansLayouts = useMemo(() => {
    if (variant !== 'multi') return false;
    if (byLayout.size > 1) return true;
    return layoutItems.some(
      (layout) =>
        !layout.isCanvas && selectedLayoutIds.includes(layout.id) && !byLayout.has(layout.id),
    );
  }, [byLayout, layoutItems, selectedLayoutIds, variant]);
  const effectiveByLayout = useMemo(
    () =>
      variant === 'object' || spansLayouts
        ? new Map<string, SelectableArtworkLayer[]>([[layoutId, layers]])
        : byLayout,
    [byLayout, layoutId, layers, spansLayouts, variant],
  );
  const multiBoxRotation = spansLayouts ? 0 : boxRotation;
  const effectiveBoxRotation =
    variant === 'object' && objectRootLayer ? (objectRootLayer.rotation ?? 0) : multiBoxRotation;
  const layoutOriginById = useMemo(() => {
    const map = new Map<string, Point>();
    for (const layout of layoutItems) {
      map.set(layout.id, { x: layout.xCoordinate, y: layout.yCoordinate });
    }
    return map;
  }, [layoutItems]);
  const primaryLayoutOrigin = layoutOriginById.get(layoutId) ?? ZERO_POINT;

  const getLayoutOffset = useCallback(
    (groupLayoutId: string): Point => {
      if (variant === 'object') {
        return groupLayoutId === layoutId ? coordinateOffset : ZERO_POINT;
      }
      const origin = layoutOriginById.get(groupLayoutId);
      if (!origin) return ZERO_POINT;
      return {
        x: origin.x - primaryLayoutOrigin.x,
        y: origin.y - primaryLayoutOrigin.y,
      };
    },
    [
      coordinateOffset,
      layoutId,
      layoutOriginById,
      primaryLayoutOrigin.x,
      primaryLayoutOrigin.y,
      variant,
    ],
  );

  const previewVersion = useTextEffectPreviewVersion();

  const fullyContainedLayouts = useMemo(() => {
    if (variant !== 'multi' || spansLayouts) return [];
    const byLayoutIds = new Set(effectiveByLayout.keys());
    return layoutItems.filter(
      (l) => selectedLayoutIds.includes(l.id) && !byLayoutIds.has(l.id) && !l.isCanvas,
    );
  }, [layoutItems, selectedLayoutIds, effectiveByLayout, spansLayouts, variant]);

  const selectionFrames = useMemo(() => {
    void previewVersion;
    const frames: RotatedRect[] = [];
    for (const [groupLayoutId, groupLayers] of effectiveByLayout) {
      const offset = getLayoutOffset(groupLayoutId);
      for (const layer of groupLayers) {
        frames.push(
          padSelectionFrame(
            getArtworkLayerVisualBounds(
              artworkTextWarps,
              editorTextMeasurements,
              withTextEffectPreview(layer),
              offset,
            ),
          ),
        );
      }
    }
    for (const layout of fullyContainedLayouts) {
      const offset = getLayoutOffset(layout.id);
      frames.push({
        x: offset.x,
        y: offset.y,
        width: layout.width,
        height: layout.height,
        rotation: 0,
      });
    }
    return frames;
  }, [effectiveByLayout, getLayoutOffset, previewVersion, fullyContainedLayouts]);

  const isSharedSelection = useMemo(() => {
    if (variant !== 'multi') return false;
    const selected = [...effectiveByLayout.values()].flat();
    return selected.length > 0 && selected.every(isSharedLayer);
  }, [effectiveByLayout, variant]);

  const [box, setBox] = useState<Box | null>(() =>
    buildChromeBox(selectionFrames, effectiveBoxRotation, variant),
  );

  const pivotOf = useCallback(
    (target: Box): Point =>
      variant === 'object' && objectRootLayer
        ? { x: objectRootLayer.width / 2, y: objectRootLayer.height / 2 }
        : boxCenter(target),
    [variant, objectRootLayer],
  );

  const chromeGroupRef = useRef<Konva.Group>(null);
  const [isMoveDragging, setIsMoveDragging] = useState(false);

  const {
    beginGesture,
    endGesture,
    handleMoveDrag,
    handleResizeDrag,
    handleRotateDrag,
    isGesturing,
    isResizeGesture,
  } = useMultiSelectionGesture({
    layoutId,
    variant,
    box,
    objectRootLayer,
    coordinateOffset,
    pointerOffset,
    effectiveByLayout,
    getLayoutOffset,
    pivotOf,
    chromeGroupRef,
    onInteractStart,
    onTransformStateChange,
    setBox,
    containedLayouts: fullyContainedLayouts,
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: isGesturing is a ref — reading it inside the effect avoids stale closure without subscribing to re-renders
  useEffect(() => {
    if (layers.length === 0) return;
    const followsLayers = variant === 'multi' && isResizeGesture.current;
    if (isGesturing.current && !followsLayers) return;
    const next = buildChromeBox(selectionFrames, effectiveBoxRotation, variant);
    setBox((prev) => (isSameChromeBox(prev, next) ? prev : next));
  }, [effectiveBoxRotation, layers.length, selectionFrames, variant]);

  const handleBoxClick = useCallback(
    (event: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (variant !== 'multi' || !(event.evt as MouseEvent).shiftKey) return;
      const point = chromeGroupRef.current?.getParent()?.getRelativePointerPosition();
      const store = useArtworkEditorStore.getState();
      const board = store.layoutItems.find((item) => item.id === layoutId);
      if (!point || !board) return;
      const layer = findTopLevelLayerAtPoint(
        artworkLayerSet,
        board,
        point,
        (candidate): candidate is SelectableArtworkLayer => true,
      );
      if (!layer) return;
      event.cancelBubble = true;
      store.appendLayerSelection(
        layoutId,
        layer.id,
        resolveSelectedLayerMode(artworkLayerSet, layer),
      );
    },
    [layoutId, variant],
  );

  if (!box || (spansLayouts && layers.length < 2)) return null;

  const defaultChromeColor = isSharedSelection ? PA_HANDLE_SHARED : PA_HANDLE_BRAND;
  const chromeColor =
    chromeColorProp ?? (variant === 'object' ? ARTWORK_OBJECT_CHROME_GREEN : defaultChromeColor);
  const z = Math.max(zoom, 0.0001);
  const cornerHandleRadius = scaleHandleCanvas(CORNER_HANDLE_RADIUS, z);
  const cornerStrokeWidth = scaleHandleCanvas(PA_CORNER_STROKE_WIDTH, z);
  const showHandles = !isMoveDragging && !hideHandles;
  const renderPivot = pivotOf(box);
  const corners: Array<{ anchor: CornerAnchor; x: number; y: number }> = [
    { anchor: 'top-left', x: 0, y: 0 },
    { anchor: 'top-right', x: box.width, y: 0 },
    { anchor: 'bottom-left', x: 0, y: box.height },
    { anchor: 'bottom-right', x: box.width, y: box.height },
  ];

  return (
    <Group
      ref={chromeGroupRef}
      name={ARTWORK_CHROME_NODE_NAME}
      x={renderPivot.x}
      y={renderPivot.y}
      offsetX={renderPivot.x - box.x}
      offsetY={renderPivot.y - box.y}
      rotation={box.rotation}
    >
      <Rect
        width={box.width}
        height={box.height}
        fill='rgba(0,0,0,0)'
        draggable={variant !== 'object'}
        dragBoundFunc={pinNode}
        onDragStart={(e) => {
          setIsMoveDragging(true);
          beginGesture(e, null);
        }}
        onDragMove={handleMoveDrag}
        onDragEnd={(e) => {
          setIsMoveDragging(false);
          endGesture(e);
        }}
        onClick={handleBoxClick}
        onTap={handleBoxClick}
        onMouseEnter={handleCursor('move')}
        onMouseLeave={handleCursorReset}
      />

      {/* The frame border stays visible while the box is being dragged — the
          selection box must remain on screen while moving the selection. */}
      <ArtworkHoverBorder frameWidth={box.width} frameHeight={box.height} stroke={chromeColor} />

      {showHandles &&
        corners.map(({ anchor, x, y }) => (
          <Circle
            key={anchor}
            x={x}
            y={y}
            radius={cornerHandleRadius}
            fill={PA_HANDLE_FILL}
            stroke={chromeColor}
            strokeWidth={cornerStrokeWidth}
            draggable
            dragBoundFunc={pinNode}
            onDragStart={(e) => beginGesture(e, anchor)}
            onDragMove={handleResizeDrag}
            onDragEnd={endGesture}
            onMouseEnter={handleCursor(getPrintAreaResizeCursor(anchor, box.rotation))}
            onMouseLeave={handleCursorReset}
          />
        ))}

      {showHandles && !spansLayouts && (
        <RotateHandle
          centerX={box.width / 2}
          frameBottom={box.height}
          rotateIcon={rotateIcon}
          zoom={zoom}
          onDragStart={(e) => beginGesture(e, null)}
          onDragMove={handleRotateDrag}
          onDragEnd={endGesture}
        />
      )}
    </Group>
  );
}
