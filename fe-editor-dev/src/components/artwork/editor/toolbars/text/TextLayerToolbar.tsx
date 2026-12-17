'use client';

import type React from 'react';
import { memo, useCallback, useRef } from 'react';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { LayerToolbarProps } from '@/components/artwork/editor/layers/layerUI';
import DynamicLayerToolbar from '@/components/artwork/editor/toolbars/shared/DynamicLayerToolbar';
import FloatingToolbarShell from '@/components/artwork/editor/toolbars/shared/FloatingToolbarShell';
import { TOOLBAR_GAP } from '@/hooks/artwork/editor/useFloatingToolbarAnchor';
import { useLayerToolbarActions } from '@/hooks/artwork/editor/useLayerToolbarActions';
import { fitLayerToLayout } from '@/lib/artwork/fitLayerToLayout';
import { RotateCcw, Spline } from 'lucide-react';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import {
  enterEditTransform,
  editableWarpPayloadOf,
  resetTransform,
} from '@/hooks/artwork/editor/warpText/archTransform';
import { resetCircleText } from '@/hooks/artwork/editor/warpText/circleText';
import { useCircleEditTransform } from '@/lib/artwork/warpText/circle/circleEditTransform';

export default memo(function TextLayerToolbar({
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
}: LayerToolbarProps<ArtworkTextLayer>): React.ReactElement | null {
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

  const editablePayload = editableWarpPayloadOf(layer);
  const isCircle = layer.warp.type === 'circle';
  if (shouldHide) return null;
  if (layer.warp.type !== 'none' && !editablePayload && !isCircle) return null;
  if (editablePayload?.mode === 'transform') return null;

  const target = { layoutId: activeLayoutId, layer };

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
        afterSharedLayer={
          editablePayload ? (
            <>
              <ToolbarButton
                icon={Spline}
                label='Edit transform'
                onClick={() => enterEditTransform(target)}
              />
              <ToolbarButton
                icon={RotateCcw}
                label='Reset'
                onClick={() => resetTransform(target)}
              />
            </>
          ) : isCircle ? (
            <>
              <ToolbarButton
                icon={Spline}
                label='Edit transform'
                onClick={() => useCircleEditTransform.getState().enter(layer.id)}
              />
              <ToolbarButton
                icon={RotateCcw}
                label='Reset'
                onClick={() => resetCircleText(activeLayoutId, layer)}
              />
            </>
          ) : undefined
        }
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
