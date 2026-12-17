'use client';

import { memo, useCallback, useMemo } from 'react';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import { createLayerPropsComparator } from '@/components/artwork/editor/layers/shared/createLayerPropsComparator';
import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';
import { useContainFitContentRenderer } from '@/components/artwork/editor/layers/shared/useContainFitContentRenderer';
import { useBakedLayerContent } from '@/hooks/artwork/editor/useBakedLayerContent';
import { moonphaseLayerDefinition } from '../data/definition';
import type { ArtworkMoonphaseLayer } from '../data/schema';
import {
  moonphaseContentCache,
  moonphaseContentKey,
  loadMoonphaseContent,
} from './bakeMoonphaseContent';

const MIN_SIZE = 20;

export default memo(
  function ArtworkMoonphaseCanvasItem({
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
  }: CanvasItemProps<ArtworkMoonphaseLayer>) {
    const cacheKey = useMemo(() => moonphaseContentKey(layer), [layer]);
    const load = useCallback(() => loadMoonphaseContent(layer), [layer]);
    const content = useBakedLayerContent(cacheKey, moonphaseContentCache, load, 'Moonphase');
    const renderContent = useContainFitContentRenderer(content, layer.width, layer.height, zoom);

    return (
      <ArtworkLayerFrame
        layoutId={layoutId}
        layer={layer}
        rasterContent
        lockAspectRatio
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
  createLayerPropsComparator([...moonphaseLayerDefinition.extraComparatorFields]),
);
