import { useCallback, useContext } from 'react';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useShallow } from 'zustand/react/shallow';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { DimmedAncestorContext } from '@/components/artwork/editor/layers/shared/DimmedLayersContext';
import { isNodeLocked } from '@makeit-pod/core/artwork/engines/scene/visibility';

type LayerHoverHandlers = {
  onMouseEnter: () => void;
  onMouseLeave: () => void;
};

/**
 * Syncs hover state between canvas and layer panel via store.
 * Single source of truth: store's hoveredLayerId (plus the layers under an
 * in-progress marquee, `marqueeHitLayerIds`).
 *
 * Performance: Uses useShallow for shallow comparison to avoid unnecessary re-renders.
 */
export function useLayerHoverSync(layerId: string): {
  isHovered: boolean;
  hoverHandlers: LayerHoverHandlers;
} {
  const isAncestorDimmed = useContext(DimmedAncestorContext);
  const { isHovered, setHoveredLayerId, isLocked } = useArtworkEditorStore(
    useShallow((s) => {
      let locked = false;
      for (const layout of s.layoutItems) {
        const selectable = (layout.layers ?? []).filter(isSelectableArtworkLayer);
        const context = findNodeContext(selectable, layerId);
        if (context) {
          locked = isNodeLocked(context.layer);
          break;
        }
        // Fallback for non-selectable DTO layers (top-level only).
        for (const layer of layout.layers ?? []) {
          if ('id' in layer && String(layer.id) === layerId) {
            locked = isNodeLocked(layer);
            break;
          }
        }
        if (locked) break;
      }
      return {
        // A layer under a marquee being dragged gets the hover border too — the
        // live preview of what releasing the marquee will select.
        isHovered: s.hoveredLayerId === layerId || s.marqueeHitLayerIds.has(layerId),
        setHoveredLayerId: s.setHoveredLayerId,
        isLocked: locked,
      };
    }),
  );

  const onMouseEnter = useCallback(() => {
    if (distortDragState.active || waveDragState.active || wrapDragState.active) return;
    if (isLocked) return;
    setHoveredLayerId(layerId);
  }, [layerId, setHoveredLayerId, isLocked]);

  const onMouseLeave = useCallback(() => {
    if (distortDragState.active || waveDragState.active || wrapDragState.active) return;
    if (useArtworkEditorStore.getState().hoveredLayerId !== layerId) return;
    setHoveredLayerId(null);
  }, [layerId, setHoveredLayerId]);

  // A child of a dimmed object shows no hover; only a hovered layer needs to know.
  const hasDimmedAncestor = useArtworkEditorStore(
    (s) => isHovered && isAncestorDimmed?.(s) === true,
  );

  return {
    isHovered: isHovered && !hasDimmedAncestor,
    hoverHandlers: { onMouseEnter, onMouseLeave },
  };
}
