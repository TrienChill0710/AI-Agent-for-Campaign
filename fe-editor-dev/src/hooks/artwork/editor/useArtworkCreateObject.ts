'use client';

import { useCallback, useMemo } from 'react';
import toast from '@/components/system/Toast/Toast';
import { OBJECT_TOAST } from '@/constants/artworkObject.constants';
import { useArtworkRouteId } from '@/hooks/artwork/editor/useArtworkRouteId';
import {
  OBJECT_LIST_SCOPES,
  useInvalidateArtworkObjects,
} from '@/hooks/artwork/useArtworkObjectLibrary';
import { createArtworkObjectRemote } from '@/lib/artwork/artworkObjectApi';
import {
  areSourceLayersUnchanged,
  buildArtworkObjectSource,
  type ArtworkObjectSource,
  type ObjectSelectionBounds,
} from '@makeit-pod/core/artwork/commands/artworkObjectSource';
import { toGroupSnapshotLayers } from '@makeit-pod/core/artwork/commands/artworkObjectSnapshot';
import {
  type ArtworkObjectLayer,
  isArtworkObjectLayer,
} from '@makeit-pod/core/artwork/layers/object/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useObjectStore } from '@/stores/artwork/objectStore';
import { useArtworkMultiSelection } from '@/hooks/artwork/editor/useArtworkMultiSelection';
import {
  getArtworkLayerRawBounds,
  getArtworkLayersContentBounds,
  getArtworkLayersVisualContentBounds,
} from '@makeit-pod/core/artwork/queries/selectionBounds';
import type { RotatedRect } from '@makeit-pod/core/shared/geometry/bounds';
import { artworkTextWarps, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { captureLayersThumbnail } from '@/lib/artwork/objectThumbnail';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';

type UseArtworkCreateObjectParams = {
  openObjectPanel: () => void;
};

type SelectionObjectDraft = ObjectSelectionBounds & {
  boardId: string;
  layers: SelectableArtworkLayer[];
};

/** Replaces the source layers on the board with one object layer; returns its id. */
function convertSourceToObject(
  boardId: string,
  source: ArtworkObjectSource,
  name: string,
  role: ArtworkObjectLayer['objectRole'],
): string | null {
  return useArtworkEditorStore
    .getState()
    .convertLayersToObject(
      boardId,
      source.layerIds,
      source.layers,
      source.x,
      source.y,
      source.width,
      source.height,
      name,
      role,
      source.rotation,
    );
}

export function useArtworkCreateObject({ openObjectPanel }: UseArtworkCreateObjectParams) {
  const { layers, layoutOf } = useArtworkMultiSelection();
  const layoutItems = useArtworkEditorStore((state) => state.layoutItems);
  const ungroupObjectLayer = useArtworkEditorStore((state) => state.ungroupObjectLayer);
  const invalidateObjects = useInvalidateArtworkObjects();
  const beginOnboarding = useObjectStore((state) => state.beginOnboarding);
  const artworkId = useArtworkRouteId();

  const draft = useMemo<SelectionObjectDraft | null>(() => {
    if (layers.length === 0) return null;
    const boardId = layoutOf.get(layers[0].id);
    if (!boardId || layers.some((layer) => layoutOf.get(layer.id) !== boardId)) return null;

    const board = layoutItems.find((item) => item.id === boardId);
    if (!board) return null;
    const topLevelIds = new Set(
      (board.layers ?? []).filter(isSelectableArtworkLayer).map((layer) => layer.id),
    );
    if (layers.some((layer) => !topLevelIds.has(layer.id))) return null;

    const bounds = getArtworkLayersContentBounds(artworkTextWarps, editorTextMeasurements, layers);
    return {
      boardId,
      layers,
      minX: bounds.x,
      minY: bounds.y,
      maxX: bounds.x + bounds.width,
      maxY: bounds.y + bounds.height,
    };
  }, [layers, layoutItems, layoutOf]);

  const hasSelection = layers.length > 0;
  const selectedGroup =
    layers.length === 1 && isArtworkObjectLayer(layers[0]) && layers[0].objectRole === 'group'
      ? layers[0]
      : null;
  const selectedObject =
    layers.length === 1 && isArtworkObjectLayer(layers[0]) && layers[0].objectRole === 'object'
      ? layers[0]
      : null;
  const canGroupSelection = draft !== null && layers.length > 1;
  const canUngroupSelection = draft !== null && selectedGroup !== null;
  const isObjectSelection = draft !== null && selectedObject !== null;
  const selectedObjectLayer = selectedGroup ?? selectedObject;

  const selectionBounds = useMemo<RotatedRect | null>(() => {
    if (!draft) return null;
    const board = layoutItems.find((item) => item.id === draft.boardId);
    if (!board) return null;

    if (selectedObjectLayer) {
      return getArtworkLayerRawBounds(
        artworkTextWarps,
        editorTextMeasurements,
        selectedObjectLayer,
        {
          x: board.xCoordinate,
          y: board.yCoordinate,
        },
      );
    }

    return getArtworkLayersVisualContentBounds(
      artworkTextWarps,
      editorTextMeasurements,
      draft.layers,
      {
        x: board.xCoordinate,
        y: board.yCoordinate,
      },
    );
  }, [draft, layoutItems, selectedObjectLayer]);

  /** Double submit is guarded by its only caller, `CreateObjectToolbar`. */
  const createFromSelection = useCallback(
    async (name: string): Promise<boolean> => {
      if (!draft) return false;
      if (artworkId === null) {
        toast.danger(OBJECT_TOAST.needsSavedArtwork);
        return false;
      }
      const { boardId, minX, minY, maxX, maxY } = draft;
      const source = buildArtworkObjectSource(
        artworkTextWarps,
        editorTextMeasurements,
        draft.layers,
        selectedGroup,
      );
      // Capture before any await so the thumbnail matches what the user selected.
      const thumbnailDataUrl =
        captureLayersThumbnail(boardId, { minX, minY, maxX, maxY }, source.layerIds) ?? undefined;

      try {
        const created = await createArtworkObjectRemote({
          name,
          artworkId,
          layers: selectedGroup
            ? toGroupSnapshotLayers(artworkTextWarps, editorTextMeasurements, selectedGroup)
            : source.layers,
          thumbnailDataUrl,
        });
        // Only convert when the selected layers are untouched since the capture;
        // converting a stale snapshot would revert edits made during the request.
        const boardLayers =
          useArtworkEditorStore.getState().layoutItems.find((item) => item.id === boardId)
            ?.layers ?? [];
        const sourceLayers = selectedGroup ? [selectedGroup] : draft.layers;
        const isUnchanged = areSourceLayersUnchanged(sourceLayers, boardLayers);
        const canvasObjectId = isUnchanged
          ? convertSourceToObject(boardId, source, created.name, 'object')
          : null;
        void invalidateObjects(OBJECT_LIST_SCOPES);
        if (canvasObjectId) useArtworkEditorStore.getState().commitCanvas();
        else toast.warn(OBJECT_TOAST.createdSelectionChanged);
        openObjectPanel();
        beginOnboarding();
        return true;
      } catch (error) {
        console.error('Failed to create artwork object:', error);
        toast.danger(OBJECT_TOAST.createFailed);
        return false;
      }
    },
    [artworkId, draft, selectedGroup, invalidateObjects, openObjectPanel, beginOnboarding],
  );

  const groupSelection = useCallback(() => {
    if (!canGroupSelection || !draft) return;
    const source = buildArtworkObjectSource(
      artworkTextWarps,
      editorTextMeasurements,
      draft.layers,
      null,
    );
    if (!convertSourceToObject(draft.boardId, source, 'Group', 'group')) return;
    useArtworkEditorStore.getState().commitCanvas();
  }, [canGroupSelection, draft]);

  const ungroupSelection = useCallback(() => {
    if (!canUngroupSelection || !draft || !selectedGroup) return;
    const ungroupedIds = ungroupObjectLayer(draft.boardId, selectedGroup.id);
    if (ungroupedIds.length === 0) return;
    useArtworkEditorStore.getState().commitCanvas();
  }, [canUngroupSelection, draft, selectedGroup, ungroupObjectLayer]);

  return {
    hasSelection,
    canGroupSelection,
    canUngroupSelection,
    isObjectSelection,
    selectionBounds,
    selectedGroup,
    selectedObjectLayer,
    createFromSelection,
    groupSelection,
    ungroupSelection,
  };
}
