'use client';

import { useRememberedCount } from '@/hooks/assets/useKnownCount';
import { useSkeletonTiming } from '@/hooks/assets/useSkeletonTiming';
import { useDuplicateFeedback } from '@/hooks/assets/useDuplicateFeedback';
import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import AssetFolderCard from '@/components/assets/AssetFolderCard';
import AssetPageFrame, { AssetAddButton } from '@/components/assets/AssetPageFrame';
import PaletteSearch from '@/components/color/PaletteSearch';
import EmptyState from '@/components/common/EmptyState';
import AssetSortDropdown from '@/components/assets/AssetSortDropdown';
import NewFolderCard from '@/components/library/NewFolderCard';
import { assetGroupSortOptions } from '@/constants/assets.constant';
import { routesConstant } from '@/constants/router.constant';
import { useColorLibraries } from '@/views/color/useColorLibraries';
import { useLibrarySelection } from '@/hooks/assets/useLibrarySelection';
import AssetGrid from '@/components/assets/AssetGrid';
import AssetGridSkeleton from '@/components/assets/AssetGridSkeleton';
import AssetInfiniteScroll from '@/components/assets/AssetInfiniteScroll';
import AssetSearchResultsGrid from '@/components/assets/AssetSearchResultsGrid';
import { useSearchResultsInfo } from '@/components/assets/SearchResultInfoPanel';
import { useAssetListSearch } from '@/hooks/assets/useAssetListSearch';
import { useSearchResultsSelection } from '@/hooks/assets/useSearchResultsSelection';
import { assetSortQuery } from '@/utils/assetSort.util';

export default function ColorView() {
  const copies = useDuplicateFeedback('library');
  const color = useColorLibraries();
  const listSearch = useAssetListSearch({ type: 'color' }, assetSortQuery(color.sortBy));
  const resultInfo = useSearchResultsInfo(listSearch, 'color');
  const resultSelection = useSearchResultsSelection(listSearch, 'color');
  const selection = useLibrarySelection(
    color.actions,
    copies,
    color.items.map((item) => item.id),
  );

  const grid = (
    <AssetInfiniteScroll {...color.paging}>
      <AssetGrid columns='card'>
        {color.isNaming && (
          <NewFolderCard onCancel={color.cancelNaming} onCreate={color.createLibrary} />
        )}

        {color.items.map((item) => (
          <AssetFolderCard
            key={item.id}
            isBusy={copies.isBusy(item.id)}
            isFlashing={copies.isFlashing(item.id)}
            scrollOnFlash={copies.isFirst(item.id)}
            item={item}
            selection={selection.cardSelection(item.id)}
            onMenuOpenChange={(isOpen) => isOpen && selection.clear()}
            onDuplicate={() => copies.run([item.id], () => color.actions.duplicate(item.id))}
            onRename={(name) => color.actions.rename(item.id, name)}
            onDelete={() => color.actions.remove(item.id, item.name)}
            href={routesConstant.colorDetail(item.id)}
          />
        ))}
      </AssetGrid>
    </AssetInfiniteScroll>
  );

  const skeletonTiming = useSkeletonTiming(color.isLoading);
  const skeletonCount = useRememberedCount('libraries:color', color.items.length, color.isLoading);
  return (
    <AssetPageFrame
      breadcrumbs={[{ label: 'Color', href: routesConstant.color }]}
      search={
        <PaletteSearch
          placeholder='Search library, collection...'
          className='w-60'
          matches={color.searchMatches}
          onQueryChange={color.setSearch}
          onSubmit={listSearch.submit}
        />
      }
      sort={
        <AssetSortDropdown
          options={assetGroupSortOptions}
          value={color.sortBy}
          onChange={color.setSortBy}
        />
      }
      isActionsDisabled={
        listSearch.keyword ? resultSelection.isSelectionMode : selection.isSelectionMode
      }
      actions={
        listSearch.keyword ? resultInfo.button : <AssetAddButton onPress={color.startNaming} />
      }
      footer={listSearch.keyword ? resultSelection.footer : selection.footer}
      aside={listSearch.keyword ? resultInfo.panel : undefined}
    >
      {listSearch.keyword ? (
        <AssetSearchResultsGrid
          info={resultInfo}
          selection={resultSelection}
          search={listSearch}
          itemNoun='color'
          fit='cover'
          libraryHref={routesConstant.colorDetail}
          collectionHref={routesConstant.paletteDetail}
        />
      ) : skeletonTiming.isPending ? (
        skeletonTiming.showSkeleton && <AssetGridSkeleton level='libraries' count={skeletonCount} />
      ) : color.items.length === 0 && !color.isNaming ? (
        <EmptyState icon={FolderEmpty} label='No library yet' />
      ) : (
        grid
      )}
    </AssetPageFrame>
  );
}
