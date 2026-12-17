import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { findLayoutContainingLayer } from '@/hooks/artwork/editor/useArtworkActiveLayout';

export type ViewportRect = { x: number; y: number; width: number; height: number };

export function isLayoutVisible(l: ArtworkLayoutItem, vp: ViewportRect) {
  // Canvas layout has no rect — its layers float freely on the workspace.
  if (l.isCanvas) return true;
  return (
    l.xCoordinate + l.width > vp.x &&
    l.xCoordinate < vp.x + vp.width &&
    l.yCoordinate + l.height > vp.y &&
    l.yCoordinate < vp.y + vp.height
  );
}

export function findLayoutForLayer(layerId: string): ArtworkLayoutItem | undefined {
  const { layoutItems } = useArtworkEditorStore.getState();
  return findLayoutContainingLayer(layoutItems, layerId) ?? undefined;
}
