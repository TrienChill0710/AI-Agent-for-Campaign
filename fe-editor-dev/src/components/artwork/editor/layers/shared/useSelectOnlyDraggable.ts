'use client';

import type Konva from 'konva';
import { type RefObject, useLayoutEffect } from 'react';
import { selectIsCanvasSelectOnly } from '@/hooks/artwork/editor/useSharedLayerPickMode';
import { type ArtworkEditorState, useArtworkEditorStore } from '@/stores/artworkEditorStore';

/**
 * Sets the layer node's `draggable`: `canDrag`, but never while the canvas is select-only
 * (Personalize, shared-layer pick). Set on the node from the store instead of a prop, so
 * entering those modes does not re-render (and re-bake) every layer on the board. The
 * node must not get a `draggable` prop too, or react-konva would overwrite it.
 */
export function useSelectOnlyDraggable(
  nodeRef: RefObject<Konva.Node | null>,
  canDrag: boolean,
): void {
  useLayoutEffect(() => {
    const node = nodeRef.current;
    if (!node) return;
    const apply = (state: ArtworkEditorState) => {
      const draggable = canDrag && !selectIsCanvasSelectOnly(state);
      if (node.draggable() !== draggable) node.draggable(draggable);
    };
    apply(useArtworkEditorStore.getState());
    return useArtworkEditorStore.subscribe(apply);
  }, [nodeRef, canDrag]);
}
