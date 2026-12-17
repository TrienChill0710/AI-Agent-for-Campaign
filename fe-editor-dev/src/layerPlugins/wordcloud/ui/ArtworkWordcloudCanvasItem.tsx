'use client';

import { memo, useCallback, useMemo } from 'react';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import { createLayerPropsComparator } from '@/components/artwork/editor/layers/shared/createLayerPropsComparator';
import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';
import { useContainFitContentRenderer } from '@/components/artwork/editor/layers/shared/useContainFitContentRenderer';
import { useBakedLayerContent } from '@/hooks/artwork/editor/useBakedLayerContent';
import { wordcloudLayerDefinition } from '@makeit-pod/core/artwork/layers/wordcloud/definition';
import {
  type ArtworkWordcloudLayer,
  WORDCLOUD_LABEL,
} from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import {
  loadWordcloudContent,
  wordcloudContentCache,
  wordcloudContentKey,
} from './bakeWordcloudContent';
import { useWordcloudSnapshotSync } from './useWordcloudSnapshotSync';

const MIN_SIZE = 40;

export default memo(
  function ArtworkWordcloudCanvasItem({
    layoutId,
    layer,
    isSelected,
    isMultiSelected = false,
    ancestorRotation = 0,
    onSelect,
    onDragStart,
    onDragEndSelect,
    onDragStateChange,
    onLayerDragMove,
    onSnapDragMove,
    onContextMenu,
    zoom,
  }: CanvasItemProps<ArtworkWordcloudLayer>) {
    // Only the drawn settings key the bake: moving, resizing or rotating never re-bakes.
    const cacheKey = useMemo(() => wordcloudContentKey(layer.wordcloud), [layer.wordcloud]);
    const load = useCallback(() => loadWordcloudContent(layer), [layer]);
    const content = useBakedLayerContent(cacheKey, wordcloudContentCache, load, WORDCLOUD_LABEL);
    const renderContent = useContainFitContentRenderer(content, layer.width, layer.height, zoom);
    // Saves what is drawn (layout + paint) on the layer, so reloads and prints never redraw it.
    useWordcloudSnapshotSync(layoutId, layer);

    return (
      <ArtworkLayerFrame
        layoutId={layoutId}
        layer={layer}
        rasterContent
        isSelected={isSelected}
        isMultiSelected={isMultiSelected}
        ancestorRotation={ancestorRotation}
        minSize={MIN_SIZE}
        onSelect={onSelect}
        onDragStart={onDragStart}
        onDragEndSelect={onDragEndSelect}
        onDragStateChange={onDragStateChange}
        onLayerDragMove={onLayerDragMove}
        onSnapDragMove={onSnapDragMove}
        onContextMenu={onContextMenu}
        zoom={zoom}
      >
        {renderContent}
      </ArtworkLayerFrame>
    );
  },
  createLayerPropsComparator([...wordcloudLayerDefinition.extraComparatorFields]),
);
