'use client';

import { useCallback } from 'react';
import { applyLayoutCorrection, useArtworkEditorStore } from '@/stores/artworkEditorStore';

type ConfigurableLayer = { id: string; config?: Record<string, unknown> };

export function useLayerConfigUpdater({
  selectedLayoutId,
  selectedLayer,
}: {
  selectedLayoutId: string | null;
  selectedLayer: ConfigurableLayer | null;
}) {
  const layerId = selectedLayer?.id ?? null;
  return useCallback(
    (configPatch: Record<string, unknown>) => {
      if (!selectedLayoutId || !layerId) return;
      applyLayoutCorrection(() =>
        useArtworkEditorStore.getState().updateLayerConfig(selectedLayoutId, layerId, configPatch),
      );
    },
    [selectedLayoutId, layerId],
  );
}
