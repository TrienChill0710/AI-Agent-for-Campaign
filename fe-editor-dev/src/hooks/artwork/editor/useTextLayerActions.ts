'use client';

import { useCallback } from 'react';
import {
  useArtworkEditorActions,
  useArtworkEditorLayoutState,
  useArtworkEditorStore,
} from '@/stores/artworkEditorStore';
import type { ArtworkLayerKind } from '@makeit-pod/core/artwork/model/layerKind';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';

/**
 * Layer-level actions (select / move / delete / copy / paste / duplicate) for the selected
 * layer. Property-panel visibility is no longer managed here — the store's selection actions set
 * `textPanelDismissed` and the panels derive their open state from `selectActivePropertyPanel`.
 */
export function useTextLayerActions() {
  const { primarySelectedLayerId, activeLayoutId } = useArtworkEditorLayoutState();
  const selectedLayerId = primarySelectedLayerId;
  const {
    selectLayer,
    appendLayerSelection,
    moveLayer,
    removeLayer,
    copyLayer,
    pasteLayer,
    duplicateLayer,
  } = useArtworkEditorActions();

  const setOptimisticSelectedLayerId = useArtworkEditorStore(
    (state) => state.setOptimisticSelectedLayerId,
  );

  const handleSelectText = useCallback(
    (layoutId: string, layerId: string, mode: ArtworkLayerKind, isShift: boolean) => {
      // A real selection change (click / shift-click) overrides any leftover optimistic
      // selection from a previous drag, so toolbar visibility follows the store selection.
      setOptimisticSelectedLayerId(null);
      if (isShift) {
        appendLayerSelection(layoutId, layerId, mode);
      } else {
        selectLayer(layoutId, layerId, mode);
      }
    },
    [appendLayerSelection, selectLayer, setOptimisticSelectedLayerId],
  );

  const handleMoveText = useCallback(
    (layoutId: string, textLayerId: string, x: number, y: number) => {
      moveLayer(layoutId, textLayerId, x, y);
    },
    [moveLayer],
  );

  const handleDeleteSelectedLayer = useCallback(() => {
    const store = useArtworkEditorStore.getState();
    const selectedIds = new Set(store.selectedLayers.map((layer) => layer.id));
    if (selectedIds.size === 0) return;

    const targets: Array<{ layoutId: string; layerId: string }> = [];
    for (const layout of store.layoutItems) {
      const selectableLayers = (layout.layers ?? []).filter(isSelectableArtworkLayer);
      for (const layerId of selectedIds) {
        if (findNodeContext(selectableLayers, layerId)) {
          targets.push({ layoutId: layout.id, layerId });
        }
      }
    }

    if (targets.length === 0) return;
    for (const target of targets) {
      removeLayer(target.layoutId, target.layerId);
    }
    useArtworkEditorStore.getState().commitCanvas();
  }, [removeLayer]);

  const handleCopySelectedLayer = useCallback(() => {
    if (!selectedLayerId || !activeLayoutId) return;
    copyLayer(activeLayoutId, selectedLayerId);
  }, [activeLayoutId, copyLayer, selectedLayerId]);

  const handlePasteSelectedLayer = useCallback(() => {
    const newId = pasteLayer();
    if (!newId) return;
    useArtworkEditorStore.getState().commitCanvas();
  }, [pasteLayer]);

  const handleDuplicateSelectedLayer = useCallback(() => {
    if (!selectedLayerId || !activeLayoutId) return;
    const newId = duplicateLayer(activeLayoutId, selectedLayerId);
    if (!newId) return;
    useArtworkEditorStore.getState().commitCanvas();
  }, [activeLayoutId, duplicateLayer, selectedLayerId]);

  return {
    handleSelectText,
    handleMoveText,
    handleDeleteSelectedLayer,
    handleCopySelectedLayer,
    handlePasteSelectedLayer,
    handleDuplicateSelectedLayer,
  };
}
