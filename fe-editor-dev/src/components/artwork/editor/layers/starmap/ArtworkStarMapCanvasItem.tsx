'use client';

import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';
import { memo, useCallback } from 'react';
import { Rect } from 'react-konva';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import { BakedContentShape } from '@/components/artwork/editor/layers/shared/BakedContentShape';
import type { ArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import { useStarMapContent } from './useStarMapContent';

const MIN_STAR_MAP_SIZE = 40;
/**
 * The design's selection frame: its line 5 px outside a 235 px map, so the gap grows with
 * the map; 3 px renders as solid as its 2 px.
 */
const STAR_MAP_FRAME_GAP = 5 / 235;
const STAR_MAP_FRAME_LINE_WIDTH = 3;

type ArtworkStarMapCanvasItemProps = CanvasItemProps<ArtworkStarMapLayer>;

const ArtworkStarMapCanvasItem = memo(function ArtworkStarMapCanvasItem({
  layoutId,
  layer,
  isSelected,
  isMultiSelected = false,
  ancestorRotation = 0,
  onSelect,
  onDragStart,
  onDragStateChange,
  onLayerDragMove,
  onSnapDragMove,
  zoom,
  onContextMenu,
}: ArtworkStarMapCanvasItemProps) {
  const content = useStarMapContent(layer);

  const renderContent = useCallback(
    (bounds: { width: number; height: number }) => (
      <>
        <Rect width={bounds.width} height={bounds.height} fill='rgba(0,0,0,0)' />
        {content && (
          <BakedContentShape content={content} width={bounds.width} height={bounds.height} />
        )}
      </>
    ),
    [content],
  );

  return (
    <ArtworkLayerFrame
      layoutId={layoutId}
      layer={layer}
      isSelected={isSelected}
      isMultiSelected={isMultiSelected}
      ancestorRotation={ancestorRotation}
      minSize={MIN_STAR_MAP_SIZE}
      edgeHandles={false}
      frameGap={STAR_MAP_FRAME_GAP}
      frameLineWidth={STAR_MAP_FRAME_LINE_WIDTH}
      onSelect={onSelect}
      onDragStart={onDragStart}
      onDragStateChange={onDragStateChange}
      onLayerDragMove={onLayerDragMove}
      onSnapDragMove={onSnapDragMove}
      zoom={zoom}
      onContextMenu={onContextMenu}
    >
      {renderContent}
    </ArtworkLayerFrame>
  );
});

ArtworkStarMapCanvasItem.displayName = 'ArtworkStarMapCanvasItem';

export default ArtworkStarMapCanvasItem;
