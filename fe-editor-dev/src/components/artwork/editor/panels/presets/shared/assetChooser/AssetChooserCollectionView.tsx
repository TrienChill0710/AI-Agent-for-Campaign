'use client';

import type React from 'react';
import { LoadMoreSentinel } from '@/components/common/InfiniteScroll';
import AssetChooserEmptyState from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserEmptyState';
import {
  AssetChooserSkeleton,
  BackRow,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserCards';
import {
  ChooserItemGrid,
  ChooserLoadError,
  ChooserNoResult,
  isSwatchChooser,
  type ChooserActions,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserParts';
import { useChooserSearchRejection } from '@/components/artwork/editor/panels/presets/shared/assetChooser/useChooserSearchRejection';
import type { NamedRef } from '@makeit-pod/core/personalization/library';
import {
  useCollectionChoiceList,
  useCollectionChoiceSearch,
  type LibraryAssetChoice,
} from '@/hooks/artwork/editor/useLibraryAssetItems';

export default function AssetChooserCollectionView({
  library,
  libraryName,
  collection,
  keyword,
  onBack,
  actions,
}: {
  library: NamedRef;
  libraryName: string;
  collection: NamedRef;
  keyword: string;
  onBack: () => void;
  actions: ChooserActions;
}): React.ReactElement {
  const { config } = actions;
  const isSearching = keyword.length > 0;
  const itemsSkeleton = isSwatchChooser(config) ? 'swatches' : 'items';
  const itemList = useCollectionChoiceList({
    assetType: config.assetType,
    libraryId: isSearching ? null : library.id,
    collectionId: isSearching ? null : collection.id,
  });
  const itemSearch = useCollectionChoiceSearch({
    assetType: config.assetType,
    libraryId: library.id,
    collectionId: collection.id,
    text: keyword,
  });
  const isSearchRejected = useChooserSearchRejection(itemSearch.error);

  const withCollection = (items: LibraryAssetChoice[]) =>
    items.map((item) => ({
      ...item,
      libraryId: library.id,
      collectionId: collection.id,
      collectionName: collection.name,
    }));

  const renderSearch = () => {
    if (itemSearch.isLoading) return <AssetChooserSkeleton variant={itemsSkeleton} />;
    if (isSearchRejected) return <ChooserNoResult />;
    if (itemSearch.isError) return <ChooserLoadError onRetry={() => void itemSearch.refetch()} />;
    if (itemSearch.items.length === 0) return <ChooserNoResult />;
    return <ChooserItemGrid items={withCollection(itemSearch.items)} actions={actions} />;
  };

  const renderBrowse = () => {
    if (itemList.isLoading) return <AssetChooserSkeleton variant={itemsSkeleton} />;
    if (itemList.isError && itemList.items.length === 0)
      return <ChooserLoadError onRetry={() => void itemList.refetch()} />;
    if (itemList.items.length === 0) {
      return (
        <AssetChooserEmptyState
          className='pt-3'
          text={config.emptyCollectionText}
          actionLabel='Go to library'
          href={config.collectionHref(library.id, collection.id)}
        />
      );
    }
    return <ChooserItemGrid items={withCollection(itemList.items)} actions={actions} />;
  };

  return (
    <>
      <BackRow
        title={libraryName ? `${libraryName} / ${collection.name}` : collection.name}
        onBack={onBack}
      />
      {isSearching ? renderSearch() : renderBrowse()}
      <LoadMoreSentinel
        className='h-px'
        hasNextPage={!isSearching && itemList.hasNextPage}
        isFetchingNextPage={!isSearching && itemList.isFetchingNextPage}
        fetchNextPage={itemList.fetchNextPage}
        loadingComponent={<AssetChooserSkeleton variant={itemsSkeleton} rows={2} />}
      />
    </>
  );
}
