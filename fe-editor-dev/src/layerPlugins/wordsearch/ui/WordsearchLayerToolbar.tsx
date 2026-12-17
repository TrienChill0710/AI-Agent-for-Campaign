'use client';

import type React from 'react';
import { memo } from 'react';
import { Copy, Trash } from 'lucide-react';
import type { LayerToolbarProps } from '@/components/artwork/editor/layers/layerUI';
import PluginLayerToolbar from '@/components/artwork/editor/toolbars/shared/PluginLayerToolbar';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import type { ArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/schema';

/**
 * Floating toolbar above a selected Word Search: share · fit · delete · duplicate · more.
 * Fit keeps the grid's aspect (columns / rows).
 */
export default memo(function WordsearchLayerToolbar(
  props: LayerToolbarProps<ArtworkWordsearchLayer>,
): React.ReactElement | null {
  const { columns, rows } = props.layer.wordsearch.grid ?? props.layer.wordsearch;
  return (
    <PluginLayerToolbar {...props} fitAspect={columns / rows}>
      <ToolbarButton icon={Trash} danger ariaLabel='Delete' onClick={props.onDelete} />
      <ToolbarButton icon={Copy} ariaLabel='Duplicate' onClick={props.onDuplicate} />
    </PluginLayerToolbar>
  );
});
