'use client';

import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';

type SelectedArtworkTransformLayerResult = {
  selectedLayoutId: string | null;
  selectedTransformLayer: SelectableArtworkLayer | null;
};

export function useSelectedArtworkTransformLayer(
  fallbackLayoutId: string | null,
  fallbackLayer: SelectableArtworkLayer | null,
): SelectedArtworkTransformLayerResult {
  const { layoutItems, activeLayoutId, primarySelectedLayerId, selectedLayers } =
    useArtworkEditorStore(
      useShallow((state) => ({
        layoutItems: state.layoutItems,
        activeLayoutId: state.activeLayoutId,
        primarySelectedLayerId: state.primarySelectedLayerId,
        selectedLayers: state.selectedLayers,
      })),
    );

  return useMemo(() => {
    if (selectedLayers.length !== 1 || !activeLayoutId || !primarySelectedLayerId) {
      return { selectedLayoutId: fallbackLayoutId, selectedTransformLayer: fallbackLayer };
    }

    const layout = layoutItems.find((item) => item.id === activeLayoutId);
    const rootObject =
      layout?.layers?.find(
        (layer): layer is SelectableArtworkLayer =>
          isArtworkObjectLayer(layer) && layer.id === primarySelectedLayerId,
      ) ?? null;

    if (rootObject) {
      return { selectedLayoutId: layout?.id ?? null, selectedTransformLayer: rootObject };
    }

    const selectableLayers = (layout?.layers ?? []).filter(isSelectableArtworkLayer);
    const nested = findNodeContext(selectableLayers, primarySelectedLayerId);
    if (nested && nested.ancestors.length > 0) {
      return { selectedLayoutId: layout?.id ?? null, selectedTransformLayer: nested.layer };
    }

    return { selectedLayoutId: fallbackLayoutId, selectedTransformLayer: fallbackLayer };
  }, [
    activeLayoutId,
    fallbackLayer,
    fallbackLayoutId,
    layoutItems,
    primarySelectedLayerId,
    selectedLayers,
  ]);
}
