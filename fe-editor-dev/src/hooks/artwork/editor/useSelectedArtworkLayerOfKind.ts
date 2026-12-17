'use client';

import { useShallow } from 'zustand/react/shallow';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { findNodeContext, flattenLeaves } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';

export type SelectedArtworkLayerResult<T extends ArtworkPersistedLayer> = {
  selectedLayoutId: string | null;
  selectedLayer: T | null;
};

export function useSelectedArtworkLayerOfKind<T extends ArtworkPersistedLayer & { id: string }>(
  isKind: (layer: ArtworkPersistedLayer | SelectableArtworkLayer) => layer is T,
): SelectedArtworkLayerResult<T> {
  // Resolved inside the selector: the component re-renders when the selected layer (or
  // its layout) changes, not on every edit to any other layer.
  return useArtworkEditorStore(
    useShallow((state) =>
      findSelectedLayerOfKind(
        state.layoutItems,
        state.activeLayoutId,
        state.primarySelectedLayerId,
        isKind,
      ),
    ),
  );
}

function findSelectedLayerOfKind<T extends ArtworkPersistedLayer & { id: string }>(
  layoutItems: ArtworkLayoutItem[],
  activeLayoutId: string | null,
  primarySelectedLayerId: string | null,
  isKind: (layer: ArtworkPersistedLayer | SelectableArtworkLayer) => layer is T,
): SelectedArtworkLayerResult<T> {
  if (!activeLayoutId || !primarySelectedLayerId) {
    return { selectedLayoutId: activeLayoutId || null, selectedLayer: null };
  }

  const layout = layoutItems.find((item) => item.id === activeLayoutId);
  let layer =
    layout?.layers?.find(
      (candidate): candidate is T => isKind(candidate) && candidate.id === primarySelectedLayerId,
    ) ?? null;

  if (!layer) {
    const selectedObject = layout?.layers?.find(
      (candidate): candidate is Extract<ArtworkPersistedLayer, { type: 'OBJECT' }> =>
        isArtworkObjectLayer(candidate) && candidate.id === primarySelectedLayerId,
    );
    layer =
      (selectedObject
        ? (flattenLeaves(selectedObject.layers).find(isKind) as T | undefined)
        : null) ?? null;
  }

  if (!layer) {
    const selectableLayers = (layout?.layers ?? []).filter(isSelectableArtworkLayer);
    const nested = findNodeContext(selectableLayers, primarySelectedLayerId);
    if (nested && nested.ancestors.length > 0) {
      if (isKind(nested.layer)) {
        layer = nested.layer;
      } else if (isArtworkObjectLayer(nested.layer)) {
        layer = (flattenLeaves(nested.layer.layers).find(isKind) as T | undefined) ?? null;
      }
    }
  }

  return {
    selectedLayoutId: layout?.id ?? null,
    selectedLayer: layer,
  };
}
