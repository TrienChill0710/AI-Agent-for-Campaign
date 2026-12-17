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
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { commitMeshWarp } from '@/lib/artwork/warpText/meshWarpMeasure';
import { WaveWarpHandles } from '@/components/artwork/editor/layers/specialText/WaveWarpHandles';
import { useArtworkTextFrameGeometry } from '@/hooks/artwork/editor/warpText/useArtworkTextFrameGeometry';
import { WARP_BOUNDS_DEFAULT } from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';
import { useReactiveWarpCache } from '@/hooks/artwork/editor/warpText/useReactiveWarpCache';
import type { ArtworkTextWaveWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  clampHeightScale,
  resolveWaveDisplayKnots,
  scaleWaveKnotsY,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath';
import type { ArtworkTextWaveKnots } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveTypes';

interface WaveWarpHandlesOverlayProps {
  layout: ArtworkLayoutItem;
  layer: ArtworkTextLayer;
  /** Whether the layer is selected (handles only show when selected + transform mode). */
  isSelected: boolean;
  /** Whether the layer is currently being edited (handles hidden while editing). */
  isEditing: boolean;
  /** Canvas zoom factor. Knot dims scale via `scaleWarpKnotCanvas` (clamped). */
  zoom?: number;
}

/** Renders the wave warp knot handles + baseline in the dedicated
 * `artwork-warp-handles` layer so dragging a knot only batchDraws that layer,
 * not the board layer. Frame geometry is derived from the same caches the
 * board item maintains. The handle nodes themselves are created imperatively
 * inside `WaveWarpHandles` (bypassing react-konva event dispatch during drag). */
export default function WaveWarpHandlesOverlay({
  layout,
  layer,
  isSelected,
  isEditing,
  zoom,
}: WaveWarpHandlesOverlayProps): React.ReactElement | null {
  const payload = layer.warp.payload as ArtworkTextWaveWarpPayload;
  const defaultBounds = useMemo(() => WARP_BOUNDS_DEFAULT(layer), [layer]);
  const {
    bounds: warpBounds,
    size: measuredSizeOpt,
    layerDragging,
  } = useReactiveWarpCache(layer.id, defaultBounds);
  const showHandles = isSelected && !isEditing && payload.mode === 'transform' && !layerDragging;
  const showGuide = isSelected && !isEditing && !layerDragging;
  const measuredSize = measuredSizeOpt ?? {
    width: Math.max(1, layer.width),
    height: Math.max(1, layer.height),
  };

  const { isWaveWarp, padLeft, padTop, frameX, frameY, frameWidth, frameHeight } =
    useArtworkTextFrameGeometry({
      layer,
      isEditing,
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
    (nextPayload: ArtworkTextWaveWarpPayload) => {
      commitMeshWarp(layout.id, layer, { type: 'wave', payload: nextPayload });
    },
  );
  useEffect(() => () => flushCommit(), [flushCommit]);

  if (!isWaveWarp) return null;

  const heightScale = clampHeightScale(payload.heightScale);
  const displayKnots = resolveWaveDisplayKnots(payload, Math.max(1, layer.width), layer.font.size);

  const writeCustom = (nextDisplay: ArtworkTextWaveKnots, commit: boolean) => {
    const unscaled = scaleWaveKnotsY(nextDisplay, 1 / heightScale);
    const nextPayload: ArtworkTextWaveWarpPayload = {
      ...payload,
      curve: 100,
      customKnots: unscaled,
    };
    if (commit) {
      scheduleCommit(nextPayload);
      return;
    }
    const store = useArtworkEditorStore.getState();
    store.updateTextWarp(layout.id, layer.id, { type: 'wave', payload: nextPayload });
  };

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
            <WaveWarpHandles
              knots={displayKnots}
              preset={payload.preset}
              showHandles={showHandles}
              showGuide={showGuide}
              rotation={layer.rotation ?? 0}
              flipX={layer.transform.flipX}
              flipY={layer.transform.flipY}
              layerId={layer.id}
              onKnotsCommit={isEditing ? undefined : (next) => writeCustom(next, true)}
              zoom={zoom}
            />
          </Group>
        </Group>
      </Group>
    </Group>
  );
}

/**
 * Find the active wave text layer for the given layout (selected + wave warp).
 * Returns null when no such layer exists (e.g. selection is empty, a non-wave
 * layer, or multi-selection).
 */
export function findActiveWaveLayer(
  layout: ArtworkLayoutItem,
  selectedLayerIds: readonly string[],
): ArtworkTextLayer | null {
  if (selectedLayerIds.length !== 1) return null;
  const id = selectedLayerIds[0];
  for (const l of layout.layers ?? []) {
    if (!isArtworkTextLayer(l)) continue;
    if (l.id !== id) continue;
    if (l.warp.type !== 'wave') return null;
    return l;
  }
  return null;
}
