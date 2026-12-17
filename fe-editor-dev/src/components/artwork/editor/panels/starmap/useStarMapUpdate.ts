'use client';

import { useCallback, useMemo } from 'react';
import {
  forEachSelectionTarget,
  resolveBroadcastIds,
} from '@makeit-pod/core/artwork/queries/selection';
import type { ArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import { useSelectedLayer } from '@/hooks/artwork/editor/useSelectedLayer';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export function useStarMapUpdate(): {
  layer: ArtworkStarMapLayer | null;
  layers: ArtworkStarMapLayer[];
  update: (edit: (layer: ArtworkStarMapLayer) => ArtworkStarMapLayer) => void;
} {
  const { selectedLayoutId, selectedLayer } = useSelectedLayer('starmap');
  const { commonKind, ids, layers, layoutOf } = useArtworkPropertySelection();
  const layerId = selectedLayer?.id ?? null;
  const targetIds = useMemo(
    () => resolveBroadcastIds(commonKind, 'starmap', ids, layerId),
    [commonKind, ids, layerId],
  );

  const update = useCallback(
    (edit: (layer: ArtworkStarMapLayer) => ArtworkStarMapLayer) => {
      if (targetIds.length === 0) return;
      const store = useArtworkEditorStore.getState();
      forEachSelectionTarget(targetIds, layoutOf, selectedLayoutId, (layoutId, id) =>
        store.updateLayer(layoutId, id, edit),
      );
    },
    [layoutOf, selectedLayoutId, targetIds],
  );

  return {
    layer: selectedLayer ?? null,
    layers: commonKind === 'starmap' ? (layers as ArtworkStarMapLayer[]) : [],
    update,
  };
}
