'use client';

import { useMemo } from 'react';
import { useSelectedLayerApply } from '@/hooks/artwork/editor/useSelectedLayerApply';
import { patchWordsearchConfig } from '@makeit-pod/core/artwork/layers/wordsearch/commands';

/**
 * The selected Word Search layer plus `apply`, which runs a pure command through the store's
 * `updateLayer` (debounced auto-commit makes each burst one undo step), and `patch`, the
 * common "change some settings, keep the grid" command.
 */
export function useWordsearchLayerActions() {
  const { layoutId, layer, apply } = useSelectedLayerApply('wordsearch');

  const patch = useMemo(
    () => (change: Parameters<typeof patchWordsearchConfig>[1]) =>
      apply((current) => patchWordsearchConfig(current, change)),
    [apply],
  );

  return { layoutId, layer, apply, patch };
}
