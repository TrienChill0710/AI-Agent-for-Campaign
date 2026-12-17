'use client';

import type React from 'react';
import { memo, useCallback, useRef } from 'react';
import type { ArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import type { LayerToolbarProps } from '@/components/artwork/editor/layers/layerUI';
import DynamicLayerToolbar from '@/components/artwork/editor/toolbars/shared/DynamicLayerToolbar';
import FloatingToolbarShell from '@/components/artwork/editor/toolbars/shared/FloatingToolbarShell';
import { TOOLBAR_GAP } from '@/hooks/artwork/editor/useFloatingToolbarAnchor';
import { useLayerToolbarActions } from '@/hooks/artwork/editor/useLayerToolbarActions';
import { fitLayerToLayout } from '@/lib/artwork/fitLayerToLayout';

export default memo(function StarMapLayerToolbar({
  layer,
  activeLayoutId,
  primarySelectedLayerId,
  anchor,
  onDelete,
  onCopy,
  onPaste,
  canPaste,
  onDuplicate,
  reorderLayer,
  isSharedLayer,
  onCreateShareLayer,
  onDetachShareLayer,
  selectionBounds,
}: LayerToolbarProps<ArtworkStarMapLayer>): React.ReactElement | null {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const { shouldHide, moreActions } = useLayerToolbarActions({
    layer,
    activeLayoutId,
    primarySelectedLayerId,
    onDelete,
    onCopy,
    onPaste,
    canPaste,
    onDuplicate,
    reorderLayer,
  });

  const layerId = layer.id;
  const fitToLayout = useCallback(
    () => fitLayerToLayout(activeLayoutId, layerId),
    [activeLayoutId, layerId],
  );

  if (shouldHide) return null;

  return (
    <FloatingToolbarShell
      anchor={anchor}
      toolbarRef={toolbarRef}
      visible
      selectionBounds={selectionBounds}
      flipGapScreen={TOOLBAR_GAP}
    >
      <DynamicLayerToolbar
        hasCustomImage={false}
        isSharedLayer={isSharedLayer}
        onCreateShareLayer={onCreateShareLayer}
        onDetachShareLayer={onDetachShareLayer}
        onFitToLayout={fitToLayout}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
        moreActions={moreActions}
      />
    </FloatingToolbarShell>
  );
});
