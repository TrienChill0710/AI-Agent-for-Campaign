'use client';

import type React from 'react';
import { memo } from 'react';
import { Copy, Trash } from 'lucide-react';
import type { LayerToolbarProps } from '@/components/artwork/editor/layers/layerUI';
import PluginLayerToolbar from '@/components/artwork/editor/toolbars/shared/PluginLayerToolbar';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import type { ArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/schema';

/**
 * Floating toolbar above a selected Word Cloud (Figma 15268:75531): share · fit · delete ·
 * duplicate · more. The cloud is drawn on a square board, so Fit makes the largest square.
 */
export default memo(function WordcloudLayerToolbar(
  props: LayerToolbarProps<ArtworkWordcloudLayer>,
): React.ReactElement | null {
  return (
    <PluginLayerToolbar {...props} fitAspect={1}>
      <ToolbarButton icon={Trash} danger ariaLabel='Delete' onClick={props.onDelete} />
      <ToolbarButton icon={Copy} ariaLabel='Duplicate' onClick={props.onDuplicate} />
    </PluginLayerToolbar>
  );
});
