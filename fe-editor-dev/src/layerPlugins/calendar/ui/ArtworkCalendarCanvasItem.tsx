'use client';

import { memo, useCallback, useMemo } from 'react';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import { createLayerPropsComparator } from '@/components/artwork/editor/layers/shared/createLayerPropsComparator';
import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';
import { useContainFitContentRenderer } from '@/components/artwork/editor/layers/shared/useContainFitContentRenderer';
import { useBakedLayerContent } from '@/hooks/artwork/editor/useBakedLayerContent';
import { calendarLayerDefinition } from '../data/definition';
import type { ArtworkCalendarLayer } from '../data/schema';
import {
  calendarContentCache,
  calendarContentKey,
  loadCalendarContent,
} from './bakeCalendarContent';

const MIN_SIZE = 20;

export default memo(
  function ArtworkCalendarCanvasItem({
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
  }: CanvasItemProps<ArtworkCalendarLayer>) {
    const cacheKey = useMemo(() => calendarContentKey(layer), [layer]);
    const load = useCallback(() => loadCalendarContent(layer), [layer]);
    const content = useBakedLayerContent(cacheKey, calendarContentCache, load, 'Calendar');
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
  createLayerPropsComparator([...calendarLayerDefinition.extraComparatorFields]),
);
