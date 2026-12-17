import type { ArtworkLayerKindMap } from '@makeit-pod/core/artwork/plugin/kinds';
import type React from 'react';
import type Konva from 'konva';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkLayerKind } from '@makeit-pod/core/artwork/model/layerKind';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import type { SceneNode } from '@makeit-pod/core/artwork/model/scenegraph';
import type { ArtworkGroupEditContext } from '@/hooks/artwork/editor/useArtworkGroupEditContext';
import type { useArtworkTextEditing } from '@/hooks/artwork/editor/useArtworkTextEditing';
import type { useArtworkLayerDrag } from '@/hooks/artwork/editor/useArtworkLayerDrag';
import type { ViewportSize } from '@/hooks/artwork/editor/useArtworkCanvasStage';
import type { GuideLine, SpacingGuide } from '@makeit-pod/core/shared/geometry/snap';
import type { ViewportRect } from '@/components/artwork/editor/canvas/artworkCanvasStageHelpers';
import { findLayoutForLayer } from '@/components/artwork/editor/canvas/artworkCanvasStageHelpers';

/** Every content kind can be dragged, plugin kinds included. */
export type DraggableLayerKind = keyof ArtworkLayerKindMap;

export type SelectionState = {
  selectedLayoutIds: string[];
  selectedLayerIds: string[];
  optimisticSelectedLayerId: string | null;
  isMultiSelection: boolean;
  multiSelectedLayersByLayout: Map<string, SelectableArtworkLayer[]>;
};

export type BoardCallbacks = {
  onSelectBoard: (id: string, s: boolean) => void;
  onClickBoard: (id: string, s: boolean) => void;
  onDoubleClickBoard: (id: string) => void;
  onPlaceText: (id: string, x: number, y: number) => void;
  onMoveLayout: (id: string, x: number, y: number) => void;
  /** Fired when a board drag session ends — lets callers clear snap-guide state (smart guides). */
  onBoardDragEnd?: () => void;
};

export type LayerCallbacks = {
  onSelectText: (layoutId: string, layerId: string, mode: ArtworkLayerKind, shift: boolean) => void;
  onMoveText: (layoutId: string, textLayerId: string, x: number, y: number) => void;
  onLayerDragStateChange?: (d: boolean) => void;
  onOptimisticSelect: (id: string | null) => void;
  /** Snap callback for layer drag (board-local coords). */
  computeLayerSnapInLayout?: (
    layer: SelectableArtworkLayer,
    x: number,
    y: number,
    layout: ArtworkLayoutItem,
    allLayersInLayout: readonly SelectableArtworkLayer[],
    enabled?: boolean,
    dragFrame?: { x: number; y: number; width: number; height: number },
  ) => { x: number; y: number; snapped: boolean };
};

export type StageProps = {
  layouts: readonly ArtworkLayoutItem[];
  /** Scenegraph alternative — when provided, Stage may derive layouts from nodes */
  nodes?: Record<string, SceneNode>;
  rootIds?: string[];
  viewportSize: ViewportSize;
  stageRef: React.MutableRefObject<Konva.Stage | null>;
  selection: SelectionState;
  groupEditContext: ArtworkGroupEditContext;
  rotateIcon: HTMLImageElement | null;
  suppressNextBoardClickRef: React.MutableRefObject<boolean>;
  textEditing: ReturnType<typeof useArtworkTextEditing>;
  caretIndex: number | null;
  selectionEnd: number | null;
  layerDrag: ReturnType<typeof useArtworkLayerDrag>;
  activeLayoutId: string;
  isTextPlacementActive: boolean;
  boardCallbacks: BoardCallbacks;
  layerCallbacks: LayerCallbacks;
  guides: GuideLine[];
  spacingGuides: SpacingGuide[];
  overlayLayerRef: React.MutableRefObject<Konva.Layer | null>;
};

export type CanvasCtx = {
  handleLayerDragMove: (
    layerId: string,
    effectiveX: number,
    effectiveY: number,
    layerKind?: DraggableLayerKind,
  ) => void;
  onLayerDragStateChange?: (d: boolean) => void;
  onOptimisticSelect: (id: string | null) => void;
  onSelectText: (layoutId: string, layerId: string, mode: ArtworkLayerKind, shift: boolean) => void;
  onMoveText: (layoutId: string, textLayerId: string, x: number, y: number) => void;
  onLayerContextMenu: (
    layoutId: string,
    layerId: string,
    event: Konva.KonvaEventObject<MouseEvent>,
  ) => void;
  onSelectBoard: (id: string, s: boolean) => void;
  onClickBoard: (id: string, s: boolean) => void;
  onDoubleClickBoard: (id: string) => void;
  onPlaceText: (id: string, x: number, y: number) => void;
  onMoveLayout: (id: string, x: number, y: number) => void;
  handleLayerEditStart: ReturnType<typeof useArtworkTextEditing>['handleLayerEditStart'];
  handleLayerDragStart: (
    draggedId: string,
    isSelected: boolean,
    layerKind: DraggableLayerKind,
  ) => void;
  handleDragCommit: (
    draggedId: string,
    draggedMove?: {
      layoutId: string;
      x: number;
      y: number;
      isText: boolean;
      alreadyMoved?: boolean;
    },
  ) => void;
  setMeshEditFrameShift: ReturnType<typeof useArtworkTextEditing>['setMeshEditFrameShift'];
  setMeshEditFrameShiftImperative: (sx: number, sy: number) => void;
  meshEditFrameShift: { x: number; y: number };
  suppressNextBoardClickRef: React.MutableRefObject<boolean>;
  activeLayoutId: string;
  selectedLayerIds: string[];
  optimisticSelectedLayerId: string | null;
  isMultiSelection: boolean;
  editingTextLayerId: ReturnType<typeof useArtworkTextEditing>['editingTextLayerId'];
  caretIndex: number | null;
  selectionEnd: number | null;
  distortEditSize: ReturnType<typeof useArtworkTextEditing>['distortEditSize'];
  zoom: number;
  selectedLayoutIds: string[];
  multiSelectedLayersByLayout: Map<string, SelectableArtworkLayer[]>;
  rotateIcon: HTMLImageElement | null;
  groupEditContext: ArtworkGroupEditContext;
  isTextPlacementActive: boolean;
  computeLayerSnapInLayout?: LayerCallbacks['computeLayerSnapInLayout'];
};

/** Stable empty array for `multiSelectedLayersByLayout.get(id) ?? EMPTY_ARRAY`. */
export const EMPTY_ARRAY: readonly SelectableArtworkLayer[] = [];

export type { ViewportRect };

/** Unified callback pair for layer select and drag-end select. */
export type LayerSelectParams = {
  onSelect: (isShift: boolean) => void;
  onDragEndSelect: (layerId: string) => void;
};

/** Factory that returns standardized select callbacks for a layer renderer. */
export function resolveLayerSelectParams(
  ctx: CanvasCtx,
  layoutId: string,
  layerId: string,
  mode: DraggableLayerKind,
  isLocked: boolean,
): LayerSelectParams {
  return {
    onSelect: (shift: boolean) => {
      if (isLocked) return;
      ctx.suppressNextBoardClickRef.current = true;
      ctx.onSelectText(findLayoutForLayer(layerId)?.id ?? layoutId, layerId, mode, shift);
    },
    onDragEndSelect: (id: string) => {
      ctx.suppressNextBoardClickRef.current = true;
      ctx.onSelectText(findLayoutForLayer(id)?.id ?? layoutId, id, mode, false);
    },
  };
}
