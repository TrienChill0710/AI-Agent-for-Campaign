'use client';

import type React from 'react';
import { memo, useCallback } from 'react';
import type Konva from 'konva';
import { Group } from 'react-konva';

import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { selectSharedLayerPickLayoutId } from '@/hooks/artwork/editor/useSharedLayerPickMode';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import ArtworkBoardBackground from '@/components/artwork/editor/canvas/ArtworkBoardBackground';
import ArtworkMultiSelectionChrome from '@/components/artwork/editor/chrome/multiSelection/ArtworkMultiSelectionChrome';
import ArtworkMultiLayoutChrome from '@/components/artwork/editor/chrome/multiSelection/ArtworkMultiLayoutChrome';
import type { ArtworkGroupEditContext } from '@/hooks/artwork/editor/useArtworkGroupEditContext';
import type { BoardCallbacks } from '@/components/artwork/editor/canvas/artworkCanvasStageTypes';
import type { CanvasCtx } from '@/components/artwork/editor/canvas/artworkCanvasStageTypes';
import {
  renderLayer,
  type SnapDragMoveFactory,
} from '@/components/artwork/editor/canvas/artworkLayerRenderers';
import { renderEnteredGroupOverlay } from '@/components/artwork/editor/canvas/artworkEnteredGroupOverlay';
import type { DraggableLayerKind } from '@/components/artwork/editor/canvas/artworkCanvasStageTypes';

type ArtworkBoardGroupProps = {
  layout: ArtworkLayoutItem;
  isActiveBoard: boolean;
  isSelectedBoard: boolean;
  isTextPlacementActive: boolean;
  isMultiSelection: boolean;
  editingTextLayerId: string | null;
  caretIndex: number | null;
  selectionEnd: number | null;
  distortEditSize: { width: number; height: number } | null;
  optimisticSelectedLayerId: string | null;
  selectedLayerIds: string[];
  selectedLayoutIds: string[];
  zoom: number;
  rotateIcon: HTMLImageElement | null;
  groupEditContext: ArtworkGroupEditContext;
  multiSelectedLayersForLayout: readonly SelectableArtworkLayer[];
  onLayerDragStateChange?: (d: boolean) => void;
  boardCallbacks: BoardCallbacks;
  suppressNextBoardClickRef: React.MutableRefObject<boolean>;
  ctxRef: React.MutableRefObject<CanvasCtx | null>;
  snapDragMoveFactory: SnapDragMoveFactory;
  createDragHandlers: (kind: DraggableLayerKind, id: string, wasSelected: boolean) => void;
};

const getLayerId = (l: NonNullable<ArtworkLayoutItem['layers']>[number]) =>
  'id' in l ? String(l.id) : '';

function ArtworkBoardGroup(props: ArtworkBoardGroupProps) {
  const {
    layout,
    isActiveBoard,
    isSelectedBoard,
    isTextPlacementActive,
    isMultiSelection,
    editingTextLayerId,
    caretIndex,
    selectionEnd,
    distortEditSize,
    optimisticSelectedLayerId,
    selectedLayerIds,
    selectedLayoutIds,
    zoom,
    rotateIcon,
    groupEditContext,
    multiSelectedLayersForLayout,
    onLayerDragStateChange,
    boardCallbacks,
    suppressNextBoardClickRef,
    ctxRef,
    snapDragMoveFactory,
    createDragHandlers,
  } = props;

  const onInteractStart = useCallback(() => {
    suppressNextBoardClickRef.current = true;
  }, [suppressNextBoardClickRef]);

  const isSharedLayerPick = useArtworkEditorStore((s) => selectSharedLayerPickLayoutId(s) !== null);
  const isIndividualFrames = isSharedLayerPick;

  const primaryLayerId = selectedLayerIds.length === 1 ? selectedLayerIds[0] : null;
  const layers = layout.layers ?? [];

  const handleLockedLayerContextMenu = useCallback(
    (layerId: string, event: Konva.KonvaEventObject<MouseEvent>) =>
      ctxRef.current?.onLayerContextMenu(layout.id, layerId, event),
    [ctxRef, layout.id],
  );

  // Merge: stable callbacks/refs from ctxRef.current + fresh changing values from props.
  const currentCtx = ctxRef.current;
  if (!currentCtx) return null;
  const ctx: CanvasCtx = {
    ...currentCtx,
    selectedLayerIds,
    optimisticSelectedLayerId,
    isMultiSelection,
    editingTextLayerId,
    caretIndex,
    selectionEnd,
    distortEditSize,
    zoom,
    rotateIcon,
    groupEditContext,
  };

  // Render the primary-selected layer last so its selection chrome is always
  // on top of other layers (prevents the frame from being hidden behind them).
  const orderedLayers = primaryLayerId
    ? [
        ...layers.filter((l) => getLayerId(l) !== primaryLayerId),
        ...layers.filter((l) => getLayerId(l) === primaryLayerId),
      ]
    : layers;

  return (
    <Group key={layout.id} x={layout.xCoordinate} y={layout.yCoordinate} id={`layout-${layout.id}`}>
      {!layout.isCanvas && (
        <ArtworkBoardBackground
          board={layout}
          isEmpty={(layout.layers?.length ?? 0) === 0}
          isSelected={isSelectedBoard}
          isTextPlacementActive={isTextPlacementActive}
          zoom={zoom}
          suppressNextBoardClickRef={suppressNextBoardClickRef}
          onSelectBoard={boardCallbacks.onSelectBoard}
          onClickBoard={boardCallbacks.onClickBoard}
          onDoubleClickBoard={boardCallbacks.onDoubleClickBoard}
          onPlaceText={boardCallbacks.onPlaceText}
          onMoveLayout={boardCallbacks.onMoveLayout}
          onBoardDragEnd={boardCallbacks.onBoardDragEnd}
          onLockedLayerContextMenu={handleLockedLayerContextMenu}
        />
      )}
      {orderedLayers.map((layer) =>
        renderLayer(layout, layer, 0, ctx, snapDragMoveFactory, createDragHandlers),
      )}
      {renderEnteredGroupOverlay(layout, ctx, snapDragMoveFactory, createDragHandlers)}
      {(isActiveBoard ||
        (selectedLayoutIds.length > 1 && multiSelectedLayersForLayout.length >= 2)) &&
      isMultiSelection &&
      !editingTextLayerId &&
      !isIndividualFrames ? (
        <ArtworkMultiSelectionChrome
          layoutId={layout.id}
          layers={multiSelectedLayersForLayout as SelectableArtworkLayer[]}
          rotateIcon={rotateIcon}
          zoom={zoom}
          onInteractStart={onInteractStart}
          onTransformStateChange={onLayerDragStateChange}
        />
      ) : null}
      {isActiveBoard &&
      !editingTextLayerId &&
      selectedLayoutIds.length >= 2 &&
      (isIndividualFrames || !isMultiSelection) ? (
        <ArtworkMultiLayoutChrome
          layoutId={layout.id}
          onMoveLayout={boardCallbacks.onMoveLayout}
          onDragEnd={boardCallbacks.onBoardDragEnd}
          individualFrameMode={isIndividualFrames}
        />
      ) : null}
    </Group>
  );
}

export default memo(ArtworkBoardGroup);
