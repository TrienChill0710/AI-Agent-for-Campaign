'use client';

import type React from 'react';
import { useCallback, useMemo } from 'react';
import CreateObjectToolbar from '@/components/artwork/editor/toolbars/object/CreateObjectToolbar';
import { buildLayerMoreActions } from '@/components/artwork/editor/toolbars/shared/buildLayerMoreActions';
import FloatingToolbarShell from '@/components/artwork/editor/toolbars/shared/FloatingToolbarShell';
import { useFloatingToolbarAnchor } from '@/hooks/artwork/editor/useFloatingToolbarAnchor';
import { isSelectableArtworkLayer, isShareableArtworkLayer } from '@/lib/artwork/layerSet';
import { isSharedLayer } from '@makeit-pod/core/artwork/model/sharedLayer';
import type { RotatedRect } from '@makeit-pod/core/shared/geometry/bounds';
import { findNode } from '@makeit-pod/core/artwork/engines/scene/tree';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { isNodeHidden } from '@makeit-pod/core/artwork/engines/scene/visibility';

export interface ObjectSelectionToolbarProps {
  selectionBounds: RotatedRect;
  rotation: number;
  isObjectSelection: boolean;
  canGroupSelection: boolean;
  canUngroupSelection: boolean;
  createFromSelection: (name: string) => Promise<boolean>;
  groupSelection: () => void;
  ungroupSelection: () => void;
  handleDuplicateSelectedLayer: () => void;
  handleCopySelectedLayer: () => void;
  handlePasteSelectedLayer: () => void;
  canPasteLayer: boolean;
  handleDeleteSelectedLayer: () => void;
  handleShareLayers: (layerIds: readonly string[]) => void;
  handleDetachLayers: (layerIds: readonly string[]) => void;
  reorderLayer: Parameters<typeof buildLayerMoreActions>[0]['reorderLayer'];
  activeLayoutId: string;
  selectedLayerIds: string[];
  primarySelectedLayerId: string | null;
  toolbarRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Floating toolbar shown above a selected OBJECT/group layer (or a plain multi-layer
 * selection eligible for grouping). Hides the "Create object" action for an already
 * created single object (Figma A3: [Group disabled][Duplicate][⋮] only).
 */
export default function ObjectSelectionToolbar({
  selectionBounds,
  rotation,
  isObjectSelection,
  canGroupSelection,
  canUngroupSelection,
  createFromSelection,
  groupSelection,
  ungroupSelection,
  handleDuplicateSelectedLayer,
  handleCopySelectedLayer,
  handlePasteSelectedLayer,
  canPasteLayer,
  handleDeleteSelectedLayer,
  handleShareLayers,
  handleDetachLayers,
  reorderLayer,
  activeLayoutId,
  selectedLayerIds,
  primarySelectedLayerId,
  toolbarRef,
}: ObjectSelectionToolbarProps): React.ReactElement | null {
  const toggleLayerHidden = useArtworkEditorStore((s) => s.toggleLayerHidden);
  const toggleLayerLocked = useArtworkEditorStore((s) => s.toggleLayerLocked);
  // Current hide/lock flags so the shared ⋮ menu labels (Hide/Show, Lock/Unlock) match the layer.
  const selectedLayer = useArtworkEditorStore((s) => {
    if (!primarySelectedLayerId) return null;
    const layout = s.layoutItems.find((item) => item.id === activeLayoutId);
    return findNode(
      (layout?.layers ?? []).filter(isSelectableArtworkLayer),
      primarySelectedLayerId,
    ) as { hidden?: boolean; locked?: boolean } | null;
  });
  const isHidden = isNodeHidden(selectedLayer);
  const isLocked = Boolean(selectedLayer?.locked);

  const sharedLayerAction = useArtworkEditorStore((s) => {
    if (selectedLayerIds.length < 2) return null;
    const layout = s.layoutItems.find((item) => item.id === activeLayoutId);
    const rootLayers = (layout?.layers ?? []).filter(isSelectableArtworkLayer);
    const selected = new Set(selectedLayerIds);
    const layers = rootLayers.filter((layer) => selected.has(layer.id));
    if (layers.length !== selectedLayerIds.length) return null;
    if (!layers.every(isShareableArtworkLayer)) return null;
    return layers.every(isSharedLayer) ? 'detach' : 'create';
  });
  const onShareSelection = useCallback(
    () => handleShareLayers(selectedLayerIds),
    [handleShareLayers, selectedLayerIds],
  );
  const onDetachSelection = useCallback(
    () => handleDetachLayers(selectedLayerIds),
    [handleDetachLayers, selectedLayerIds],
  );

  const anchor = useFloatingToolbarAnchor({
    x: selectionBounds.x,
    y: selectionBounds.y,
    width: selectionBounds.width,
    height: selectionBounds.height,
    rotation,
  });

  const moreActions = useMemo(
    () =>
      buildLayerMoreActions({
        onCopy: handleCopySelectedLayer,
        onPaste: handlePasteSelectedLayer,
        canPaste: canPasteLayer,
        onDuplicate: handleDuplicateSelectedLayer,
        onDelete: handleDeleteSelectedLayer,
        reorderLayer,
        toggleLayerHidden,
        toggleLayerLocked,
        isHidden,
        isLocked,
        activeLayoutId,
        primarySelectedLayerId,
      }),
    [
      activeLayoutId,
      canPasteLayer,
      handleCopySelectedLayer,
      handleDeleteSelectedLayer,
      handleDuplicateSelectedLayer,
      handlePasteSelectedLayer,
      isHidden,
      isLocked,
      primarySelectedLayerId,
      reorderLayer,
      toggleLayerHidden,
      toggleLayerLocked,
    ],
  );

  if (!anchor) return null;

  return (
    <FloatingToolbarShell anchor={anchor} toolbarRef={toolbarRef} visible>
      <CreateObjectToolbar
        showCreate={!isObjectSelection}
        canGroup={canGroupSelection || canUngroupSelection}
        groupLabel={canUngroupSelection ? 'Ungroup' : 'Group'}
        onCreate={createFromSelection}
        onGroup={canUngroupSelection ? ungroupSelection : groupSelection}
        onDuplicate={handleDuplicateSelectedLayer}
        moreActions={moreActions}
        sharedLayerAction={sharedLayerAction}
        onShareLayers={onShareSelection}
        onDetachLayers={onDetachSelection}
      />
    </FloatingToolbarShell>
  );
}
