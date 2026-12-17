'use client';

import { useCallback } from 'react';
import { resolveFirstLayerInPanelOrder } from '@makeit-pod/core/artwork/commands/sharedLayers';
import type { ArtworkLayerKind } from '@makeit-pod/core/artwork/model/layerKind';
import toast from '@/components/system/Toast/Toast';
import { layersDetachedToast, sharedLayersCreatedToast } from '@/constants/artworkEditor.constants';
import type { PresetPanelType } from '@/hooks/artwork/editor/useArtworkPanelState';
import {
  selectSharedLayerPickCandidates,
  selectSharedLayerPickLayoutId,
} from '@/hooks/artwork/editor/useSharedLayerPickMode';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

type Params = {
  openPanel: (panel: PresetPanelType) => void;
  onFirstShare?: (layoutId: string, layerId: string) => void;
};

export function useSharedLayerActions({ openPanel, onFirstShare }: Params) {
  const shareLayers = useCallback(
    (layerIds: readonly string[], layoutId?: string) => {
      const state = useArtworkEditorStore.getState();
      const targetLayoutId = layoutId ?? state.activeLayoutId;
      if (!targetLayoutId || layerIds.length === 0) return;
      state.setLayersShared(targetLayoutId, layerIds, true);
      toast.success(sharedLayersCreatedToast(layerIds.length));
      state.exitSharedLayerPick({ keepSelection: true });
      openPanel('layer');
      onFirstShare?.(
        targetLayoutId,
        resolveFirstLayerInPanelOrder(
          artworkLayerSet,
          state.layoutItems,
          targetLayoutId,
          layerIds,
        ) ?? layerIds[0],
      );
    },
    [openPanel, onFirstShare],
  );

  const detachLayers = useCallback((layerIds: readonly string[], layoutId?: string) => {
    const state = useArtworkEditorStore.getState();
    const targetLayoutId = layoutId ?? state.activeLayoutId;
    if (!targetLayoutId || layerIds.length === 0) return;
    state.setLayersShared(targetLayoutId, layerIds, false);
    toast.success(layersDetachedToast(layerIds.length));
  }, []);

  const pickLayerForShare = useCallback(
    (layoutId: string, layerId: string, mode: ArtworkLayerKind): boolean => {
      const state = useArtworkEditorStore.getState();
      const pickLayoutId = selectSharedLayerPickLayoutId(state);
      if (!pickLayoutId) return false;
      if (layoutId !== pickLayoutId) return true;
      const isCandidate = selectSharedLayerPickCandidates(state).some(
        (layer) => layer.id === layerId,
      );
      if (isCandidate) state.appendLayerSelection(layoutId, layerId, mode);
      return true;
    },
    [],
  );

  return { shareLayers, detachLayers, pickLayerForShare };
}
