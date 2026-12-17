'use client';

import { useRememberedCount } from '@/hooks/assets/useKnownCount';
import { useSkeletonTiming } from '@/hooks/assets/useSkeletonTiming';
import { useDuplicateFeedback } from '@/hooks/assets/useDuplicateFeedback';
import { useState } from 'react';
import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import AssetFolderCard from '@/components/assets/AssetFolderCard';
import AssetFolderSearch from '@/components/assets/AssetFolderSearch';
import AssetSearchResultsGrid from '@/components/assets/AssetSearchResultsGrid';
import { useAssetListSearch } from '@/hooks/assets/useAssetListSearch';
import { useSearchResultsInfo } from '@/components/assets/SearchResultInfoPanel';
import { useSearchResultsSelection } from '@/hooks/assets/useSearchResultsSelection';
import AssetPageFrame, { AssetAddButton } from '@/components/assets/AssetPageFrame';
import EmptyState from '@/components/common/EmptyState';
import AssetSortDropdown from '@/components/assets/AssetSortDropdown';
import NewFolderCard from '@/components/library/NewFolderCard';
import { assetGroupSortOptions, ASSET_DEFAULT_SORT } from '@/constants/assets.constant';
import { useLibraryCardActions } from '@/hooks/assets/useLibraryCardActions';
import { useLibrarySelection } from '@/hooks/assets/useLibrarySelection';
import type { FolderTreeAsset } from '@/interfaces/folderTreeAsset.interface';
import { assetSortQuery } from '@/utils/assetSort.util';
import AssetGrid from '@/components/assets/AssetGrid';
import AssetGridSkeleton from '@/components/assets/AssetGridSkeleton';
import AssetInfiniteScroll from '@/components/assets/AssetInfiniteScroll';

interface AssetLibrariesViewProps {
  asset: FolderTreeAsset;
}

export default function AssetLibrariesView({ asset }: AssetLibrariesViewProps) {
  const copies = useDuplicateFeedback('library');
  const [sortBy, setSortBy] = useState<string>(ASSET_DEFAULT_SORT);
  const [searchQuery, setSearchQuery] = useState('');
  const [isNaming, setIsNaming] = useState(false);

  const { items, isLoading, paging } = asset.useLibraries(assetSortQuery(sortBy));
  const searchMatches = asset.useSearch(searchQuery);
  const listSearch = useAssetListSearch({ type: asset.type }, assetSortQuery(sortBy));
  const resultInfo = useSearchResultsInfo(listSearch, asset.noun);
  const resultSelection = useSearchResultsSelection(listSearch, asset.noun);
  const actions = useLibraryCardActions(asset.type, asset.routes.library);
  const selection = useLibrarySelection(
    actions,
    copies,
    items.map((item) => item.id),
  );

  const grid = (
    <AssetInfiniteScroll {...paging}>
      <AssetGrid columns='card'>
        {isNaming && (
          <NewFolderCard onCancel={() => setIsNaming(false)} onCreate={actions.create} />
        )}

        {items.map((item) => (
          <AssetFolderCard
            key={item.id}
            isBusy={copies.isBusy(item.id)}
            isFlashing={copies.isFlashing(item.id)}
            scrollOnFlash={copies.isFirst(item.id)}
            item={item}
            selection={selection.cardSelection(item.id)}
            onMenuOpenChange={(isOpen) => isOpen && selection.clear()}
            onDuplicate={() => copies.run([item.id], () => actions.duplicate(item.id))}
            onRename={(name) => actions.rename(item.id, name)}
            onDelete={() => actions.remove(item.id, item.name)}
            href={asset.routes.library(item.id)}
          />
        ))}
      </AssetGrid>
    </AssetInfiniteScroll>
  );

  const skeletonTiming = useSkeletonTiming(isLoading);
  const skeletonCount = useRememberedCount(`libraries:${asset.type}`, items.length, isLoading);
  return (
    <AssetPageFrame
      breadcrumbs={[{ label: asset.label, href: asset.routes.libraries }]}
      search={
        <AssetFolderSearch
          type={asset.type}
          placeholder={`Search library, collection, ${asset.noun}...`}
          className='w-60'
          itemNoun={asset.noun}
          itemsTitle={asset.itemsTitle}
          matches={searchMatches}
          onQueryChange={setSearchQuery}
          onSubmit={listSearch.submit}
          folderHref={asset.routes.library}
          collectionHref={asset.routes.collection}
        />
      }
      sort={
        <AssetSortDropdown options={assetGroupSortOptions} value={sortBy} onChange={setSortBy} />
      }
      isActionsDisabled={
        listSearch.keyword ? resultSelection.isSelectionMode : selection.isSelectionMode
      }
      actions={
        listSearch.keyword ? (
          resultInfo.button
        ) : (
          <AssetAddButton onPress={() => setIsNaming(true)} />
        )
      }
      footer={listSearch.keyword ? resultSelection.footer : selection.footer}
      aside={listSearch.keyword ? !resultSelection.isSelectionMode && resultInfo.panel : undefined}
    >
      {listSearch.keyword ? (
        <AssetSearchResultsGrid
          info={resultInfo}
          selection={resultSelection}
          search={listSearch}
          itemNoun={asset.noun}
          fit={asset.fit}
          libraryHref={asset.routes.library}
          collectionHref={asset.routes.collection}
        />
      ) : skeletonTiming.isPending ? (
        skeletonTiming.showSkeleton && <AssetGridSkeleton level='libraries' count={skeletonCount} />
      ) : items.length === 0 && !isNaming ? (
        <EmptyState icon={FolderEmpty} label='No library yet' />
      ) : (
        grid
      )}
    </AssetPageFrame>
  );
}
