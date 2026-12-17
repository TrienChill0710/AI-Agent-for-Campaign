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
import { WrapWarpHandles } from '@/components/artwork/editor/layers/specialText/WrapWarpHandles';
import { WrapShapeOutlineHandles } from '@/components/artwork/editor/layers/specialText/WrapShapeOutlineHandles';
import { useArtworkTextFrameGeometry } from '@/hooks/artwork/editor/warpText/useArtworkTextFrameGeometry';
import { WARP_BOUNDS_DEFAULT } from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';
import { useReactiveWarpCache } from '@/hooks/artwork/editor/warpText/useReactiveWarpCache';
import type {
  ArtworkTextWrapKnots,
  ArtworkTextWrapWarpPayload,
  WrapEditBezierKnot,
  WrapExtraKnot,
  WrapOutlinePath,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  normalizeWrapExtras,
  normalizeWrapKnots,
  resolveWrapExtras,
  resolveWrapKnots,
  scaleWrapExtrasAmplitude,
  scaleWrapKnotsAmplitude,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapMath';
import { clampHeightScale as clampWrapHeightScale } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath';

interface WrapWarpHandlesOverlayProps {
  layout: ArtworkLayoutItem;
  layer: ArtworkTextLayer;
  /** Whether the layer is selected (handles only show when selected + transform mode). */
  isSelected: boolean;
  /** Whether the layer is currently being edited (handles hidden while editing). */
  isEditing: boolean;
  /** Canvas zoom factor. Knot dims scale via `scaleWarpKnotCanvas` (clamped). */
  zoom?: number;
}

/** Renders the wrap warp knot handles + outline in the dedicated
 * `artwork-warp-handles` layer so dragging a knot only batchDraws that layer,
 * not the board layer. Frame geometry is derived from the same caches the
 * board item maintains. The handle nodes themselves are created imperatively
 * inside `WrapWarpHandles` (bypassing react-konva event dispatch during drag). */
export default function WrapWarpHandlesOverlay({
  layout,
  layer,
  isSelected,
  isEditing,
  zoom,
}: WrapWarpHandlesOverlayProps): React.ReactElement | null {
  const payload = layer.warp.payload as ArtworkTextWrapWarpPayload;
  const defaultBounds = useMemo(() => WARP_BOUNDS_DEFAULT(layer), [layer]);
  const {
    bounds: warpBounds,
    size: measuredSizeOpt,
    layerDragging,
  } = useReactiveWarpCache(layer.id, defaultBounds);
  const showHandles = isSelected && !isEditing && payload.mode === 'transform' && !layerDragging;
  const measuredSize = measuredSizeOpt ?? {
    width: Math.max(1, layer.width),
    height: Math.max(1, layer.height),
  };

  const { isWrapWarp, padLeft, padTop, frameX, frameY, frameWidth, frameHeight } =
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
  const { schedule: scheduleWrapCommit, flush: flushWrapCommit } = useRafBatchedCallback(
    (nextPayload: ArtworkTextWrapWarpPayload) => {
      commitMeshWarp(layout.id, layer, { type: 'wrap', payload: nextPayload });
    },
  );
  useEffect(() => () => flushWrapCommit(), [flushWrapCommit]);

  if (!isWrapWarp) return null;

  const heightScale = clampWrapHeightScale(payload.heightScale);
  const baseKnots = resolveWrapKnots(payload, Math.max(1, layer.width), layer.font.size);
  const scaledDisplayKnots = scaleWrapKnotsAmplitude(baseKnots, heightScale);

  const writeCustom = (nextDisplay: ArtworkTextWrapKnots, commit: boolean) => {
    const nextPayload: ArtworkTextWrapWarpPayload = {
      ...payload,
      customKnots: normalizeWrapKnots(
        scaleWrapKnotsAmplitude(nextDisplay, 1 / heightScale),
        payload.curve,
      ),
    };
    if (commit) {
      scheduleWrapCommit(nextPayload);
      return;
    }
    const store = useArtworkEditorStore.getState();
    store.updateTextWarp(layout.id, layer.id, { type: 'wrap', payload: nextPayload });
  };

  const writeExtras = (nextExtras: WrapExtraKnot[], commit: boolean) => {
    const curveFrame = normalizeWrapExtras(
      scaleWrapExtrasAmplitude(nextExtras, 1 / heightScale),
      payload.curve,
    );
    const nextPayload: ArtworkTextWrapWarpPayload = {
      ...payload,
      extraKnots: curveFrame.length ? curveFrame : undefined,
    };
    if (commit) {
      scheduleWrapCommit(nextPayload);
      return;
    }
    const store = useArtworkEditorStore.getState();
    store.updateTextWarp(layout.id, layer.id, { type: 'wrap', payload: nextPayload });
  };

  // Insert = ONE undo step: the subdivided mid-anchor handle (customKnots) and
  // the new edge knot land in the same commit.
  const writeInsert = (nextKnots: ArtworkTextWrapKnots, nextExtras: WrapExtraKnot[]) => {
    const curveFrameKnots = normalizeWrapKnots(
      scaleWrapKnotsAmplitude(nextKnots, 1 / heightScale),
      payload.curve,
    );
    const curveFrameExtras = normalizeWrapExtras(
      scaleWrapExtrasAmplitude(nextExtras, 1 / heightScale),
      payload.curve,
    );
    scheduleWrapCommit({
      ...payload,
      customKnots: curveFrameKnots,
      extraKnots: curveFrameExtras.length ? curveFrameExtras : undefined,
    });
  };

  // Uploaded custom shape: commit the deformed outline back to uploadedShape.outline
  // (US-07D v1.4 AC12). The outline is the source of truth for Area-Text layout.
  const writeOutline = (next: WrapOutlinePath, commit: boolean) => {
    const nextPayload: ArtworkTextWrapWarpPayload = {
      ...payload,
      uploadedShape: payload.uploadedShape
        ? { ...payload.uploadedShape, outline: next }
        : undefined,
    };
    if (commit) {
      scheduleWrapCommit(nextPayload);
      return;
    }
    const store = useArtworkEditorStore.getState();
    store.updateTextWarp(layout.id, layer.id, { type: 'wrap', payload: nextPayload });
  };

  // Persist the on-demand Bezier knots so they survive leaving/re-entering
  // transform mode. Insert = 1 undo step (knots are part of the payload).
  const writeEditKnots = (next: WrapEditBezierKnot[]) => {
    scheduleWrapCommit({
      ...payload,
      uploadedShape: payload.uploadedShape
        ? { ...payload.uploadedShape, editKnots: next }
        : undefined,
    });
  };

  // Drag-end commit: the deformed outline AND the dragged knot
  // (point/anchors/handles) in ONE undo step — so leaving/re-entering
  // transform mode restores the knot exactly where the drag left it.
  const writeDragEnd = (next: WrapOutlinePath, knots: WrapEditBezierKnot[]) => {
    scheduleWrapCommit({
      ...payload,
      uploadedShape: payload.uploadedShape
        ? { ...payload.uploadedShape, outline: next, editKnots: knots }
        : undefined,
    });
  };

  const uploadedOutline = payload.uploadedShape?.outline;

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
            {uploadedOutline ? (
              <WrapShapeOutlineHandles
                outline={uploadedOutline}
                editKnots={payload.uploadedShape?.editKnots}
                showHandles={showHandles}
                layerId={layer.id}
                onOutlineCommit={isEditing ? undefined : (next) => writeOutline(next, true)}
                onEditKnotsCommit={isEditing ? undefined : writeEditKnots}
                onDragEndCommit={isEditing ? undefined : writeDragEnd}
                zoom={zoom}
              />
            ) : (
              <WrapWarpHandles
                knots={scaledDisplayKnots}
                extras={resolveWrapExtras(payload)}
                showHandles={showHandles}
                rotation={layer.rotation ?? 0}
                flipX={layer.transform.flipX}
                flipY={layer.transform.flipY}
                layerId={layer.id}
                onKnotsCommit={isEditing ? undefined : (next) => writeCustom(next, true)}
                onExtrasCommit={isEditing ? undefined : (next) => writeExtras(next, true)}
                onInsertCommit={isEditing ? undefined : writeInsert}
                zoom={zoom}
              />
            )}
          </Group>
        </Group>
      </Group>
    </Group>
  );
}

/**
 * Find the active wrap text layer for the given layout (selected + wrap warp).
 * Returns null when no such layer exists (e.g. selection is empty, a non-wrap
 * layer, or multi-selection).
 */
export function findActiveWrapLayer(
  layout: ArtworkLayoutItem,
  selectedLayerIds: readonly string[],
): ArtworkTextLayer | null {
  if (selectedLayerIds.length !== 1) return null;
  const id = selectedLayerIds[0];
  for (const l of layout.layers ?? []) {
    if (!isArtworkTextLayer(l)) continue;
    if (l.id !== id) continue;
    if (l.warp.type !== 'wrap') return null;
    return l;
  }
  return null;
}
