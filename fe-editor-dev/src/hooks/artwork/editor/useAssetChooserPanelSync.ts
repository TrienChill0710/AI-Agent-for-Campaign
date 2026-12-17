'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import type { PresetPanelType } from '@/hooks/artwork/editor/useArtworkPanelState';
import {
  findLayerInLayout,
  findLayerInLayouts,
} from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import { canChooserTargetLayer } from '@makeit-pod/core/personalization/assetChooser';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useAssetChooserStore } from '@/stores/artwork/assetChooserStore';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

export function useAssetChooserPanelSync(
  activePanel: PresetPanelType | null,
  openPanel: (panel: PresetPanelType) => void,
  closePanel: () => void,
): void {
  const target = useAssetChooserStore((state) => state.target);
  const closeChooser = useAssetChooserStore((state) => state.closeChooser);
  const primarySelectedLayerId = useArtworkEditorStore((state) => state.primarySelectedLayerId);
  const targetLayerValid = useArtworkEditorStore((state) => {
    if (!target) return true;
    const layer = findLayerInLayout(
      artworkLayerSet,
      state.layoutItems,
      target.layoutId,
      target.layerId,
    );
    return !!layer && canChooserTargetLayer(target.kind, layer);
  });
  const previousTarget = useRef(target);

  useEffect(() => {
    if (target) openPanel(target.kind);
  }, [target, openPanel]);

  useLayoutEffect(() => {
    const previous = previousTarget.current;
    previousTarget.current = target;
    if (previous && !target && !previous.fromAddPanel && activePanel === previous.kind) {
      closePanel();
    }
  }, [target, activePanel, closePanel]);

  useEffect(() => {
    const current = useAssetChooserStore.getState().target;
    if (current && activePanel !== current.kind) closeChooser();
  }, [activePanel, closeChooser]);

  useEffect(() => {
    const chooser = useAssetChooserStore.getState();
    const current = chooser.target;
    if (!current || primarySelectedLayerId === current.layerId) return;
    const found = primarySelectedLayerId
      ? findLayerInLayouts(
          artworkLayerSet,
          useArtworkEditorStore.getState().layoutItems,
          primarySelectedLayerId,
        )
      : null;
    if (!found || !canChooserTargetLayer(current.kind, found.context.layer)) {
      closeChooser();
      return;
    }
    chooser.openChooser({ ...current, layoutId: found.board.id, layerId: found.context.layer.id });
  }, [primarySelectedLayerId, closeChooser]);

  useEffect(() => {
    if (!targetLayerValid) closeChooser();
  }, [targetLayerValid, closeChooser]);

  useEffect(() => closeChooser, [closeChooser]);
}
