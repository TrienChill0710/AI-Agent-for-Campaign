'use client';

import { useCallback, useMemo } from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { collectPersonalizeLayers } from '@/lib/personalization/designElements';
import { resolveSelectedLayerMode } from '@makeit-pod/core/artwork/commands/layerTree';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export function usePersonalizeLayerSwitch(board: ArtworkLayoutItem, layerId: string) {
  const layers = useMemo(
    () => collectPersonalizeLayers(board.layers ?? []).reverse(),
    [board.layers],
  );
  const index = layers.findIndex((layer) => layer.id === layerId);
  const current = index === -1 ? null : layers[index];

  const selectAt = useCallback(
    (nextIndex: number) => {
      const target = layers[nextIndex];
      if (!target) return;
      const store = useArtworkEditorStore.getState();
      store.setHoveredLayerId(null);
      store.selectLayer(board.id, target.id, resolveSelectedLayerMode(artworkLayerSet, target));
    },
    [board.id, layers],
  );

  const selectPrev = useCallback(() => {
    if (layers.length < 2) return;
    selectAt((index - 1 + layers.length) % layers.length);
  }, [index, layers.length, selectAt]);

  const selectNext = useCallback(() => {
    if (layers.length < 2) return;
    selectAt((index + 1) % layers.length);
  }, [index, layers.length, selectAt]);

  const hoverLayer = useCallback((id: string | null) => {
    useArtworkEditorStore.getState().setHoveredLayerId(id);
  }, []);

  return { layers, index, current, selectAt, selectPrev, selectNext, hoverLayer };
}
