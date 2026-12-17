'use client';

import { useCallback, useMemo } from 'react';
import { useLayerConfigUpdater } from '@/hooks/artwork/editor/useLayerConfigUpdater';
import { readConfigIdList } from '@makeit-pod/core/personalization/library';

type ConfigurableLayer = { id: string; config?: Record<string, unknown> };

export function useLayerConfigIdList({
  selectedLayoutId,
  selectedLayer,
  key,
}: {
  selectedLayoutId: string | null;
  selectedLayer: ConfigurableLayer | null;
  key: string;
}) {
  const updateConfig = useLayerConfigUpdater({ selectedLayoutId, selectedLayer });
  const config = selectedLayer?.config;

  const ids = useMemo(() => new Set(readConfigIdList(config, key)), [config, key]);

  const toggle = useCallback(
    (id: number) => {
      const current = readConfigIdList(config, key);
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      updateConfig({ [key]: next });
    },
    [config, key, updateConfig],
  );

  return { ids, toggle, updateConfig };
}
