'use client';

import { isNodeHidden, isNodeLocked } from '@makeit-pod/core/artwork/engines/scene/visibility';
import type { LayerToolbarProps } from '@/components/artwork/editor/layers/layerUI';
import type { ObjectMoreMenuActions } from '@/components/artwork/editor/toolbars/shared/ObjectMoreMenu';
import { buildLayerMoreActions } from '@/components/artwork/editor/toolbars/shared/buildLayerMoreActions';
import {
  selectLayerHidden,
  selectLayerLocked,
  useArtworkEditorStore,
} from '@/stores/artworkEditorStore';

type UseLayerToolbarActionsArgs = Pick<
  LayerToolbarProps<{ id: string; locked?: boolean; hidden?: boolean }>,
  | 'layer'
  | 'activeLayoutId'
  | 'primarySelectedLayerId'
  | 'onDelete'
  | 'onCopy'
  | 'onPaste'
  | 'canPaste'
  | 'onDuplicate'
  | 'reorderLayer'
>;

export function useLayerToolbarActions({
  layer,
  activeLayoutId,
  primarySelectedLayerId,
  onDelete,
  onCopy,
  onPaste,
  canPaste,
  onDuplicate,
  reorderLayer,
}: UseLayerToolbarActionsArgs): { shouldHide: boolean; moreActions: ObjectMoreMenuActions } {
  // The toolbar's own layer: the store's primary id can lag an optimistic selection.
  const isStoreLocked = useArtworkEditorStore((s) => selectLayerLocked(s, layer.id));
  const isStoreHidden = useArtworkEditorStore((s) => selectLayerHidden(s, layer.id));
  const isLocked = isStoreLocked || isNodeLocked(layer);
  const isHidden = isStoreHidden || isNodeHidden(layer);

  const moreActions = buildLayerMoreActions({
    onCopy,
    onPaste,
    canPaste,
    onDuplicate,
    onDelete,
    reorderLayer,
    toggleLayerHidden: (layoutId, layerId) =>
      useArtworkEditorStore.getState().toggleLayerHidden(layoutId, layerId),
    toggleLayerLocked: (layoutId, layerId) =>
      useArtworkEditorStore.getState().toggleLayerLocked(layoutId, layerId),
    isHidden,
    isLocked,
    activeLayoutId,
    primarySelectedLayerId,
  });

  return { shouldHide: isHidden, moreActions };
}
