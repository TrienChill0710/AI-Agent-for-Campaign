'use client';

import type React from 'react';
import { LoadMoreSentinel } from '@/components/common/InfiniteScroll';
import type { ChooserAssetType } from '@/hooks/artwork/editor/useLibraryAssetItems';
import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import BuyerPreviewCard, { BuyerPreviewScrollArea } from './BuyerPreviewCard';
import BuyerPreviewLayoutStage from './BuyerPreviewLayoutStage';
import {
  BuyerPreviewColorOption,
  BuyerPreviewImageOption,
  BuyerPreviewOptionGrid,
  BuyerPreviewOptionHint,
  BuyerPreviewOptionSkeleton,
} from './BuyerPreviewOption';
import { useDynamicBuyerPreviewState } from './useDynamicBuyerPreviewState';

export default function DynamicMediaBuyerPreview({
  layout,
  layer,
  assetType,
}: {
  layout: ArtworkLayoutItem;
  layer: ArtworkImageLayer | ArtworkVectorLayer;
  assetType: Exclude<ChooserAssetType, 'color'>;
}): React.ReactElement {
  const {
    sources,
    isLoadingSources,
    activeCollection,
    setActiveCollectionId,
    items,
    isLoadingItems,
    activePickId,
    pickItem,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    color,
    previewLayers,
  } = useDynamicBuyerPreviewState(layout, layer, assetType);

  return (
    <BuyerPreviewCard>
      <BuyerPreviewLayoutStage layout={layout} layers={previewLayers} />

      <BuyerPreviewScrollArea>
        {sources.length === 1 ? null : (
          <BuyerPreviewOptionGrid label='Swatch'>
            {isLoadingSources ? (
              <BuyerPreviewOptionSkeleton />
            ) : sources.length === 0 ? (
              <BuyerPreviewOptionHint text='No collections selected' />
            ) : (
              sources.map((collection) => (
                <BuyerPreviewImageOption
                  key={collection.id}
                  src={
                    collection.thumbnailMedia?.fileUrl ?? collection.previewItems[0]?.fileUrl ?? ''
                  }
                  label={collection.name}
                  isSelected={collection.id === activeCollection?.id}
                  onPress={() => setActiveCollectionId(collection.id)}
                />
              ))
            )}
          </BuyerPreviewOptionGrid>
        )}

        {activeCollection ? (
          <BuyerPreviewOptionGrid label={activeCollection.name}>
            {isLoadingItems ? (
              <BuyerPreviewOptionSkeleton />
            ) : (
              items.map((item) => (
                <BuyerPreviewImageOption
                  key={item.id}
                  src={item.src}
                  label={item.name}
                  isSelected={item.id === activePickId}
                  onPress={() => pickItem(item)}
                />
              ))
            )}
            <LoadMoreSentinel
              className='absolute inset-x-0 bottom-0 h-px'
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              fetchNextPage={fetchNextPage}
              loadingComponent={<BuyerPreviewOptionSkeleton />}
            />
          </BuyerPreviewOptionGrid>
        ) : null}

        {color.enabled && color.colors.length > 0 ? (
          <BuyerPreviewOptionGrid label='Color'>
            {color.colors.map((hex) => (
              <BuyerPreviewColorOption
                key={hex}
                color={hex}
                isSelected={hex === color.pickedColor}
                onPress={() => color.setPickedColor(hex)}
              />
            ))}
          </BuyerPreviewOptionGrid>
        ) : null}
      </BuyerPreviewScrollArea>
    </BuyerPreviewCard>
  );
}
