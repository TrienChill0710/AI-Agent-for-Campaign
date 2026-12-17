'use client';

import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkLayerKindMap } from '@makeit-pod/core/artwork/plugin/kinds';
import { useMemo } from 'react';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useSelectedLayer } from './useSelectedLayer';

type LayerOf<K extends keyof ArtworkLayerKindMap> = ArtworkLayerKindMap[K] & ArtworkPersistedLayer;

/**
 * The selected layer of `kind` plus `apply`, which runs a pure command (layer in, layer out)
 * on it through the store's `updateLayer`; the store's debounced auto-commit makes each burst
 * one undo step. The shared base of a plugin's layer actions.
 */
export function useSelectedLayerApply<K extends keyof ArtworkLayerKindMap>(kind: K) {
  const { selectedLayoutId, selectedLayer } = useSelectedLayer(kind);
  const layerId = selectedLayer?.id ?? null;

  const apply = useMemo(
    () => (command: (layer: LayerOf<K>) => LayerOf<K>) => {
      if (!selectedLayoutId || !layerId) return;
      useArtworkEditorStore.getState().updateLayer(selectedLayoutId, layerId, command);
    },
    [selectedLayoutId, layerId],
  );

  return { layoutId: selectedLayoutId, layer: selectedLayer, apply };
}
