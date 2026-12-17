'use client';

import { memo, useCallback, useMemo } from 'react';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import { createLayerPropsComparator } from '@/components/artwork/editor/layers/shared/createLayerPropsComparator';
import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';
import { useContainFitContentRenderer } from '@/components/artwork/editor/layers/shared/useContainFitContentRenderer';
import { useBakedLayerContent } from '@/hooks/artwork/editor/useBakedLayerContent';
import { qrcodeLayerDefinition } from '@makeit-pod/core/artwork/layers/qrcode/definition';
import type { ArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/schema';
import { loadQrcodeContent, qrcodeContentCache, qrcodeContentKey } from './bakeQrcodeContent';

const MIN_QRCODE_SIZE = 40;

type ArtworkQrcodeCanvasItemProps = CanvasItemProps<ArtworkQrcodeLayer>;

const ArtworkQrcodeCanvasItem = memo(
  function ArtworkQrcodeCanvasItem({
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
    zoom,
    onContextMenu,
  }: ArtworkQrcodeCanvasItemProps) {
    // The content depends on the drawn QR settings only: moving, resizing or rotating the
    // layer never re-bakes (the frame places it, the square is contain-fit in the box), and
    // personalize switches do not change pixels.
    const contentCacheKey = useMemo(() => qrcodeContentKey(layer.qrcode), [layer.qrcode]);
    const load = useCallback(() => loadQrcodeContent(layer), [layer]);
    const content = useBakedLayerContent(contentCacheKey, qrcodeContentCache, load, 'QR code');
    // The baked QR is a `QR_UNIT_SIZE` square: contain-fit draws it as the box's inner square.
    const renderContent = useContainFitContentRenderer(content, layer.width, layer.height, zoom);

    return (
      <ArtworkLayerFrame
        layoutId={layoutId}
        layer={layer}
        rasterContent
        isSelected={isSelected}
        isMultiSelected={isMultiSelected}
        ancestorRotation={ancestorRotation}
        minSize={MIN_QRCODE_SIZE}
        lockAspectRatio
        onSelect={onSelect}
        onDragStart={onDragStart}
        onDragEndSelect={onDragEndSelect}
        onDragStateChange={onDragStateChange}
        onLayerDragMove={onLayerDragMove}
        onSnapDragMove={onSnapDragMove}
        zoom={zoom}
        onContextMenu={onContextMenu}
      >
        {renderContent}
      </ArtworkLayerFrame>
    );
  },
  // The board renderer passes fresh callbacks every render: compare only what is drawn,
  // or every QR code on the board re-renders (and re-caches) on each board-drag frame.
  createLayerPropsComparator([...qrcodeLayerDefinition.extraComparatorFields]),
);

ArtworkQrcodeCanvasItem.displayName = 'ArtworkQrcodeCanvasItem';

export default ArtworkQrcodeCanvasItem;
