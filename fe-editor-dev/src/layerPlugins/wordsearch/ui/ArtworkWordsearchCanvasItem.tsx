'use client';

import { memo, useCallback, useMemo } from 'react';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import { createLayerPropsComparator } from '@/components/artwork/editor/layers/shared/createLayerPropsComparator';
import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';
import { useContainFitContentRenderer } from '@/components/artwork/editor/layers/shared/useContainFitContentRenderer';
import { useBakedLayerContent } from '@/hooks/artwork/editor/useBakedLayerContent';
import { wordsearchLayerDefinition } from '@makeit-pod/core/artwork/layers/wordsearch/definition';
import type { ArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/schema';
import {
  loadWordsearchContent,
  wordsearchContentCache,
  wordsearchContentKey,
} from './bakeWordsearchContent';

const MIN_SIZE = 40;

export default memo(
  function ArtworkWordsearchCanvasItem({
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
  }: CanvasItemProps<ArtworkWordsearchLayer>) {
    // Only the drawn settings key the bake: moving, resizing or rotating never re-bakes.
    const cacheKey = useMemo(() => wordsearchContentKey(layer.wordsearch), [layer.wordsearch]);
    const load = useCallback(() => loadWordsearchContent(layer), [layer]);
    const content = useBakedLayerContent(cacheKey, wordsearchContentCache, load, 'Word Search');
    const renderContent = useContainFitContentRenderer(content, layer.width, layer.height, zoom);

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
  createLayerPropsComparator([...wordsearchLayerDefinition.extraComparatorFields]),
);
