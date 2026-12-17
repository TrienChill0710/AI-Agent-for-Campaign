'use client';

import { useCallback } from 'react';
import { useLayerConfigUpdater } from '@/hooks/artwork/editor/useLayerConfigUpdater';
import { personalizeConfigForSave } from '@makeit-pod/core/artwork/commands/personalizeConfig';

type PersonalizableLayer = { id: string; type?: string; config?: Record<string, unknown> };

export function usePersonalizeConfigUpdater({
  selectedLayoutId,
  selectedLayer,
}: {
  selectedLayoutId: string | null;
  selectedLayer: PersonalizableLayer | null;
}) {
  const updateConfig = useLayerConfigUpdater({ selectedLayoutId, selectedLayer });

  return useCallback(
    (configPatch: Record<string, unknown>) => {
      if (!selectedLayer) return;
      const current = selectedLayer.config ?? {};
      const next = personalizeConfigForSave(selectedLayer, { ...current, ...configPatch });
      updateConfig(
        Object.fromEntries(Object.entries(next).filter(([key, item]) => item !== current[key])),
      );
    },
    [selectedLayer, updateConfig],
  );
}
