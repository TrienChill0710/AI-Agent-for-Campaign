'use client';

import type React from 'react';
import { useCallback, useRef } from 'react';
import { Expand } from 'lucide-react';
import type { LayerToolbarProps } from '@/components/artwork/editor/layers/layerUI';
import FloatingToolbarShell from '@/components/artwork/editor/toolbars/shared/FloatingToolbarShell';
import ObjectMoreMenu from '@/components/artwork/editor/toolbars/shared/ObjectMoreMenu';
import SharedLayerActionButton from '@/components/artwork/editor/toolbars/shared/SharedLayerActionButton';
import ToolbarSurface from '@/components/artwork/editor/toolbars/shared/ToolbarSurface';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import { useLayerToolbarActions } from '@/hooks/artwork/editor/useLayerToolbarActions';
import { fitLayerToLayoutContained } from '@/lib/artwork/fitLayerToLayout';

interface PluginLayerToolbarProps<Layer extends { id: string }> extends LayerToolbarProps<Layer> {
  /** Width / height the content keeps: "Fit to layout" makes the largest such box, centred. */
  fitAspect: number;
  /** The kind's own buttons between Fit and More (delete, duplicate in the kind's order). */
  children: React.ReactNode;
}

/**
 * Floating toolbar of a plugin layer drawn at a fixed aspect (QR code, Word Search, Word Cloud):
 * share · fit · the kind's buttons · more. Hidden while dragging (see ArtworkChromeLayer).
 */
export default function PluginLayerToolbar<Layer extends { id: string }>({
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
  fitAspect,
  children,
}: PluginLayerToolbarProps<Layer>): React.ReactElement | null {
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
    () => fitLayerToLayoutContained(activeLayoutId, layerId, fitAspect),
    [activeLayoutId, layerId, fitAspect],
  );
  if (shouldHide) return null;

  return (
    <FloatingToolbarShell anchor={anchor} toolbarRef={toolbarRef} visible>
      <ToolbarSurface
        className='pointer-events-auto flex h-12 items-center gap-1 px-2'
        onPointerDown={(event) => event.stopPropagation()}
      >
        <SharedLayerActionButton
          isSharedLayer={isSharedLayer ?? false}
          onCreate={onCreateShareLayer}
          onDetach={onDetachShareLayer}
        />
        <ToolbarButton icon={Expand} ariaLabel='Fit to layout' onClick={fitToLayout} />
        {children}
        <ObjectMoreMenu {...moreActions} />
      </ToolbarSurface>
    </FloatingToolbarShell>
  );
}
