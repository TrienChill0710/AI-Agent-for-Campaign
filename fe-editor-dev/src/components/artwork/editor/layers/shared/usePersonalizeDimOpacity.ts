'use client';

import type Konva from 'konva';
import { type RefObject, useLayoutEffect } from 'react';
import { PERSONALIZE_DIMMED_LAYER_OPACITY } from '@/constants/artworkPersonalize.constants';
import { selectIsLayerDimmed } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import { type ArtworkEditorState, useArtworkEditorStore } from '@/stores/artworkEditorStore';

/**
 * Sets the layer content node's opacity: `opacity`, dimmed while Personalize mode works on
 * another layer. Set on the node from the store instead of a prop, so entering the mode
 * does not re-render (and re-bake) every layer; the node sits outside the display cache,
 * so the bitmap stays. The node must not get an `opacity` prop too, or react-konva would
 * overwrite it.
 */
export function usePersonalizeDimOpacity(
  nodeRef: RefObject<Konva.Node | null>,
  layoutId: string,
  layerId: string,
  opacity: number,
): void {
  useLayoutEffect(() => {
    const node = nodeRef.current;
    if (!node) return;
    const apply = (state: ArtworkEditorState) => {
      const isDimmed = selectIsLayerDimmed(state, layoutId, layerId);
      const next = isDimmed ? opacity * PERSONALIZE_DIMMED_LAYER_OPACITY : opacity;
      if (node.opacity() === next) return;
      node.opacity(next);
      node.getLayer()?.batchDraw();
    };
    apply(useArtworkEditorStore.getState());
    return useArtworkEditorStore.subscribe(apply);
  }, [nodeRef, layoutId, layerId, opacity]);
}
