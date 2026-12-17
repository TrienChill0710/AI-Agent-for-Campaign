'use client';

import type React from 'react';
import { memo } from 'react';
import { Copy, Trash } from 'lucide-react';
import type { LayerToolbarProps } from '@/components/artwork/editor/layers/layerUI';
import PluginLayerToolbar from '@/components/artwork/editor/toolbars/shared/PluginLayerToolbar';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import type { ArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/schema';

/**
 * Floating toolbar above a selected QR code (design: share · fit · duplicate · delete · more).
 * A QR code must stay square: Fit makes the largest square in the layout, centred.
 */
export default memo(function QrcodeLayerToolbar(
  props: LayerToolbarProps<ArtworkQrcodeLayer>,
): React.ReactElement | null {
  return (
    <PluginLayerToolbar {...props} fitAspect={1}>
      <ToolbarButton icon={Copy} ariaLabel='Duplicate' onClick={props.onDuplicate} />
      <ToolbarButton icon={Trash} danger ariaLabel='Delete' onClick={props.onDelete} />
    </PluginLayerToolbar>
  );
});
