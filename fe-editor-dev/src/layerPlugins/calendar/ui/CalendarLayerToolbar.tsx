'use client';

import { Copy, Trash } from 'lucide-react';
import type React from 'react';
import { memo } from 'react';
import type { LayerToolbarProps } from '@/components/artwork/editor/layers/layerUI';
import PluginLayerToolbar from '@/components/artwork/editor/toolbars/shared/PluginLayerToolbar';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import type { ArtworkCalendarLayer } from '../data/schema';

export default memo(function CalendarLayerToolbar(
  props: LayerToolbarProps<ArtworkCalendarLayer>,
): React.ReactElement | null {
  return (
    <PluginLayerToolbar {...props} fitAspect={props.layer.width / props.layer.height}>
      <ToolbarButton icon={Copy} ariaLabel='Duplicate' onClick={props.onDuplicate} />
      <ToolbarButton icon={Trash} danger ariaLabel='Delete' onClick={props.onDelete} />
    </PluginLayerToolbar>
  );
});
