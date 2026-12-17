'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { TextResizeEdit } from '@makeit-pod/core/artwork/layers/text/commands';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { artworkTextWarps } from '@/lib/artwork/layerSet';
import { planPluginWarpFrameResize } from '@/lib/artwork/warpText/pluginWarpResize';
import type { ArtworkTextResizeAnchor } from '@/components/artwork/editor/layers/text/ArtworkTextSelectionChrome';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { textResizeDragState } from '@/lib/artwork/textResizeDragState';
import { useMeshResize } from '@/hooks/artwork/editor/warpText/useMeshResize';
import { useRafBatchedCallback } from '@/hooks/useRafBatchedCallback';
import { flushTextDragPreview, setTextDragPreview } from '@/lib/artwork/warpText/textDragPreview';
import {
  MIN_CONTENT_SIZE,
  resetJustDragged,
} from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';

type Params = {
  layoutId: string;
  layer: ArtworkTextLayer;
  isDistortWarp: boolean;
  isWaveWarp: boolean;
  isWrapWarp: boolean;
  isMeshWarp: boolean;
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
  warpBoundsRef: React.MutableRefObject<{ x: number; y: number }>;
  measuredSizeRef: React.MutableRefObject<{ width: number; height: number }>;
  setWarpBounds: (next: { x: number; y: number }) => void;
  setMeasuredSize: (next: { width: number; height: number }) => void;
  bumpRender: () => void;
  onDragStateChange?: (isDragging: boolean) => void;
  onSelect: (layerId: string, isShift: boolean) => void;
};

type NormalTextResizePreview = {
  bounds: { width: number; height: number; rotation: number };
  position?: { x: number; y: number };
};

export function useArtworkTextResize({
  layoutId,
  layer,
  isDistortWarp,
  isWaveWarp,
  isWrapWarp,
  isMeshWarp,
  padLeft,
  padRight,
  padTop,
  padBottom,
  warpBoundsRef,
  measuredSizeRef,
  setWarpBounds,
  setMeasuredSize,
  bumpRender,
  onDragStateChange,
  onSelect,
}: Params) {
  const resizeStartPosRef = useRef({ x: 0, y: 0 });
  const isResizingRef = useRef(false);
  const [normalResizePreview, setNormalResizePreview] = useState<NormalTextResizePreview | null>(
    null,
  );
  const pendingNormalResizeRef = useRef<NormalTextResizePreview | null>(null);
  const previewFrameRef = useRef<number | null>(null);

  const scheduleNormalResizePreview = useCallback((edit: NormalTextResizePreview) => {
    pendingNormalResizeRef.current = edit;
    if (previewFrameRef.current != null) return;
    previewFrameRef.current = requestAnimationFrame(() => {
      previewFrameRef.current = null;
      setNormalResizePreview(pendingNormalResizeRef.current);
    });
  }, []);

  // rAF-batched store write for warp-layer resize so multiple dragmove ticks in
  // a single frame coalesce into one resizeTextLayer call. The latest edit wins.
  const { schedule: scheduleWarpResize, flush: flushWarpResize } = useRafBatchedCallback(
    (edit: TextResizeEdit) => {
      useArtworkEditorStore.getState().resizeTextLayer(layoutId, layer.id, edit);
    },
  );

  const { snapshotMeshStart, resizeMesh } = useMeshResize({
    layer,
    isDistortWarp,
    isWaveWarp,
    isWrapWarp,
    warpBoundsRef,
    measuredSizeRef,
    resizeStartPosRef,
    setWarpBounds,
    setMeasuredSize,
  });

  // rAF-batched mesh resize preview: the pointer emits faster than the canvas
  // paints, so computing geometry per event draws a frame that lags the pointer
  // and the anchored edge visibly drifts while dragging fast. One resizeMesh per
  // rAF keeps geometry and paint in step — the pinned edge holds at any speed.
  const { schedule: scheduleMeshResize, flush: flushMeshResize } = useRafBatchedCallback(
    (work: { cw: number; ch: number; anchor: ArtworkTextResizeAnchor }) => {
      resizeMesh(work.cw, work.ch, work.anchor);
    },
  );

  // A warp plugin's resize is planned from the layer and frame as the drag started: its
  // frame is the measured ink or the payload's box, not the layer box.
  const layerRef = useRef(layer);
  layerRef.current = layer;
  // The plan is previewed on the layer while dragging (one rAF-batched write per frame to
  // the layer's preview, not the store); the store takes it once, on release.
  const { schedule: schedulePluginPreview, flush: flushPluginPreview } = useRafBatchedCallback(
    (edit: TextResizeEdit) => setTextDragPreview(layer.id, edit),
  );
  const pluginResizeStartRef = useRef<{
    layer: ArtworkTextLayer;
    content: { width: number; height: number };
  } | null>(null);

  const handleResize = useCallback(
    (
      newFrameWidth: number,
      newFrameHeight: number,
      dx: number,
      dy: number,
      anchor: ArtworkTextResizeAnchor,
    ) => {
      const contentWidth = Math.max(
        MIN_CONTENT_SIZE,
        isMeshWarp
          ? newFrameWidth - padLeft - padRight
          : Math.round(newFrameWidth - padLeft - padRight),
      );
      const contentHeight = Math.max(
        MIN_CONTENT_SIZE,
        isMeshWarp
          ? newFrameHeight - padTop - padBottom
          : Math.round(newFrameHeight - padTop - padBottom),
      );
      if (isMeshWarp) {
        scheduleMeshResize({ cw: contentWidth, ch: contentHeight, anchor });
        return;
      }

      const edit: NormalTextResizePreview = {
        bounds: { width: contentWidth, height: contentHeight, rotation: layer.rotation },
        position:
          dx !== 0 || dy !== 0
            ? { x: resizeStartPosRef.current.x + dx, y: resizeStartPosRef.current.y + dy }
            : undefined,
      };
      if (layer.warp.type === 'none') {
        scheduleNormalResizePreview(edit);
        return;
      }
      // Warp layers: batch the store write into rAF so multiple dragmove ticks
      // in a single frame coalesce into one resizeTextLayer call.
      const pluginStart = pluginResizeStartRef.current;
      if (pluginStart) {
        const plan = planPluginWarpFrameResize({
          layer: pluginStart.layer,
          startContent: pluginStart.content,
          content: { width: contentWidth, height: contentHeight },
        });
        schedulePluginPreview({ ...plan, position: edit.position });
        return;
      }
      scheduleWarpResize(edit);
    },
    [
      layer,
      isMeshWarp,
      scheduleMeshResize,
      padLeft,
      padRight,
      padTop,
      padBottom,
      scheduleNormalResizePreview,
      scheduleWarpResize,
      schedulePluginPreview,
    ],
  );

  const { schedule: scheduleRotate, flush: flushRotate } = useRafBatchedCallback(
    (rotation: number) => {
      useArtworkEditorStore.getState().updateTextBounds(layoutId, layer.id, {
        width: layer.width,
        height: layer.height,
        rotation: Math.round(rotation),
      });
    },
  );

  const handleRotate = useCallback(
    (rotation: number) => {
      scheduleRotate(rotation);
    },
    [scheduleRotate],
  );

  const handleTransformStart = useCallback(() => {
    onDragStateChange?.(true);
    isResizingRef.current = true;
    if (!isDistortWarp && layer.warp.type === 'none') textResizeDragState.active = true;
    if (isDistortWarp) distortDragState.resizeActive = true;
    if (isWaveWarp) waveDragState.resizeFontSize = layer.font.size;
    if (isWrapWarp) wrapDragState.resizeActive = true;
    // Per-layer scoping of the resize preview: sibling layers re-render on every
    // store update (memo is beaten by fresh callback props), and without the
    // owning layer id they would render THIS layer's resizeGeometry.
    distortDragState.resizeLayerId = isDistortWarp ? layer.id : null;
    waveDragState.resizeLayerId = isWaveWarp ? layer.id : null;
    wrapDragState.resizeLayerId = isWrapWarp ? layer.id : null;
    resizeStartPosRef.current = { x: layer.xCoordinate, y: layer.yCoordinate };
    const startLayer = layerRef.current;
    const pluginWarp = artworkTextWarps.get(startLayer.warp.type);
    pluginResizeStartRef.current =
      pluginWarp && !artworkTextWarps.isBuiltIn(pluginWarp)
        ? {
            layer: startLayer,
            content: pluginWarp.frameSize?.(startLayer.warp.payload as never) ?? {
              ...measuredSizeRef.current,
            },
          }
        : null;
    const orphaned = pendingNormalResizeRef.current;
    if (orphaned && layer.warp.type === 'none') {
      useArtworkEditorStore.getState().resizeTextLayer(layoutId, layer.id, orphaned);
    }
    pendingNormalResizeRef.current = null;
    setNormalResizePreview(null);
    setTextDragPreview(layer.id, null);
    // A knot drag's `justDragged` is consumed by its own post-commit write-back;
    // if that write-back was deduped the flag leaks into this transform and its
    // moveLayer compensation would shift the already-correct release position.
    resetJustDragged();
    snapshotMeshStart();
  }, [
    layoutId,
    layer.id,
    layer.xCoordinate,
    layer.yCoordinate,
    layer.font.size,
    layer.warp.type,
    isDistortWarp,
    isWaveWarp,
    isWrapWarp,
    snapshotMeshStart,
    onDragStateChange,
    measuredSizeRef,
  ]);

  // `reselect` is off when the resize is interrupted (selection chrome or layer unmounted
  // mid-drag): the layer must not be selected again then.
  const endTransform = useCallback(
    (reselect: boolean) => {
      onDragStateChange?.(false);
      isResizingRef.current = false;
      if (previewFrameRef.current != null) {
        cancelAnimationFrame(previewFrameRef.current);
        previewFrameRef.current = null;
      }
      // Flush any pending rAF-batched store writes (rotate, warp resize) before
      // commitCanvas so undo/redo captures the final bounds.
      flushMeshResize();
      flushRotate();
      flushWarpResize();
      flushPluginPreview();
      pluginResizeStartRef.current = null;
      // A mesh box resize is previewed on the layer: the store takes the final edit now
      // (dropped if an undo changed the layer's warp type mid-resize).
      flushTextDragPreview(layoutId, layer.id);
      const finalNormalResize = pendingNormalResizeRef.current;
      pendingNormalResizeRef.current = null;
      if (layer.warp.type === 'none' && finalNormalResize) {
        useArtworkEditorStore.getState().resizeTextLayer(layoutId, layer.id, finalNormalResize);
      }
      setNormalResizePreview(null);
      if (reselect) onSelect(layer.id, false);
      textResizeDragState.active = false;
      distortDragState.resizeActive = false;
      distortDragState.resizeGeometry = null;
      waveDragState.resizeFontSize = 0;
      waveDragState.resizeGeometry = null;
      wrapDragState.resizeActive = false;
      wrapDragState.resizeGeometry = null;
      distortDragState.resizeLayerId = null;
      waveDragState.resizeLayerId = null;
      wrapDragState.resizeLayerId = null;
      useArtworkEditorStore.getState().commitCanvas();
      // The committed normal layer replaces the local preview and already triggers the
      // final render. Keeping its render nonce stable lets the exact resize effect cache hit.
      if (layer.warp.type !== 'none') bumpRender();
    },
    [
      layoutId,
      layer.id,
      layer.warp.type,
      onSelect,
      bumpRender,
      onDragStateChange,
      flushMeshResize,
      flushRotate,
      flushWarpResize,
      flushPluginPreview,
    ],
  );
  const handleTransformEnd = useCallback(() => endTransform(true), [endTransform]);
  const handleTransformInterrupt = useCallback(() => {
    if (isResizingRef.current) endTransform(false);
  }, [endTransform]);

  useEffect(
    () => () => {
      if (previewFrameRef.current != null) cancelAnimationFrame(previewFrameRef.current);
      previewFrameRef.current = null;
      pendingNormalResizeRef.current = null;
      if (isResizingRef.current && layer.warp.type === 'none') textResizeDragState.active = false;
    },
    [layer.warp.type],
  );
  // Flush pending rAF store writes on unmount so no write fires after the
  // component is gone.
  useEffect(
    () => () => {
      flushRotate();
      flushWarpResize();
    },
    [flushRotate, flushWarpResize],
  );
  // Unmounted mid-resize (layer deleted, page changed): the resize still ends.
  const interruptRef = useRef(handleTransformInterrupt);
  interruptRef.current = handleTransformInterrupt;
  useEffect(() => () => interruptRef.current(), []);

  const previewLayer = useMemo<ArtworkTextLayer>(() => {
    if (!normalResizePreview || layer.warp.type !== 'none') return layer;
    return {
      ...layer,
      ...normalResizePreview.bounds,
      ...(normalResizePreview.position
        ? {
            xCoordinate: normalResizePreview.position.x,
            yCoordinate: normalResizePreview.position.y,
          }
        : {}),
    };
  }, [layer, normalResizePreview]);

  return {
    isResizingRef,
    handleResize,
    handleRotate,
    handleTransformStart,
    handleTransformEnd,
    handleTransformInterrupt,
    previewLayer,
  };
}
