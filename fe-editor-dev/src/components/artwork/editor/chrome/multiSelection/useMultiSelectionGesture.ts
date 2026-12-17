'use client';

import type Konva from 'konva';
import { useCallback, useEffect, useRef } from 'react';
import { canvasGestureState } from '@/lib/artwork/canvasGestureState';
import { resolveCrossLayoutDrop } from '@/lib/artwork/resolveDragTargetLayout';
import { textResizeDragState } from '@/lib/artwork/textResizeDragState';
import { applyLayerBounds, type BoundsPatch } from '@/lib/artwork/applyLayerBounds';
import { buildArtworkObjectRootMovePatch } from '@makeit-pod/core/artwork/layers/object/transform';
import { boxCenter, orientedBox, type RotatedRect } from '@makeit-pod/core/shared/geometry/bounds';
import {
  getArtworkLayerRawBounds,
  getArtworkLayerVisualBounds,
  getArtworkObjectContentFrameOffset,
  padSelectionFrame,
} from '@makeit-pod/core/artwork/queries/selectionBounds';
import { type Point, rotatePoint, scaleAbout } from '@makeit-pod/core/shared/geometry/point';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

import {
  cornerPoint,
  OPPOSITE_CORNER,
  type Box,
  type ChromePointerTransform,
  type ChromeVariant,
  type CornerAnchor,
  type GestureSnapshot,
  type LayoutGroup,
  type PendingWrite,
} from './multiSelectionChromeHelpers';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

type BatchedWrite = {
  layoutId: string;
  layer: SelectableArtworkLayer;
  patch: BoundsPatch;
  offset: Point;
};

export type GestureHandlers = {
  beginGesture: (event: Konva.KonvaEventObject<DragEvent>, anchor: CornerAnchor | null) => void;
  endGesture: (event: Konva.KonvaEventObject<DragEvent>) => void;
  handleMoveDrag: (event: Konva.KonvaEventObject<DragEvent>) => void;
  handleResizeDrag: (event: Konva.KonvaEventObject<DragEvent>) => void;
  handleRotateDrag: (event: Konva.KonvaEventObject<DragEvent>) => void;
  isGesturing: React.MutableRefObject<boolean>;
  isResizeGesture: React.MutableRefObject<boolean>;
};

type UseMultiSelectionGestureInput = {
  layoutId: string;
  variant: ChromeVariant;
  box: Box | null;
  objectRootLayer?: SelectableArtworkLayer;
  coordinateOffset: Point;
  pointerOffset: Point;
  effectiveByLayout: Map<string, SelectableArtworkLayer[]>;
  getLayoutOffset: (groupLayoutId: string) => Point;
  pivotOf: (target: Box) => Point;
  chromeGroupRef: React.RefObject<Konva.Group | null>;
  onInteractStart?: () => void;
  onTransformStateChange?: (isTransforming: boolean) => void;
  setBox: (box: Box | null) => void;
  containedLayouts?: {
    id: string;
    xCoordinate: number;
    yCoordinate: number;
    width: number;
    height: number;
  }[];
};

export function useMultiSelectionGesture(input: UseMultiSelectionGestureInput): GestureHandlers {
  const {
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
    containedLayouts,
  } = input;

  const gestureRef = useRef<GestureSnapshot | null>(null);
  const isGesturing = useRef(false);
  const isResizeGesture = useRef(false);
  const byLayoutRef = useRef(effectiveByLayout);
  byLayoutRef.current = effectiveByLayout;

  useEffect(
    () => () => {
      if (gestureRef.current) {
        canvasGestureState.active = false;
        textResizeDragState.active = false;
      }
      if (writeRafRef.current !== null) {
        cancelAnimationFrame(writeRafRef.current);
        writeRafRef.current = null;
      }
      pendingWritesRef.current = [];
      pendingBoxRef.current = null;
      pendingBoxRotationRef.current = null;
      pendingLayoutMovesRef.current = [];
    },
    [],
  );

  const capturePointerTransform = useCallback((): ChromePointerTransform => {
    const parent = chromeGroupRef.current?.getParent();
    return parent ? parent.getAbsoluteTransform().copy().invert() : null;
  }, [chromeGroupRef]);

  const getBoardPointer = useCallback(
    (
      event: Konva.KonvaEventObject<DragEvent>,
      transform: ChromePointerTransform,
      offset: Point = pointerOffset,
    ): Point | null => {
      const stage = event.target.getStage();
      const pointer = stage?.getPointerPosition();
      if (!stage || !pointer) return null;
      if (transform) return transform.point(pointer);
      const scale = stage.scaleX() || 1;
      const worldX = (pointer.x - stage.x()) / scale;
      const worldY = (pointer.y - stage.y()) / scale;
      const layoutGroup = stage.findOne(`#layout-${layoutId}`);
      const boardX = layoutGroup ? worldX - layoutGroup.x() : worldX;
      const boardY = layoutGroup ? worldY - layoutGroup.y() : worldY;
      return { x: boardX - offset.x, y: boardY - offset.y };
    },
    [layoutId, pointerOffset],
  );

  // rAF-batched store writes: collect all per-tick layer-bounds + box-rotation
  // calls and flush them in a single animation frame. The latest batch wins.
  // The chrome frame goes through the same flush: setting it straight from the
  // drag event moved it a frame (or more) ahead of the layer images it frames.
  const pendingWritesRef = useRef<BatchedWrite[]>([]);
  const pendingBoxRef = useRef<Box | null>(null);
  const pendingBoxRotationRef = useRef<number | null>(null);
  const pendingLayoutMovesRef = useRef<{ id: string; x: number; y: number }[]>([]);
  const writeRafRef = useRef<number | null>(null);

  const runFlush = useCallback(() => {
    const writes = pendingWritesRef.current;
    pendingWritesRef.current = [];
    const boxRotation = pendingBoxRotationRef.current;
    pendingBoxRotationRef.current = null;
    const layoutMoves = pendingLayoutMovesRef.current;
    pendingLayoutMovesRef.current = [];
    for (const w of writes) {
      applyLayerBounds(useArtworkEditorStore.getState(), w.layoutId, w.layer, w.patch);
    }
    if (boxRotation !== null) {
      useArtworkEditorStore.getState().setMultiSelectionBoxRotation(boxRotation);
    }
    for (const m of layoutMoves) {
      useArtworkEditorStore.getState().moveLayout(m.id, m.x, m.y);
    }
    const nextBox = pendingBoxRef.current;
    pendingBoxRef.current = null;
    if (nextBox) setBox(nextBox);
  }, [setBox]);

  const flushWrites = useCallback(() => {
    writeRafRef.current = null;
    runFlush();
  }, [runFlush]);

  const scheduleWrite = useCallback(
    (layoutId: string, layer: SelectableArtworkLayer, patch: BoundsPatch, offset: Point) => {
      const rounded: BoundsPatch = {};
      const objectFrameOffset = getArtworkObjectContentFrameOffset(
        artworkTextWarps,
        editorTextMeasurements,
        layer,
      );
      if (patch.xCoordinate != null) {
        rounded.xCoordinate = Math.round(patch.xCoordinate - offset.x - objectFrameOffset.x);
      }
      if (patch.yCoordinate != null) {
        rounded.yCoordinate = Math.round(patch.yCoordinate - offset.y - objectFrameOffset.y);
      }
      if (patch.width != null) rounded.width = Math.round(patch.width);
      if (patch.height != null) rounded.height = Math.round(patch.height);
      if (patch.rotation != null) rounded.rotation = Math.round(patch.rotation);
      pendingWritesRef.current.push({ layoutId, layer, patch: rounded, offset });
      if (writeRafRef.current === null) {
        writeRafRef.current = requestAnimationFrame(flushWrites);
      }
    },
    [flushWrites],
  );

  const scheduleBoxRotation = useCallback(
    (rotation: number) => {
      pendingBoxRotationRef.current = rotation;
      if (writeRafRef.current === null) {
        writeRafRef.current = requestAnimationFrame(flushWrites);
      }
    },
    [flushWrites],
  );

  const scheduleLayoutMove = useCallback(
    (id: string, x: number, y: number) => {
      pendingLayoutMovesRef.current.push({ id, x, y });
      if (writeRafRef.current === null) {
        writeRafRef.current = requestAnimationFrame(flushWrites);
      }
    },
    [flushWrites],
  );

  const scheduleBox = useCallback(
    (nextBox: Box) => {
      pendingBoxRef.current = nextBox;
      if (writeRafRef.current === null) {
        writeRafRef.current = requestAnimationFrame(flushWrites);
      }
    },
    [flushWrites],
  );

  const flushPendingWrites = useCallback(() => {
    if (writeRafRef.current !== null) {
      cancelAnimationFrame(writeRafRef.current);
      writeRafRef.current = null;
    }
    runFlush();
  }, [runFlush]);

  const buildGroups = useCallback(
    (primaryBox: Box): LayoutGroup[] => {
      const groups: LayoutGroup[] = [];
      for (const [groupLayoutId, groupLayers] of byLayoutRef.current) {
        const offset = getLayoutOffset(groupLayoutId);
        const raw = groupLayers.map((layer) =>
          getArtworkLayerRawBounds(artworkTextWarps, editorTextMeasurements, layer, offset),
        );
        const map = new Map<string, SelectableArtworkLayer>();
        for (const layer of groupLayers) map.set(layer.id, layer);
        const groupBox =
          groupLayoutId === layoutId
            ? primaryBox
            : orientedBox(
                groupLayers.map((layer) =>
                  padSelectionFrame(
                    getArtworkLayerVisualBounds(
                      artworkTextWarps,
                      editorTextMeasurements,
                      layer,
                      offset,
                    ),
                  ),
                ),
                primaryBox.rotation,
              );
        if (!groupBox) continue;
        groups.push({
          layoutId: groupLayoutId,
          layers: raw,
          layerById: map,
          offset,
          box: groupBox,
        });
      }
      return groups;
    },
    [getLayoutOffset, layoutId],
  );

  const beginGesture = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>, anchor: CornerAnchor | null): void => {
      event.cancelBubble = true;
      if (!box) return;
      const pointerTransform = capturePointerTransform();
      const pointer = getBoardPointer(event, pointerTransform);
      if (!pointer) return;

      onInteractStart?.();
      onTransformStateChange?.(true);
      const rotationPivot = pivotOf(box);
      const center = rotationPivot;
      let pivot: Point = center;
      let pivotLocal: Point = center;
      let diagUnit: Point = { x: 0, y: 0 };
      let diagLen = 1;
      if (anchor) {
        pivot = cornerPoint(box, OPPOSITE_CORNER[anchor], rotationPivot);
        pivotLocal = cornerPoint({ ...box, rotation: 0 }, OPPOSITE_CORNER[anchor]);
        const start = cornerPoint(box, anchor, rotationPivot);
        const dx = start.x - pivot.x;
        const dy = start.y - pivot.y;
        diagLen = Math.hypot(dx, dy) || 1;
        diagUnit = { x: dx / diagLen, y: dy / diagLen };
      }

      canvasGestureState.active = true;
      if (anchor) textResizeDragState.active = true;
      isResizeGesture.current = anchor != null;
      isGesturing.current = true;
      gestureRef.current = {
        box: { ...box },
        anchor,
        pointer,
        pointerOffset: { ...pointerOffset },
        pointerTransform,
        pivot,
        pivotLocal,
        diagUnit,
        diagLen,
        startAngle: Math.atan2(pointer.y - center.y, pointer.x - center.x),
        groups: buildGroups({ ...box }),
        primaryLayoutId: layoutId,
        rotationPivot,
        objectRootRotation:
          variant === 'object' && objectRootLayer ? (objectRootLayer.rotation ?? 0) : null,
        objectRootLayerStart: variant === 'object' && objectRootLayer ? objectRootLayer : null,
        containedLayouts: (containedLayouts ?? []).map((l) => ({
          id: l.id,
          startX: l.xCoordinate,
          startY: l.yCoordinate,
        })),
      };
    },
    [
      box,
      buildGroups,
      capturePointerTransform,
      containedLayouts,
      getBoardPointer,
      layoutId,
      objectRootLayer,
      onInteractStart,
      onTransformStateChange,
      pivotOf,
      pointerOffset,
      variant,
    ],
  );

  const endGesture = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>): void => {
      event.cancelBubble = true;
      canvasGestureState.active = false;
      textResizeDragState.active = false;
      isGesturing.current = false;
      isResizeGesture.current = false;
      const snap = gestureRef.current;
      if (!snap) return;
      gestureRef.current = null;
      // Flush any pending rAF-batched store writes so layer positions are current.
      flushPendingWrites();

      // Cross-layout drop: check if any selected layers left their board and
      // should move to the canvas layout (or another board).
      if (!snap.anchor) {
        const movedLayerIds: { id: string; mode: string }[] = [];
        for (const group of snap.groups) {
          // Read fresh state each iteration — moveLayerToLayout mutates layoutItems.
          const currentItems = useArtworkEditorStore.getState().layoutItems;
          const sourceLayout = currentItems.find((l) => l.id === group.layoutId);
          if (!sourceLayout || sourceLayout.isCanvas) continue;
          for (const s of group.layers) {
            // Find the layer's CURRENT position in the store (not the stale
            // snapshot — flushPendingWrites updated x/y).
            const currentLayer = (sourceLayout.layers ?? []).find(
              (l) => 'id' in l && String(l.id) === s.id,
            ) as
              | {
                  xCoordinate: number;
                  yCoordinate: number;
                  width: number;
                  height: number;
                  type?: string;
                }
              | undefined;
            if (!currentLayer) continue;
            const { handled } = resolveCrossLayoutDrop(
              s.id,
              currentLayer.xCoordinate,
              currentLayer.yCoordinate,
              sourceLayout,
              useArtworkEditorStore.getState().layoutItems,
              { activeLayoutId: snap.primaryLayoutId },
              { width: currentLayer.width, height: currentLayer.height },
            );
            if (handled) {
              const origLayer = group.layerById.get(s.id);
              const layerType = origLayer && 'type' in origLayer ? String(origLayer.type) : 'IMAGE';
              movedLayerIds.push({ id: s.id, mode: layerType });
            }
          }
        }
        // Restore multi-selection — moveLayerToLayout resets selection per call.
        if (movedLayerIds.length > 0) {
          const canvasLayout = useArtworkEditorStore.getState().layoutItems.find((l) => l.isCanvas);
          if (canvasLayout) {
            useArtworkEditorStore.setState({
              selectedLayers: movedLayerIds.map((m) => ({
                id: m.id,
                mode: m.mode as 'text' | 'image' | 'vector' | 'object' | 'starmap' | 'crossword',
              })),
              selectedLayoutIds: [canvasLayout.id],
              activeLayoutId: canvasLayout.id,
              primarySelectedLayerId: movedLayerIds[0]?.id ?? null,
            });
          }
        }
      }

      onTransformStateChange?.(false);
      useArtworkEditorStore.getState().commitCanvas();
    },
    [flushPendingWrites, onTransformStateChange],
  );

  const resolveGesturePointer = useCallback(
    (
      event: Konva.KonvaEventObject<DragEvent>,
    ): { snap: GestureSnapshot; pointer: Point } | null => {
      event.cancelBubble = true;
      const snap = gestureRef.current;
      const pointer = getBoardPointer(
        event,
        snap?.pointerTransform ?? null,
        snap?.pointerOffset ?? pointerOffset,
      );
      if (!snap || !pointer) return null;
      return { snap, pointer };
    },
    [getBoardPointer, pointerOffset],
  );

  const handleMoveDrag = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>): void => {
      const resolved = resolveGesturePointer(event);
      if (!resolved) return;
      const { snap, pointer } = resolved;
      const dx = pointer.x - snap.pointer.x;
      const dy = pointer.y - snap.pointer.y;

      if (variant === 'object' && objectRootLayer && snap.objectRootLayerStart) {
        scheduleWrite(
          layoutId,
          objectRootLayer,
          buildArtworkObjectRootMovePatch(snap.objectRootLayerStart, { x: dx, y: dy }),
          coordinateOffset,
        );
        scheduleBox(snap.box);
        return;
      }

      for (const group of snap.groups) {
        for (const s of group.layers) {
          const layer = group.layerById.get(s.id);
          if (!layer) continue;
          scheduleWrite(
            group.layoutId,
            layer,
            { xCoordinate: Math.round(s.x + dx), yCoordinate: Math.round(s.y + dy) },
            group.offset,
          );
        }
      }
      for (const cl of snap.containedLayouts) {
        scheduleLayoutMove(cl.id, Math.round(cl.startX + dx), Math.round(cl.startY + dy));
      }
      scheduleBox({ ...snap.box, x: snap.box.x + dx, y: snap.box.y + dy });
    },
    [
      coordinateOffset,
      layoutId,
      objectRootLayer,
      resolveGesturePointer,
      scheduleBox,
      scheduleLayoutMove,
      scheduleWrite,
      variant,
    ],
  );

  const handleResizeDrag = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>): void => {
      const resolved = resolveGesturePointer(event);
      if (!resolved) return;
      const { snap, pointer } = resolved;

      const projected =
        (pointer.x - snap.pivot.x) * snap.diagUnit.x + (pointer.y - snap.pivot.y) * snap.diagUnit.y;
      const minScale = 12 / Math.max(1, Math.min(snap.box.width, snap.box.height));
      const scale = Math.max(minScale, projected / snap.diagLen);

      if (variant === 'object' && objectRootLayer && snap.objectRootLayerStart) {
        const start = snap.objectRootLayerStart;
        const pivot = snap.pivotLocal;
        const frameShift = { x: pivot.x * (1 - scale), y: pivot.y * (1 - scale) };
        const width = Math.max(12, Math.round(start.width * scale));
        const height = Math.max(12, Math.round(start.height * scale));
        const nextCenter = rotatePoint(
          { x: frameShift.x + width / 2, y: frameShift.y + height / 2 },
          { x: start.width / 2, y: start.height / 2 },
          ((snap.objectRootRotation ?? 0) * Math.PI) / 180,
        );
        applyLayerBounds(useArtworkEditorStore.getState(), layoutId, start, {
          xCoordinate: Math.round(start.xCoordinate + nextCenter.x - width / 2),
          yCoordinate: Math.round(start.yCoordinate + nextCenter.y - height / 2),
          width,
          height,
        });
        setBox({
          ...snap.box,
          x: snap.box.x * scale,
          y: snap.box.y * scale,
          width: snap.box.width * scale,
          height: snap.box.height * scale,
        });
        return;
      }

      const pending: PendingWrite[] = [];
      const primaryFrames: RotatedRect[] = [];
      for (const group of snap.groups) {
        const pivot =
          snap.groups.length > 1
            ? snap.pivot
            : group.layoutId === snap.primaryLayoutId
              ? snap.pivot
              : snap.anchor
                ? cornerPoint(group.box, OPPOSITE_CORNER[snap.anchor])
                : boxCenter(group.box);
        for (const s of group.layers) {
          const layer = group.layerById.get(s.id);
          if (!layer) continue;
          const v = getArtworkLayerVisualBounds(
            artworkTextWarps,
            editorTextMeasurements,
            layer,
            group.offset,
          );
          const mo = (v as unknown as { meshOffset?: Point }).meshOffset ?? { x: 0, y: 0 };
          const center = scaleAbout({ x: v.x + v.width / 2, y: v.y + v.height / 2 }, pivot, scale);
          const width = v.width * scale;
          const height = v.height * scale;
          const vx = center.x - width / 2;
          const vy = center.y - height / 2;
          const x = vx - mo.x;
          const y = vy - mo.y;
          pending.push({ group, layer, x, y, width, height });
          if (snap.groups.length > 1 || group.layoutId === snap.primaryLayoutId)
            primaryFrames.push(padSelectionFrame({ ...v, x: vx, y: vy, width, height }));
        }
      }
      let next = orientedBox(primaryFrames, snap.box.rotation);
      let delta: Point = { x: 0, y: 0 };
      if (next && snap.anchor) {
        const pivotCorner = cornerPoint(next, OPPOSITE_CORNER[snap.anchor]);
        delta = { x: snap.pivot.x - pivotCorner.x, y: snap.pivot.y - pivotCorner.y };
        next = { ...next, x: next.x + delta.x, y: next.y + delta.y };
      }
      for (const write of pending) {
        scheduleWrite(
          write.group.layoutId,
          write.layer,
          {
            xCoordinate: write.x + delta.x,
            yCoordinate: write.y + delta.y,
            width: write.width,
            height: write.height,
          },
          write.group.offset,
        );
      }
      if (next) scheduleBox(next);
    },
    [layoutId, objectRootLayer, resolveGesturePointer, scheduleBox, scheduleWrite, setBox, variant],
  );

  const handleRotateDrag = useCallback(
    (event: Konva.KonvaEventObject<DragEvent>): void => {
      const resolved = resolveGesturePointer(event);
      if (!resolved) return;
      const { snap, pointer } = resolved;

      const center = snap.rotationPivot;
      const angle = Math.atan2(pointer.y - center.y, pointer.x - center.x);
      const deltaRad = angle - snap.startAngle;
      const deltaDeg = (deltaRad * 180) / Math.PI;

      if (variant === 'object' && objectRootLayer) {
        const rotation = Math.round((snap.objectRootRotation ?? 0) + deltaDeg);
        scheduleWrite(layoutId, objectRootLayer, { rotation }, coordinateOffset);
        const nextRotation = snap.box.rotation + deltaDeg;
        scheduleBoxRotation(nextRotation);
        scheduleBox({ ...snap.box, rotation: nextRotation });
        return;
      }

      const primaryFrames: RotatedRect[] = [];
      for (const group of snap.groups) {
        const groupCenter =
          snap.groups.length > 1
            ? center
            : group.layoutId === snap.primaryLayoutId
              ? center
              : boxCenter(group.box);
        for (const s of group.layers) {
          const layer = group.layerById.get(s.id);
          if (!layer) continue;
          const v = getArtworkLayerVisualBounds(
            artworkTextWarps,
            editorTextMeasurements,
            layer,
            group.offset,
          );
          const mo = (v as unknown as { meshOffset?: Point }).meshOffset ?? { x: 0, y: 0 };
          const newCenter = rotatePoint(
            { x: v.x + v.width / 2, y: v.y + v.height / 2 },
            groupCenter,
            deltaRad,
          );
          const vx = newCenter.x - v.width / 2;
          const vy = newCenter.y - v.height / 2;
          const x = Math.round(vx - mo.x);
          const y = Math.round(vy - mo.y);
          const rotation = Math.round(s.rotation + deltaDeg);
          scheduleWrite(
            group.layoutId,
            layer,
            { xCoordinate: x, yCoordinate: y, rotation },
            group.offset,
          );
          if (snap.groups.length > 1 || group.layoutId === snap.primaryLayoutId)
            primaryFrames.push(padSelectionFrame({ ...v, x: vx, y: vy, rotation }));
        }
      }
      const nextRotation = snap.box.rotation + deltaDeg;
      scheduleBoxRotation(nextRotation);
      const next = orientedBox(primaryFrames, nextRotation);
      if (next) scheduleBox(next);
    },
    [
      coordinateOffset,
      layoutId,
      objectRootLayer,
      resolveGesturePointer,
      scheduleBox,
      scheduleBoxRotation,
      scheduleWrite,
      variant,
    ],
  );

  return {
    beginGesture,
    endGesture,
    handleMoveDrag,
    handleResizeDrag,
    handleRotateDrag,
    isGesturing,
    isResizeGesture,
  };
}
