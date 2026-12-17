'use client';

import type React from 'react';
import { useMemo } from 'react';
import { LoadMoreSentinel } from '@/components/common/InfiniteScroll';
import AssetChooserEmptyState from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserEmptyState';
import {
  AssetChooserSkeleton,
  BackRow,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserCards';
import {
  ChooserCollectionStrip,
  ChooserLoadError,
  ChooserNoResult,
  type ChooserActions,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserParts';
import type { NamedRef } from '@makeit-pod/core/personalization/library';
import {
  CHOOSER_PAGE_SIZE,
  groupItemsByCollection,
  hasStripItems,
  toStripSections,
  type CollectionSection,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/chooserChoices';
import { useChooserSearchRejection } from '@/components/artwork/editor/panels/presets/shared/assetChooser/useChooserSearchRejection';
import { useCollectionList } from '@/hooks/collection/useCollectionList';
import { useCollectionSearch } from '@/hooks/collection/useCollectionSearch';
import { useLibraryCollectionItems } from '@/hooks/artwork/editor/useLibraryAssetItems';

export default function AssetChooserLibraryView({
  library,
  libraryName,
  keyword,
  onBack,
  actions,
}: {
  library: NamedRef;
  libraryName: string;
  keyword: string;
  onBack: () => void;
  actions: ChooserActions;
}): React.ReactElement {
  const { config } = actions;
  const isSearching = keyword.length > 0;
  const collectionsList = useCollectionList({
    libraryId: library.id,
    limit: CHOOSER_PAGE_SIZE,
    enabled: !isSearching,
  });
  const librarySearch = useCollectionSearch(library.id, keyword);
  const isSearchRejected = useChooserSearchRejection(librarySearch.error);
  const matchedCollections = librarySearch.matches.collections;
  const matchedItems = librarySearch.matches.items;
  const stripCollectionIds = useMemo(
    () => (isSearching ? matchedCollections : collectionsList.collections).map((item) => item.id),
    [isSearching, matchedCollections, collectionsList.collections],
  );
  const collectionItems = useLibraryCollectionItems({
    assetType: config.assetType,
    libraryId: library.id,
    collectionIds: stripCollectionIds,
  });

  const renderStrips = (sections: CollectionSection[]) =>
    sections.map((section) => (
      <ChooserCollectionStrip
        key={section.id}
        section={section}
        libraryId={library.id}
        className='p-4'
        actions={actions}
      />
    ));

  const renderSearch = () => {
    if (librarySearch.isLoading)
      return <AssetChooserSkeleton variant='strips' rows={3} itemStyle={config.itemStyle} />;
    if (isSearchRejected) return <ChooserNoResult />;
    if (librarySearch.isError)
      return <ChooserLoadError onRetry={() => void librarySearch.refetch()} />;
    const fullMatchIds = new Set(matchedCollections.map((item) => item.id));
    const sections = [
      ...toStripSections(matchedCollections, collectionItems.byCollection).filter(hasStripItems),
      ...groupItemsByCollection(
        matchedItems.filter((item) => !fullMatchIds.has(item.collectionId)),
        config.assetType,
      ),
    ];
    if (sections.length === 0 && collectionItems.isError)
      return <ChooserLoadError onRetry={collectionItems.refetch} />;
    if (sections.length === 0) return <ChooserNoResult />;
    return renderStrips(sections);
  };

  const renderBrowse = () => {
    if (collectionsList.isLoading)
      return <AssetChooserSkeleton variant='strips' rows={3} itemStyle={config.itemStyle} />;
    if (collectionsList.isError && collectionsList.collections.length === 0)
      return <ChooserLoadError onRetry={() => void collectionsList.refetch()} />;
    if (collectionsList.collections.length === 0) {
      return (
        <AssetChooserEmptyState
          className='pt-3'
          text='No collection in this library yet'
          actionLabel='Go to library'
          href={config.libraryHref(library.id)}
        />
      );
    }
    const sections = toStripSections(
      collectionsList.collections,
      collectionItems.byCollection,
    ).filter((section) => !section.isError || section.items.length > 0);
    if (sections.length === 0 && collectionItems.isError)
      return <ChooserLoadError onRetry={collectionItems.refetch} />;
    return renderStrips(sections);
  };

  return (
    <>
      <BackRow title={libraryName} onBack={onBack} />
      {isSearching ? renderSearch() : renderBrowse()}
      <LoadMoreSentinel
        className='h-px'
        hasNextPage={!isSearching && collectionsList.hasNextPage}
        isFetchingNextPage={!isSearching && collectionsList.isFetchingNextPage}
        fetchNextPage={collectionsList.fetchNextPage}
        loadingComponent={
          <AssetChooserSkeleton variant='strips' rows={2} itemStyle={config.itemStyle} />
        }
      />
    </>
  );
}
