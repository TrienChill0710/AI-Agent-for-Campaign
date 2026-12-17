'use client';

import type React from 'react';
import { useEffect, useMemo } from 'react';
import { Group } from 'react-konva';

import { useRafBatchedCallback } from '@/hooks/useRafBatchedCallback';

import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { commitMeshWarp } from '@/lib/artwork/warpText/meshWarpMeasure';
import { DistortWarpHandles } from '@/components/artwork/editor/layers/specialText/DistortWarpHandles';
import { useArtworkTextFrameGeometry } from '@/hooks/artwork/editor/warpText/useArtworkTextFrameGeometry';
import { WARP_BOUNDS_DEFAULT } from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';
import { useReactiveWarpCache } from '@/hooks/artwork/editor/warpText/useReactiveWarpCache';
import type { ArtworkTextDistortWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import type { DistortPoints } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortTypes';

interface DistortWarpHandlesOverlayProps {
  layout: ArtworkLayoutItem;
  layer: ArtworkTextLayer;
  /** Whether the layer is selected (handles only show when selected + transform mode). */
  isSelected: boolean;
  /** Whether the layer is currently being edited (handles hidden while editing). */
  isEditing: boolean;
  zoom?: number;
  distortEditSize?: { width: number; height: number } | null;
}

/** Renders the distort warp knot handles + outline in the dedicated
 * `artwork-warp-handles` layer so dragging a knot only batchDraws that layer,
 * not the board layer (which holds the rasterized text image). Frame geometry
 * is derived from the same caches the board item maintains. The handle nodes
 * themselves are created imperatively inside `DistortWarpHandles` (bypassing
 * react-konva event dispatch during drag). */
export default function DistortWarpHandlesOverlay({
  layout,
  layer,
  isSelected,
  isEditing,
  zoom,
  distortEditSize,
}: DistortWarpHandlesOverlayProps): React.ReactElement | null {
  const payload = layer.warp.payload as ArtworkTextDistortWarpPayload;
  const activePoints: DistortPoints = payload;
  const defaultBounds = useMemo(() => WARP_BOUNDS_DEFAULT(layer), [layer]);
  const {
    bounds: warpBounds,
    size: measuredSizeOpt,
    layerDragging,
  } = useReactiveWarpCache(layer.id, defaultBounds);
  const showHandles =
    isSelected && !isEditing && activePoints.mode === 'transform' && !layerDragging;
  const measuredSize = measuredSizeOpt ?? {
    width: Math.max(1, layer.width),
    height: Math.max(1, layer.height),
  };

  const { isDistortWarp, padLeft, padTop, frameX, frameY, frameWidth, frameHeight } =
    useArtworkTextFrameGeometry({
      layer,
      isEditing,
      distortEditSize,
      measuredSize,
      warpBounds,
    });

  // Knot-drag END commits (updateTextWarp + commitCanvas) re-render the whole
  // editor tree; deflecting the write to the next animation frame keeps the
  // pointer-up event snappy (trace: 100-195ms microtask drain per release).
  // The final fast-path preview stays painted until the commit lands, so the
  // canvas never snaps back. Late commits are flushed on unmount so a fast
  // selection change right after a drag doesn't drop the last edit.
  const { schedule: scheduleCommit, flush: flushCommit } = useRafBatchedCallback(
    (next: DistortPoints) => {
      commitMeshWarp(layout.id, layer, { type: 'distort', payload: next });
    },
  );
  useEffect(() => () => flushCommit(), [flushCommit]);

  if (!isDistortWarp) return null;

  const handleCommit = (next: DistortPoints) => scheduleCommit(next);

  return (
    <Group x={layout.xCoordinate} y={layout.yCoordinate}>
      <Group
        x={frameX + frameWidth / 2}
        y={frameY + frameHeight / 2}
        offsetX={frameWidth / 2}
        offsetY={frameHeight / 2}
        rotation={layer.rotation ?? 0}
      >
        <Group
          x={frameWidth / 2}
          y={frameHeight / 2}
          offsetX={frameWidth / 2}
          offsetY={frameHeight / 2}
          scaleX={layer.transform.flipX ? -1 : 1}
          scaleY={layer.transform.flipY ? -1 : 1}
        >
          <Group x={padLeft - warpBounds.x} y={padTop - warpBounds.y}>
            <DistortWarpHandles
              offsetX={0}
              offsetY={0}
              distortPoints={activePoints}
              rotation={layer.rotation ?? 0}
              flipX={layer.transform.flipX}
              flipY={layer.transform.flipY}
              layerId={layer.id}
              onDistortPointsCommit={handleCommit}
              showHandles={showHandles}
              zoom={zoom}
            />
          </Group>
        </Group>
      </Group>
    </Group>
  );
}

/**
 * Find the active distort text layer for the given layout (selected + distort
 * warp). Returns null when no such layer exists (e.g. selection is empty, a
 * non-distort layer, or multi-selection).
 */
export function findActiveDistortLayer(
  layout: ArtworkLayoutItem,
  selectedLayerIds: readonly string[],
): ArtworkTextLayer | null {
  if (selectedLayerIds.length !== 1) return null;
  const id = selectedLayerIds[0];
  for (const l of layout.layers ?? []) {
    if (!isArtworkTextLayer(l)) continue;
    if (l.id !== id) continue;
    if (l.warp.type !== 'distort') return null;
    return l;
  }
  return null;
}
