'use client';

import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';

export type ArtworkGroupEditContext = {
  isChildSelection: boolean;
  enteredGroup: ArtworkObjectLayer | null;
  enteredGroupLayoutId: string | null;
  ancestors: ArtworkObjectLayer[];
  selectedChildId: string | null;
};

const EMPTY: ArtworkGroupEditContext = {
  isChildSelection: false,
  enteredGroup: null,
  enteredGroupLayoutId: null,
  ancestors: [],
  selectedChildId: null,
};

export function useArtworkGroupEditContext(): ArtworkGroupEditContext {
  const { layoutItems, primarySelectedLayerId, selectionCount } = useArtworkEditorStore(
    useShallow((state) => ({
      layoutItems: state.layoutItems,
      primarySelectedLayerId: state.primarySelectedLayerId,
      selectionCount: state.selectedLayers.length,
    })),
  );

  return useMemo(() => {
    if (selectionCount !== 1 || !primarySelectedLayerId) return EMPTY;

    for (const layout of layoutItems) {
      const selectableLayers = (layout.layers ?? []).filter(isSelectableArtworkLayer);
      const context = findNodeContext(selectableLayers, primarySelectedLayerId);
      if (!context) continue;
      if (context.ancestors.length === 0) return EMPTY;
      return {
        isChildSelection: true,
        enteredGroup: context.ancestors[context.ancestors.length - 1],
        enteredGroupLayoutId: layout.id,
        ancestors: context.ancestors,
        selectedChildId: primarySelectedLayerId,
      };
    }

    return EMPTY;
  }, [layoutItems, primarySelectedLayerId, selectionCount]);
}
