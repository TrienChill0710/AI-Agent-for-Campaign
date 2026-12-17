'use client';

import { useRememberedCount } from '@/hooks/assets/useKnownCount';
import { useSkeletonTiming } from '@/hooks/assets/useSkeletonTiming';
import { useDuplicateFeedback } from '@/hooks/assets/useDuplicateFeedback';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import AssetFolderCard from '@/components/assets/AssetFolderCard';
import AssetPageFrame, { AssetAddButton } from '@/components/assets/AssetPageFrame';
import AssetSortDropdown from '@/components/assets/AssetSortDropdown';
import EmptyState from '@/components/common/EmptyState';
import AssetInfiniteScroll from '@/components/assets/AssetInfiniteScroll';
import AssetSearchResultsGrid from '@/components/assets/AssetSearchResultsGrid';
import { useAssetListSearch } from '@/hooks/assets/useAssetListSearch';
import { useSearchResultsInfo } from '@/components/assets/SearchResultInfoPanel';
import { useSearchResultsSelection } from '@/hooks/assets/useSearchResultsSelection';
import LibrarySearch from '@/components/library/LibrarySearch';
import NewFolderCard from '@/components/library/NewFolderCard';
import {
  CLIPART_DEFAULT_SORT,
  clipartSortOptions,
  assetPageLimit,
  LIBRARY_NAME_MAX_LENGTH,
} from '@/constants/assets.constant';
import { routesConstant } from '@/constants/router.constant';
import { useLibraryCardActions } from '@/hooks/assets/useLibraryCardActions';
import { useLibrarySelection } from '@/hooks/assets/useLibrarySelection';
import { useLibraryList } from '@/hooks/library/useLibraryList';
import { assetSortQuery } from '@/utils/assetSort.util';
import { mediaUrls } from '@/utils/libraryAsset.util';
import AssetGrid from '@/components/assets/AssetGrid';
import AssetGridSkeleton from '@/components/assets/AssetGridSkeleton';
import { withCount } from '@/utils/assetSearch.util';

export default function ClipartLibraryView() {
  const copies = useDuplicateFeedback('library');
  const router = useRouter();
  const [sortBy, setSortBy] = useState<string>(CLIPART_DEFAULT_SORT);
  const listSearch = useAssetListSearch({ type: 'clipart' }, assetSortQuery(sortBy));
  const resultInfo = useSearchResultsInfo(listSearch, 'clipart');
  const resultSelection = useSearchResultsSelection(listSearch, 'clipart');
  const [isNaming, setIsNaming] = useState(false);

  const { libraries, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useLibraryList({
    type: 'clipart',
    limit: assetPageLimit,
    ...assetSortQuery(sortBy),
  });
  const actions = useLibraryCardActions('clipart', routesConstant.libraryDetail);
  const selection = useLibrarySelection(
    actions,
    copies,
    libraries.map((library) => library.id),
  );

  const skeletonTiming = useSkeletonTiming(isLoading);
  const skeletonCount = useRememberedCount('libraries:clipart', libraries.length, isLoading);
  return (
    <AssetPageFrame
      scrollClassName='px-3'
      breadcrumbs={[{ label: 'Clipart', href: routesConstant.clipartLibrary }]}
      search={
        <LibrarySearch
          placeholder='Search library, collection, clipart...'
          onSubmit={listSearch.submit}
          className='w-60'
          onSelect={(type, id, match) => {
            if (type === 'library') router.push(routesConstant.libraryDetail(id));
            if (type === 'collection' && match.libraryId) {
              router.push(routesConstant.libraryDetail(match.libraryId));
            }
            if (type === 'clipart' && match.libraryId && match.collectionId) {
              router.push(routesConstant.collectionDetail(match.libraryId, match.collectionId));
            }
          }}
        />
      }
      sort={<AssetSortDropdown options={clipartSortOptions} value={sortBy} onChange={setSortBy} />}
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
          itemNoun='clipart'
          libraryHref={routesConstant.libraryDetail}
          collectionHref={routesConstant.collectionDetail}
        />
      ) : skeletonTiming.isPending ? (
        skeletonTiming.showSkeleton && <AssetGridSkeleton level='libraries' count={skeletonCount} />
      ) : libraries.length === 0 && !isNaming ? (
        <EmptyState icon={FolderEmpty} label='No library yet' />
      ) : (
        <AssetInfiniteScroll
          hasNextPage={hasNextPage ?? false}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={fetchNextPage}
        >
          <AssetGrid columns='card'>
            {isNaming && (
              <NewFolderCard
                maxLength={LIBRARY_NAME_MAX_LENGTH}
                onCancel={() => setIsNaming(false)}
                onCreate={actions.create}
              />
            )}

            {libraries.map((library) => (
              <AssetFolderCard
                key={library.id}
                isBusy={copies.isBusy(library.id)}
                isFlashing={copies.isFlashing(library.id)}
                scrollOnFlash={copies.isFirst(library.id)}
                item={{
                  id: library.id,
                  name: library.name,
                  countLabel: withCount(library.collectionsCount, 'collection'),
                  previews: mediaUrls(library.previewItems),
                }}
                href={routesConstant.libraryDetail(library.id)}
                selection={selection.cardSelection(library.id)}
                onMenuOpenChange={(isOpen) => isOpen && selection.clear()}
                nameMaxLength={LIBRARY_NAME_MAX_LENGTH}
                onDuplicate={() => copies.run([library.id], () => actions.duplicate(library.id))}
                onRename={(name) => actions.rename(library.id, name)}
                onDelete={() => actions.remove(library.id, library.name)}
              />
            ))}
          </AssetGrid>
        </AssetInfiniteScroll>
      )}
    </AssetPageFrame>
  );
}
