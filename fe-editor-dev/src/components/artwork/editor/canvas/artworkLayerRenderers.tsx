'use client';

import type Konva from 'konva';
import type React from 'react';

import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import {
  type ArtworkObjectLayer,
  isArtworkObjectLayer,
} from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { invertAncestorTransform } from '@makeit-pod/core/artwork/engines/scene/worldTransform';
import { useArtworkEditorStore, getArtworkLayerKey } from '@/stores/artworkEditorStore';
import ArtworkTextCanvasItem from '@/components/artwork/editor/layers/text/ArtworkTextCanvasItem';
import ArtworkObjectCanvasItem from '@/components/artwork/editor/layers/object/ArtworkObjectCanvasItem';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { resolveLayerCrossLayoutDrop } from '@/lib/artwork/resolveDragTargetLayout';
import { findLayoutForLayer } from '@/components/artwork/editor/canvas/artworkCanvasStageHelpers';
import type {
  CanvasCtx,
  DraggableLayerKind,
} from '@/components/artwork/editor/canvas/artworkCanvasStageTypes';
import { resolveLayerSelectParams } from '@/components/artwork/editor/canvas/artworkCanvasStageTypes';
import { layerUI } from '@/components/artwork/editor/layerKinds';
import { type AnyArtworkLayerUI, layerUIOf } from '@/components/artwork/editor/layers/layerUIOf';
import UnreadableRuntimeLayer from '@/components/artwork/editor/layers/runtimePlugin/UnreadableRuntimeLayer';
import { unreadableRuntimeLayerOf } from '@/lib/artwork/runtimePlugins/unreadable';
import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';
import { isNodeHidden, isNodeLocked } from '@makeit-pod/core/artwork/engines/scene/visibility';

export type SnapDragMoveFactory = (
  l: ArtworkLayoutItem,
  layer: SelectableArtworkLayer,
) =>
  | ((
      _id: string,
      x: number,
      y: number,
      frame?: { x: number; y: number; width: number; height: number },
    ) => { x: number; y: number } | null)
  | undefined;

function makeSel(ctx: CanvasCtx) {
  return (key: string | number) =>
    ctx.selectedLayerIds.includes(String(key)) || ctx.optimisticSelectedLayerId === String(key);
}

export function renderTextLayer(
  l: ArtworkLayoutItem,
  layer: ArtworkTextLayer,
  ancestorRotation: number,
  ctx: CanvasCtx,
  snapDragMoveFactory: SnapDragMoveFactory,
  createDragHandlers: (kind: DraggableLayerKind, id: string, wasSelected: boolean) => void,
) {
  if (isNodeHidden(layer)) return null;
  const key = getArtworkLayerKey(layer);
  const sel = makeSel(ctx);
  const locked = isNodeLocked(layer);
  return (
    <ArtworkTextCanvasItem
      key={key}
      layoutId={l.id}
      layer={layer}
      isSelected={!locked && sel(key)}
      isMultiSelected={ctx.isMultiSelection}
      ancestorRotation={ancestorRotation}
      isEditing={ctx.editingTextLayerId === key}
      caretIndex={ctx.editingTextLayerId === key ? ctx.caretIndex : null}
      selectionEnd={ctx.editingTextLayerId === key ? ctx.selectionEnd : null}
      distortEditSize={ctx.distortEditSize}
      zoom={ctx.zoom}
      onSelect={(layerId, shift) => {
        if (isNodeLocked(layer)) return;
        ctx.suppressNextBoardClickRef.current = true;
        const layout = findLayoutForLayer(layerId);
        ctx.onSelectText(layout?.id ?? '', layerId, 'text', shift);
      }}
      onContextMenu={(layerId, event) => ctx.onLayerContextMenu(l.id, layerId, event)}
      onMove={(layerId, x, y) => {
        ctx.suppressNextBoardClickRef.current = true;
        const layout = findLayoutForLayer(layerId);
        if (!layout) return null;
        const context = findNodeContext(
          (layout.layers ?? []).filter(isSelectableArtworkLayer),
          layerId,
        );
        if (context && context.ancestors.length > 0) {
          const local = invertAncestorTransform(context.ancestors, { x, y });
          return { layoutId: layout.id, x: local.x, y: local.y };
        }
        const { handled, outOfBounds, clampedBoardLocalX, clampedBoardLocalY } =
          resolveLayerCrossLayoutDrop(
            layer,
            x,
            y,
            layout,
            useArtworkEditorStore.getState().layoutItems,
            { activeLayoutId: ctx.activeLayoutId },
          );
        if (outOfBounds) return null;
        if (handled) {
          const newLayout = findLayoutForLayer(layerId);
          return {
            layoutId: newLayout?.id ?? layout.id,
            x: clampedBoardLocalX,
            y: clampedBoardLocalY,
          };
        }
        return { layoutId: layout.id, x: clampedBoardLocalX, y: clampedBoardLocalY };
      }}
      onEditStart={ctx.handleLayerEditStart}
      onLayerDragMove={(id, x, y) => ctx.handleLayerDragMove(id, x, y, 'text')}
      onSnapDragMove={ctx.computeLayerSnapInLayout ? snapDragMoveFactory(l, layer) : undefined}
      onDistortFrameShift={(_id, sx, sy) => ctx.setMeshEditFrameShiftImperative(sx, sy)}
      onDragStart={(id, wasSelected) => {
        if (isNodeLocked(layer)) return;
        createDragHandlers('text', id, wasSelected);
      }}
      onDragCommit={(id, draggedMove) => {
        ctx.handleDragCommit(id, draggedMove);
        ctx.onLayerDragStateChange?.(false);
      }}
      onDragEndSelect={(layerId) => {
        ctx.suppressNextBoardClickRef.current = true;
        ctx.onSelectText(findLayoutForLayer(layerId)?.id ?? '', layerId, 'text', false);
      }}
      onDragStateChange={ctx.onLayerDragStateChange}
    />
  );
}

/**
 * Generic path for every kind but text and object (image, vector, star map, crossword and
 * plugin kinds): draws the kind's `CanvasItem` from the layer UI set. Keeps hidden/locked/
 * selection/snap handling identical across kinds, so a new kind needs no `renderXxxLayer`.
 */
function renderGenericLayer(
  l: ArtworkLayoutItem,
  layer: SelectableArtworkLayer,
  ancestorRotation: number,
  ctx: CanvasCtx,
  snapDragMoveFactory: SnapDragMoveFactory,
  createDragHandlers: (kind: DraggableLayerKind, id: string, wasSelected: boolean) => void,
  ui: AnyArtworkLayerUI,
): React.ReactNode {
  if (isNodeHidden(layer)) return null;
  const kind: DraggableLayerKind = ui.kind;
  const key = getArtworkLayerKey(layer as { id: string });
  const sel = makeSel(ctx);
  const locked = isNodeLocked(layer);
  const CanvasItem = ui.CanvasItem as unknown as React.ComponentType<
    CanvasItemProps<SelectableArtworkLayer>
  >;
  return (
    <CanvasItem
      key={key}
      layoutId={l.id}
      layer={layer}
      isSelected={!locked && sel(key)}
      isMultiSelected={ctx.isMultiSelection}
      ancestorRotation={ancestorRotation}
      {...resolveLayerSelectParams(ctx, l.id, key, kind, locked)}
      onContextMenu={(layerId: string, event: Konva.KonvaEventObject<MouseEvent>) =>
        ctx.onLayerContextMenu(l.id, layerId, event)
      }
      onDragStart={(id: string, wasSelected: boolean) => {
        if (isNodeLocked(layer)) return;
        createDragHandlers(kind, id, wasSelected);
      }}
      onLayerDragMove={(id: string, x: number, y: number) =>
        ctx.handleLayerDragMove(id, x, y, kind)
      }
      onSnapDragMove={ctx.computeLayerSnapInLayout ? snapDragMoveFactory(l, layer) : undefined}
      onDragStateChange={ctx.onLayerDragStateChange}
      zoom={ctx.zoom}
    />
  );
}

export function renderImageLayer(
  l: ArtworkLayoutItem,
  layer: ArtworkImageLayer,
  ancestorRotation: number,
  ctx: CanvasCtx,
  snapDragMoveFactory: SnapDragMoveFactory,
  createDragHandlers: (kind: DraggableLayerKind, id: string, wasSelected: boolean) => void,
) {
  return renderGenericLayer(
    l,
    layer as unknown as SelectableArtworkLayer,
    ancestorRotation,
    ctx,
    snapDragMoveFactory,
    createDragHandlers,
    layerUI.image as AnyArtworkLayerUI,
  );
}

export function renderVectorLayer(
  l: ArtworkLayoutItem,
  layer: ArtworkVectorLayer,
  ancestorRotation: number,
  ctx: CanvasCtx,
  snapDragMoveFactory: SnapDragMoveFactory,
  createDragHandlers: (kind: DraggableLayerKind, id: string, wasSelected: boolean) => void,
) {
  return renderGenericLayer(
    l,
    layer as unknown as SelectableArtworkLayer,
    ancestorRotation,
    ctx,
    snapDragMoveFactory,
    createDragHandlers,
    layerUI.vector as AnyArtworkLayerUI,
  );
}

export function renderObjectLayer(
  l: ArtworkLayoutItem,
  layer: ArtworkObjectLayer,
  _ancestorRotation: number,
  ctx: CanvasCtx,
  snapDragMoveFactory: SnapDragMoveFactory,
  createDragHandlers: (kind: DraggableLayerKind, id: string, wasSelected: boolean) => void,
) {
  if (isNodeHidden(layer)) return null;
  const sel = makeSel(ctx);
  const locked = isNodeLocked(layer);
  const isEnteredAncestor =
    ctx.groupEditContext.isChildSelection &&
    ctx.groupEditContext.enteredGroupLayoutId === l.id &&
    ctx.groupEditContext.ancestors[0]?.id === layer.id;
  return (
    <ArtworkObjectCanvasItem
      key={layer.id}
      layoutId={l.id}
      layer={layer}
      isSelected={!locked && sel(layer.id)}
      isMultiSelected={ctx.isMultiSelection}
      rotateIcon={ctx.rotateIcon}
      hideChildren={isEnteredAncestor}
      onEnterChild={(childId, mode) => {
        ctx.suppressNextBoardClickRef.current = true;
        ctx.onSelectText(l.id, childId, mode, false);
      }}
      onSelect={(layerId, mode, shift) => {
        if (isNodeLocked(layer)) return;
        ctx.suppressNextBoardClickRef.current = true;
        ctx.onSelectText(findLayoutForLayer(layerId)?.id ?? '', layerId, mode, shift);
      }}
      onDragStart={(id, wasSelected) => {
        if (isNodeLocked(layer)) return;
        createDragHandlers('object', id, wasSelected);
      }}
      onLayerDragMove={(id, x, y) => ctx.handleLayerDragMove(id, x, y, 'object')}
      onSnapDragMove={
        ctx.computeLayerSnapInLayout
          ? (id, x, y, frame) => {
              // The object item's memo ignores fresh callbacks, so this closure
              // can outlive its render — snap against the LIVE board, or layers
              // added since (e.g. the next placed object) are missed as targets.
              const live =
                useArtworkEditorStore.getState().layoutItems.find((item) => item.id === l.id) ?? l;
              return snapDragMoveFactory(live, layer)?.(id, x, y, frame) ?? null;
            }
          : undefined
      }
      onDragCommit={(id, draggedMove) => {
        ctx.handleDragCommit(id, draggedMove);
        ctx.onLayerDragStateChange?.(false);
      }}
      onDragEndSelect={(id) => {
        ctx.suppressNextBoardClickRef.current = true;
        ctx.onSelectText(findLayoutForLayer(id)?.id ?? '', id, 'object', false);
      }}
      onDragStateChange={ctx.onLayerDragStateChange}
      onInteractStart={() => {
        ctx.suppressNextBoardClickRef.current = true;
      }}
      onContextMenu={(layerId, event) => ctx.onLayerContextMenu(l.id, layerId, event)}
    />
  );
}

export function renderLayer(
  l: ArtworkLayoutItem,
  layer: NonNullable<ArtworkLayoutItem['layers']>[number],
  ancestorRotation: number,
  ctx: CanvasCtx,
  snapDragMoveFactory: SnapDragMoveFactory,
  createDragHandlers: (kind: DraggableLayerKind, id: string, wasSelected: boolean) => void,
): React.ReactNode {
  // Custom paths (warp / group) keep bespoke handling.
  if (isArtworkTextLayer(layer)) {
    return renderTextLayer(
      l,
      layer,
      ancestorRotation,
      ctx,
      snapDragMoveFactory,
      createDragHandlers,
    );
  }
  if (isArtworkObjectLayer(layer)) {
    return renderObjectLayer(
      l,
      layer,
      ancestorRotation,
      ctx,
      snapDragMoveFactory,
      createDragHandlers,
    );
  }

  // Every other kind draws its UI's canvas item. The layer set's guards tell IMAGE-stored
  // kinds apart (star map / crossword vs plain image); a layer of a kind the editor has no
  // plugin for has no UI and is not drawn, except a runtime plugin layer whose version is
  // missing, which shows where it sits.
  const ui = layerUIOf(layer);
  if (!ui) {
    const unreadable = unreadableRuntimeLayerOf(layer);
    return unreadable ? (
      <UnreadableRuntimeLayer
        key={unreadable.layer.id}
        layer={unreadable.layer}
        label={`${unreadable.pluginId} ${unreadable.version} can't be displayed`}
      />
    ) : null;
  }
  return renderGenericLayer(
    l,
    layer as unknown as SelectableArtworkLayer,
    ancestorRotation,
    ctx,
    snapDragMoveFactory,
    createDragHandlers,
    ui,
  );
}

export function createSnapDragMoveFactory(
  computeLayerSnapInLayout: CanvasCtx['computeLayerSnapInLayout'],
): SnapDragMoveFactory {
  return (l: ArtworkLayoutItem, layer: SelectableArtworkLayer) =>
    computeLayerSnapInLayout
      ? (
          _id: string,
          x: number,
          y: number,
          frame?: { x: number; y: number; width: number; height: number },
        ): { x: number; y: number } | null => {
          const siblings = (l.layers ?? []).filter(isSelectableArtworkLayer);
          const result = computeLayerSnapInLayout(layer, x, y, l, siblings, true, frame);
          return result.snapped ? { x: result.x, y: result.y } : null;
        }
      : undefined;
}

export function makeCreateDragHandlers(ctxRef: React.MutableRefObject<CanvasCtx | null>) {
  return (kind: DraggableLayerKind, id: string, wasSelected: boolean) => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    ctx.onLayerDragStateChange?.(true);
    ctx.handleLayerDragStart(id, wasSelected, kind);
    if (!wasSelected) ctx.onOptimisticSelect(id);
  };
}
