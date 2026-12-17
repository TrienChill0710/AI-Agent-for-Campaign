'use client';

import type React from 'react';
import { useCallback, useMemo, useRef } from 'react';
import type Konva from 'konva';

import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { applyLayerBounds } from '@/lib/artwork/applyLayerBounds';
import type { DraggableLayerKind } from '@/components/artwork/editor/canvas/artworkCanvasStageTypes';
import { useArtworkToolbarDragDelta } from '@/hooks/artwork/editor/useArtworkToolbarDragDelta';

type LayerLocation = { layoutId: string; layer: SelectableArtworkLayer };

function indexAllSelectableLayers(
  layouts: readonly ArtworkLayoutItem[],
): Map<string, LayerLocation> {
  const map = new Map<string, LayerLocation>();
  const walk = (layers: readonly SelectableArtworkLayer[], layoutId: string): void => {
    for (const layer of layers) {
      map.set(layer.id, { layoutId, layer });
      if (isArtworkObjectLayer(layer)) {
        walk(layer.layers, layoutId);
      }
    }
  };
  for (const layout of layouts) {
    walk((layout.layers ?? []).filter(isSelectableArtworkLayer), layout.id);
  }
  return map;
}

type UseArtworkLayerDragArgs = {
  selectedLayerIds: string[];
  stageRef: React.MutableRefObject<Konva.Stage | null>;
  /** Toolbar element whose CSS-var delta tracks the live drag without a React re-render. */
  toolbarRef: React.RefObject<HTMLDivElement | null>;
  /** Toolbar for object/group selection drag. */
  objectToolbarRef?: React.RefObject<HTMLDivElement | null>;
  /** Toolbar refs for image placeholder / dynamic toolbars. */
  placeholderToolbarRef?: React.RefObject<HTMLDivElement | null>;
  dynamicToolbarRef?: React.RefObject<HTMLDivElement | null>;
  /** Selected mesh-warp layer the floating toolbar tracks (null when none). */
  meshTextLayer: ArtworkTextLayer | null;
  /** Dedicated drag-overlay Layer. Dragged nodes are reparented here so they paint
   * above every board background during cross-layout drags. */
  overlayLayerRef?: React.MutableRefObject<Konva.Layer | null>;
  /** Invoked after the drag is committed to the store, with the ids of every
   * layer that was part of the drag (the dragged layer + co-selected siblings). */
  onCommit?: (movedLayerIds: string[]) => void;
};

/**
 * Coordinates dragging the selected text layer together with its co-selected siblings: it
 * snapshots their origins on drag start, moves the Konva groups imperatively during the drag,
 * keeps the floating toolbar in sync via a CSS-var delta, and commits the sibling moves to the
 * store on drag end. Co-selected siblings may live in different layouts, so each origin records
 * its own layoutId and the commit groups moves per layout.
 */
export function useArtworkLayerDrag({
  selectedLayerIds,
  stageRef,
  toolbarRef,
  objectToolbarRef,
  placeholderToolbarRef,
  dynamicToolbarRef,
  meshTextLayer,
  onCommit,
}: UseArtworkLayerDragArgs) {
  const { setDelta: setMeshToolbarDelta, resetDelta: resetMeshToolbarDelta } =
    useArtworkToolbarDragDelta(toolbarRef);
  const { setDelta: setObjectToolbarDelta, resetDelta: resetObjectToolbarDelta } =
    useArtworkToolbarDragDelta(objectToolbarRef ?? toolbarRef);
  const { setDelta: setPlaceholderToolbarDelta } = useArtworkToolbarDragDelta(
    placeholderToolbarRef ?? toolbarRef,
  );
  const { setDelta: setDynamicToolbarDelta } = useArtworkToolbarDragDelta(
    dynamicToolbarRef ?? toolbarRef,
  );

  const meshTextLayerRef = useRef(meshTextLayer);
  meshTextLayerRef.current = meshTextLayer;

  const coSelectedOriginsRef = useRef<
    Map<
      string,
      {
        layoutId: string;
        layerX: number;
        layerY: number;
        groupX: number;
        groupY: number;
        group: Konva.Group | null;
      }
    >
  >(new Map());
  const lastDragDeltaRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const setToolbarDeltaForKind = useCallback(
    (kind: DraggableLayerKind, dx: number, dy: number) => {
      if (kind === 'text') {
        setMeshToolbarDelta(dx, dy);
      } else if (kind === 'object') {
        setObjectToolbarDelta(dx, dy);
      } else {
        setPlaceholderToolbarDelta(dx, dy);
        setDynamicToolbarDelta(dx, dy);
      }
    },
    [
      setMeshToolbarDelta,
      setObjectToolbarDelta,
      setPlaceholderToolbarDelta,
      setDynamicToolbarDelta,
    ],
  );

  /**
   * Unified live drag handler for all layer kinds (mesh-warp text, image, object/group).
   * The canvas item reports the dragged layer's effective board-local position each tick.
   * We compute the delta from the pre-drag origin, apply it only to the matching floating
   * toolbar, and imperatively translate co-selected siblings so multi-selection drags
   * stay in sync. Only the dragged layer kind's toolbar moves, so a stale toolbar from a
   * previous selection is not carried along during rapid selection changes.
   */
  const handleLayerDragMove = useCallback(
    (layerId: string, effectiveX: number, effectiveY: number, layerKind?: DraggableLayerKind) => {
      // A drag move may arrive right after a selection change (e.g. rapid click on a
      // different layer). Only move the toolbar that belongs to the dragged layer kind;
      // the previous selection's toolbar will be unmounted/hidden by React in the next frame.
      const pinnedKind = layerKind ?? dragLayerKindRef.current;
      if (!pinnedKind) return;

      const origin = coSelectedOriginsRef.current.get(layerId);
      if (!origin) return;
      const dx = effectiveX - origin.layerX;
      const dy = effectiveY - origin.layerY;
      lastDragDeltaRef.current = { dx, dy };
      setToolbarDeltaForKind(pinnedKind, dx, dy);

      const layersToRedraw = new Set<Konva.Layer>();
      coSelectedOriginsRef.current.forEach((siblingOrigin, oid) => {
        if (layerId === oid) return;
        const g = siblingOrigin.group;
        if (g) {
          g.x(siblingOrigin.groupX + dx);
          g.y(siblingOrigin.groupY + dy);
          const layer = g.getLayer();
          if (layer) layersToRedraw.add(layer);
        }
      });
      layersToRedraw.forEach((l) => {
        l.batchDraw();
      });
    },
    [setToolbarDeltaForKind],
  );

  const handleDragCommit = useCallback(
    (
      draggedId: string,
      draggedMove?: {
        layoutId: string;
        x: number;
        y: number;
        isText: boolean;
        alreadyMoved?: boolean;
      },
    ) => {
      const { dx, dy } = lastDragDeltaRef.current;
      const store = useArtworkEditorStore.getState();

      const layerLayoutById = indexAllSelectableLayers(store.layoutItems);

      const movesByLayout = new Map<string, { id: string; x: number; y: number }[]>();
      const nonTextMoves: Array<{
        layoutId: string;
        layer: SelectableArtworkLayer;
        x: number;
        y: number;
      }> = [];

      if (draggedMove && !draggedMove.alreadyMoved) {
        const draggedEntry = layerLayoutById.get(draggedId);
        if (draggedMove.isText) {
          const moves = movesByLayout.get(draggedMove.layoutId) ?? [];
          moves.push({ id: draggedId, x: draggedMove.x, y: draggedMove.y });
          movesByLayout.set(draggedMove.layoutId, moves);
        } else if (draggedEntry) {
          nonTextMoves.push({
            layoutId: draggedMove.layoutId,
            layer: draggedEntry.layer,
            x: draggedMove.x,
            y: draggedMove.y,
          });
        }
      }

      coSelectedOriginsRef.current.forEach((origin, id) => {
        if (id === draggedId) return;
        const entry = layerLayoutById.get(id);
        if (!entry) return;
        if (isArtworkTextLayer(entry.layer)) {
          const moves = movesByLayout.get(origin.layoutId) ?? [];
          moves.push({ id, x: origin.layerX + dx, y: origin.layerY + dy });
          movesByLayout.set(origin.layoutId, moves);
        } else {
          nonTextMoves.push({
            layoutId: origin.layoutId,
            layer: entry.layer,
            x: origin.layerX + dx,
            y: origin.layerY + dy,
          });
        }
      });

      let committed = false;
      movesByLayout.forEach((moves, layoutId) => {
        if (moves.length > 0) {
          store.moveLayers(layoutId, moves);
          committed = true;
        }
      });
      for (const move of nonTextMoves) {
        applyLayerBounds(store, move.layoutId, move.layer, {
          xCoordinate: move.x,
          yCoordinate: move.y,
        });
        committed = true;
      }
      if (committed || draggedMove) store.commitCanvas();

      const movedLayerIds = Array.from(coSelectedOriginsRef.current.keys());
      coSelectedOriginsRef.current.clear();
      lastDragDeltaRef.current = { dx: 0, dy: 0 };
      // The layer's new position is now in the store, so the floating toolbar's
      // CSS-var delta would translate it a second time (anchor + stale delta).
      // Reset it — the anchor-change effect re-applies the position right after
      // the commit re-render, now delta-free.
      if (dragLayerKindRef.current) {
        setToolbarDeltaForKind(dragLayerKindRef.current, 0, 0);
      }

      if (committed || draggedMove) onCommit?.(movedLayerIds);
    },
    [onCommit, setToolbarDeltaForKind],
  );

  const resetAllToolbarDeltas = useCallback(() => {
    resetMeshToolbarDelta();
    resetObjectToolbarDelta();
    setPlaceholderToolbarDelta(0, 0);
    setDynamicToolbarDelta(0, 0);
  }, [
    resetMeshToolbarDelta,
    resetObjectToolbarDelta,
    setPlaceholderToolbarDelta,
    setDynamicToolbarDelta,
  ]);

  // Snapshot which toolbar kind is active for this drag so rapid selection changes
  // don't move a toolbar that belongs to the previous selection.
  const dragLayerKindRef = useRef<DraggableLayerKind | null>(null);

  const handleLayerDragStart = useCallback(
    (draggedId: string, isSelected: boolean, layerKind: DraggableLayerKind) => {
      resetAllToolbarDeltas();
      // A drag may start right after the selection changed (rapid clicks). Pin the
      // toolbar kind to the dragged layer so a stale toolbar from the previous selection
      // is not carried along while the new selection's toolbar is mounting.
      dragLayerKindRef.current = layerKind;
      // Decide the drag cohort from the dragged layer's own `isSelected` flag, NOT from a
      // fresh store read: the canvas item defers onSelect to drag END, so the store still
      // holds the PREVIOUS selection during drag start. Reading it would be stale. When the
      // dragged layer was already selected, drag its co-selected siblings (which may live in
      // other layouts); when it was not selected yet, drag it solo. The store selection is
      // committed on drag end, after the drag has settled.
      const cohortIds = isSelected ? selectedLayerIds : [draggedId];

      const layerLayoutById = indexAllSelectableLayers(
        useArtworkEditorStore.getState().layoutItems,
      );

      coSelectedOriginsRef.current = new Map(
        cohortIds.map((id) => {
          const entry = layerLayoutById.get(id);
          const g = stageRef.current?.findOne(`#${id}`) as Konva.Group | null;
          const _sourceLayout = entry?.layoutId
            ? useArtworkEditorStore.getState().layoutItems.find((l) => l.id === entry?.layoutId)
            : undefined;
          return [
            id,
            {
              layoutId: entry?.layoutId ?? '',
              layerX: entry?.layer.xCoordinate ?? 0,
              layerY: entry?.layer.yCoordinate ?? 0,
              groupX: g?.x() ?? 0,
              groupY: g?.y() ?? 0,
              group: g ?? null,
            },
          ];
        }),
      );
    },
    [selectedLayerIds, stageRef, resetAllToolbarDeltas],
  );

  return useMemo(
    () => ({
      handleLayerDragMove,
      handleDragCommit,
      handleLayerDragStart,
      resetAllToolbarDeltas,
    }),
    [handleLayerDragMove, handleDragCommit, handleLayerDragStart, resetAllToolbarDeltas],
  );
}
