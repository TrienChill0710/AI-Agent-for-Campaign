'use client';

import type Konva from 'konva';
import type React from 'react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Group, Rect } from 'react-konva';
import ArtworkHoverBorder from '@/components/artwork/editor/chrome/ArtworkHoverBorder';
import {
  handleCursor,
  handleCursorReset,
  pinNode,
} from '@/components/artwork/editor/chrome/canvasUtils';
import { PA_HANDLE_BRAND } from '@/lib/editor/printAreaHandleStyles';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

type ArtworkMultiLayoutChromeProps = {
  layoutId: string;
  onMoveLayout: (id: string, x: number, y: number) => void;
  /** Fired when the multi-layout drag session ends. */
  onDragEnd?: () => void;
  /**
   * Shared-layer pick mode: always span the layout (board) bounds,
   * ignoring selected-layer bounds, so the frame connects the boards instead
   * of hugging the layers inside them.
   */
  individualFrameMode?: boolean;
};

export default function ArtworkMultiLayoutChrome({
  layoutId,
  onMoveLayout,
  onDragEnd,
  individualFrameMode = false,
}: ArtworkMultiLayoutChromeProps): React.ReactElement | null {
  const layoutItems = useArtworkEditorStore((s) => s.layoutItems);
  const selectedLayoutIds = useArtworkEditorStore((s) => s.selectedLayoutIds);
  const selectedLayers = useArtworkEditorStore((s) => s.selectedLayers);

  const bounds = useMemo(() => {
    const active = layoutItems.find((l) => l.id === layoutId);
    if (!active) return null;

    const selectedLayerIdSet = new Set(selectedLayers.map((l) => String(l.id)));

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let count = 0;

    for (const layout of layoutItems) {
      if (!selectedLayoutIds.includes(layout.id)) continue;
      // The virtual canvas layout (0×0 at origin) is not a real board — including it
      // would shift the union frame off the boards and make it larger than them.
      if (layout.isCanvas) continue;

      const dx = layout.xCoordinate - active.xCoordinate;
      const dy = layout.yCoordinate - active.yCoordinate;
      const layers = layout.layers ?? [];

      const hasSelectedLayers = layers.some(
        (l) => 'id' in l && selectedLayerIdSet.has(String(l.id)),
      );

      if (!individualFrameMode && hasSelectedLayers) {
        for (const layer of layers) {
          if (!('id' in layer) || !selectedLayerIdSet.has(String(layer.id))) continue;
          const lx = dx + (layer as { xCoordinate: number }).xCoordinate;
          const ly = dy + (layer as { yCoordinate: number }).yCoordinate;
          minX = Math.min(minX, lx);
          minY = Math.min(minY, ly);
          maxX = Math.max(maxX, lx + (layer as { width: number }).width);
          maxY = Math.max(maxY, ly + (layer as { height: number }).height);
          count += 1;
        }
      } else {
        minX = Math.min(minX, dx);
        minY = Math.min(minY, dy);
        maxX = Math.max(maxX, dx + layout.width);
        maxY = Math.max(maxY, dy + layout.height);
        count += 1;
      }
    }

    if (count < 2) return null;
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  }, [layoutItems, selectedLayoutIds, selectedLayers, layoutId, individualFrameMode]);

  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>) => {
      const active = layoutItems.find((l) => l.id === layoutId);
      if (!active) return;
      e.cancelBubble = true;
      dragOriginRef.current = { x: active.xCoordinate, y: active.yCoordinate };
      setIsDragging(true);
    },
    [layoutItems, layoutId],
  );

  const handleDragMove = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>) => {
      if (!dragOriginRef.current) return;
      e.cancelBubble = true;
      const node = e.target;
      onMoveLayout(
        layoutId,
        dragOriginRef.current.x + node.x(),
        dragOriginRef.current.y + node.y(),
      );
    },
    [layoutId, onMoveLayout],
  );

  const handleDragEnd = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>) => {
      e.cancelBubble = true;
      dragOriginRef.current = null;
      setIsDragging(false);
      onDragEnd?.();
    },
    [onDragEnd],
  );

  if (!bounds) return null;

  return (
    <Group x={bounds.x} y={bounds.y}>
      <Rect
        width={bounds.width}
        height={bounds.height}
        fill='rgba(0,0,0,0)'
        draggable
        dragBoundFunc={pinNode}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
        onMouseEnter={handleCursor('move')}
        onMouseLeave={handleCursorReset}
      />
      {!isDragging && (
        <ArtworkHoverBorder
          frameWidth={bounds.width}
          frameHeight={bounds.height}
          stroke={PA_HANDLE_BRAND}
        />
      )}
    </Group>
  );
}
