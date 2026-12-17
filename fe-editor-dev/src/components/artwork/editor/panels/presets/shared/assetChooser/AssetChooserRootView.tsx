'use client';

import type React from 'react';
import { useMemo } from 'react';
import { Folder, GalleryVerticalEnd, Image as ImageIcon, Palette } from 'lucide-react';
import { LoadMoreSentinel } from '@/components/common/InfiniteScroll';
import PillTabs from '@/components/common/PillTabs';
import AssetChooserEmptyState from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserEmptyState';
import {
  AssetChooserSkeleton,
  SectionTitle,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserCards';
import {
  ChooserCollectionStrip,
  ChooserItemGrid,
  ChooserLibraryGrid,
  ChooserLoadError,
  ChooserNoResult,
  isSwatchChooser,
  type ChooserActions,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserParts';
import {
  CHOOSER_PAGE_SIZE,
  toSearchChoice,
  toStripSections,
  type ChooserCollection,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/chooserChoices';
import { useChooserSearchRejection } from '@/components/artwork/editor/panels/presets/shared/assetChooser/useChooserSearchRejection';
import type { ChooserSearchFilter } from '@/components/artwork/editor/panels/presets/shared/assetChooser/useAssetChooserNavigation';
import { useLibrarySearch } from '@/hooks/artwork/editor/useImagePresetLibraryData';
import { useLibraryCollectionItems } from '@/hooks/artwork/editor/useLibraryAssetItems';
import { useLibraryList } from '@/hooks/library/useLibraryList';
import { useHorizontalDragScroll } from '@/hooks/useHorizontalDragScroll';

export default function AssetChooserRootView({
  keyword,
  filter,
  onFilterChange,
  actions,
}: {
  keyword: string;
  filter: ChooserSearchFilter;
  onFilterChange: (filter: ChooserSearchFilter) => void;
  actions: ChooserActions;
}): React.ReactElement {
  const { config } = actions;
  const isSwatch = isSwatchChooser(config);
  const librariesList = useLibraryList({ type: config.assetType, limit: CHOOSER_PAGE_SIZE });
  const rootSearch = useLibrarySearch(keyword, config.assetType);
  const isSearchRejected = useChooserSearchRejection(rootSearch.error);
  const filterScroll = useHorizontalDragScroll<HTMLDivElement>();

  if (!keyword) {
    return (
      <>
        {librariesList.isLoading ? (
          <AssetChooserSkeleton variant='libraries' />
        ) : librariesList.isError && librariesList.libraries.length === 0 ? (
          <ChooserLoadError onRetry={() => void librariesList.refetch()} />
        ) : librariesList.libraries.length === 0 ? (
          <AssetChooserEmptyState
            className='pt-8'
            text='Create your first library to get started.'
            actionLabel='Go to library'
            href={config.libraryListHref}
          />
        ) : (
          <ChooserLibraryGrid
            libraries={librariesList.libraries}
            className='px-2.5 py-4'
            actions={actions}
          />
        )}
        <LoadMoreSentinel
          className='h-px'
          hasNextPage={librariesList.hasNextPage}
          isFetchingNextPage={librariesList.isFetchingNextPage}
          fetchNextPage={librariesList.fetchNextPage}
          loadingComponent={<AssetChooserSkeleton variant='libraries' rows={2} />}
        />
      </>
    );
  }

  const results = rootSearch.data;
  const showLibraries = filter === 'all' || filter === 'library';
  const showCollections = filter === 'all' || filter === 'collection';
  const showItems = filter === 'all' || filter === 'item';
  const libraryMatches = showLibraries ? (results?.libraries ?? []) : [];
  const collectionMatches = showCollections ? (results?.collections ?? []) : [];
  const itemMatches = showItems
    ? (results?.items ?? [])
        .map((item) => toSearchChoice(item, config.assetType))
        .filter((item) => !isSwatch || item.fill)
    : [];
  const hasResults =
    libraryMatches.length > 0 || collectionMatches.length > 0 || itemMatches.length > 0;
  const showTitles = filter === 'all';

  return (
    <>
      <div
        ref={filterScroll.ref}
        {...filterScroll.handlers}
        className='w-full select-none scrollbar-none overflow-x-auto px-4 pt-5 pb-2.5'
      >
        <PillTabs
          className='w-max [&>button]:shrink-0'
          options={[
            { value: 'all', label: 'All' },
            { value: 'library', label: 'Library' },
            { value: 'collection', label: 'Collection' },
            { value: 'item', label: config.itemTabLabel },
          ]}
          value={filter}
          onChange={(value) => onFilterChange(value as ChooserSearchFilter)}
        />
      </div>
      {isSearchRejected ? (
        <ChooserNoResult />
      ) : rootSearch.isError ? (
        <ChooserLoadError onRetry={() => void rootSearch.refetch()} />
      ) : results && !hasResults ? (
        <ChooserNoResult />
      ) : rootSearch.isLoading || !results ? (
        <AssetChooserSkeleton variant='libraries' />
      ) : (
        <div className='flex w-full flex-col divide-y divide-(--border-neutral-light)'>
          {libraryMatches.length > 0 ? (
            <div className='flex w-full flex-col'>
              {showTitles ? <SectionTitle icon={<Folder size={16} />}>Library</SectionTitle> : null}
              <ChooserLibraryGrid
                libraries={libraryMatches}
                loadedLibraries={librariesList.libraries}
                className={showTitles ? 'px-2 pb-5' : 'px-2 py-4'}
                actions={actions}
              />
            </div>
          ) : null}
          {collectionMatches.length > 0 ? (
            <div className='flex w-full flex-col'>
              {showTitles ? (
                <SectionTitle icon={<GalleryVerticalEnd size={16} />}>Collection</SectionTitle>
              ) : null}
              {collectionMatches.map((item) => (
                <SearchCollectionStrip key={item.id} collection={item} actions={actions} />
              ))}
            </div>
          ) : null}
          {itemMatches.length > 0 ? (
            <div className='flex w-full flex-col'>
              {showTitles ? (
                <SectionTitle icon={isSwatch ? <Palette size={16} /> : <ImageIcon size={16} />}>
                  {config.itemTabLabel}
                </SectionTitle>
              ) : null}
              <ChooserItemGrid items={itemMatches} actions={actions} />
            </div>
          ) : null}
        </div>
      )}
      <div className='h-px' />
    </>
  );
}

function SearchCollectionStrip({
  collection,
  actions,
}: {
  collection: ChooserCollection;
  actions: ChooserActions;
}): React.ReactElement {
  const collectionIds = useMemo(() => [collection.id], [collection.id]);
  const { byCollection } = useLibraryCollectionItems({
    assetType: actions.config.assetType,
    libraryId: collection.libraryId,
    collectionIds,
  });
  const [section] = toStripSections([collection], byCollection);
  return (
    <ChooserCollectionStrip
      section={section}
      libraryId={collection.libraryId}
      className='px-4 pt-2.5 pb-5'
      actions={actions}
    />
  );
}
