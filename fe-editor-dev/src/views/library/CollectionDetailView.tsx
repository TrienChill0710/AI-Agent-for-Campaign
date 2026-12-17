'use client';

import { useCollectionFileDrop } from '@/hooks/assets/useCollectionFileDrop';
import { useSkeletonTiming } from '@/hooks/assets/useSkeletonTiming';
import { useCloseOnSelection } from '@/hooks/assets/useCloseOnSelection';
import { useMemo } from 'react';
import { PanelRightOpen } from 'lucide-react';
import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import AssetGridSkeleton from '@/components/assets/AssetGridSkeleton';
import { useItemsCount } from '@/hooks/assets/useKnownCount';
import AssetPageFrame, {
  AssetAddButton,
  AssetToolbarButton,
} from '@/components/assets/AssetPageFrame';
import { MoveTargetsProvider } from '@/components/library/MoveTargetsContext';
import { AssetPageNotFound } from '@/components/assets/AssetPageState';
import AssetSelectionFooter from '@/components/assets/AssetSelectionFooter';
import AssetSearchResultsGrid from '@/components/assets/AssetSearchResultsGrid';
import { useAssetListSearch } from '@/hooks/assets/useAssetListSearch';
import { assetSortQuery } from '@/utils/assetSort.util';
import { useSearchResultsInfo } from '@/components/assets/SearchResultInfoPanel';
import { useSearchResultsSelection } from '@/hooks/assets/useSearchResultsSelection';
import AssetSearch, { ItemThumbnail } from '@/components/assets/AssetSearch';
import EmptyState from '@/components/common/EmptyState';
import AssetInfiniteScroll from '@/components/assets/AssetInfiniteScroll';
import AssetSortDropdown from '@/components/assets/AssetSortDropdown';
import AllClipartGrid from '@/components/library/collection/AllClipartGrid';
import PropertyPanel from '@/components/library/collection/PropertyPanel';
import { clipartSortOptions } from '@/constants/assets.constant';
import { routesConstant } from '@/constants/router.constant';
import HiddenFileInputs from '@/components/upload/HiddenFileInputs';
import { clipartImageUrl } from '@/utils/libraryAsset.util';
import { useCollectionDetail } from '@/views/library/useCollectionDetail';

interface CollectionDetailViewProps {
  libraryId: string;
  collectionId: string;
}

export default function CollectionDetailView({
  libraryId,
  collectionId,
}: CollectionDetailViewProps) {
  const skeletonCount = useItemsCount(libraryId, collectionId);
  const detail = useCollectionDetail({ libraryId, collectionId });
  const listSearch = useAssetListSearch(
    {
      type: 'clipart',
      libraryId: Number(libraryId),
      collectionId: Number(collectionId),
    },
    assetSortQuery(detail.sortBy),
  );
  const resultInfo = useSearchResultsInfo(listSearch, 'clipart');
  const resultSelection = useSearchResultsSelection(listSearch, 'clipart');
  const drop = useCollectionFileDrop(
    detail.upload.dropFiles,
    detail.collection?.name ?? 'Collection',
  );
  const { selection } = detail;
  useCloseOnSelection(selection.isSelectionMode, () => detail.setShowDetail(false));

  const thumbnailPicker = useMemo(
    () => ({
      noun: 'clipart',
      items: detail.cliparts.map((item) => ({
        id: item.id,
        name: item.name,
        imageUrl: item.img,
        createdAt: item.dateCreated,
        updatedAt: item.dateModified,
      })),
      collectionName: detail.collection?.name,
    }),
    [detail.cliparts, detail.collection?.name],
  );

  const skeletonTiming = useSkeletonTiming(detail.isLoading || detail.isClipartsLoading);
  if (!detail.isLoading && !detail.collection) {
    return (
      <AssetPageNotFound
        message='Collection not found'
        actionLabel='Back to collections'
        onAction={detail.goBack}
      />
    );
  }

  return (
    <MoveTargetsProvider value={detail.moveSource}>
      <AssetPageFrame
        isActionsDisabled={
          listSearch.keyword ? resultSelection.isSelectionMode : selection.isSelectionMode
        }
        scrollClassName='px-3'
        drop={listSearch.keyword ? undefined : drop}
        breadcrumbs={[
          { label: 'Clipart', href: routesConstant.clipartLibrary },
          { label: detail.libraryName, href: routesConstant.libraryDetail(libraryId) },
          { label: detail.collection?.name ?? 'Collection' },
        ]}
        search={
          <AssetSearch
            placeholder='Search clipart name...'
            onSubmit={listSearch.submit}
            className='w-60'
            isLoading={detail.isSearching}
            isError={detail.isSearchError}
            onQueryChange={detail.setSearchText}
            groups={[
              {
                title: 'Cliparts',
                results: detail.searchMatches.map((clipart) => ({
                  key: `clipart-${clipart.id}`,
                  name: clipart.name,
                  detail: detail.collection?.name,
                  thumbnail: <ItemThumbnail image={clipartImageUrl(clipart)} />,
                  onSelect: () => detail.openClipart(clipart.id),
                })),
              },
            ]}
          />
        }
        sort={
          <AssetSortDropdown
            options={clipartSortOptions}
            value={detail.sortBy}
            onChange={detail.setSortBy}
          />
        }
        actions={
          listSearch.keyword ? (
            resultInfo.button
          ) : (
            <>
              <div className='flex items-center'>
                <AssetToolbarButton
                  iconElement={<PanelRightOpen size={16} />}
                  onPress={() => detail.setShowDetail((open) => !open)}
                >
                  Info
                </AssetToolbarButton>
              </div>
              <div className='ml-0.5'>
                <AssetAddButton onPress={detail.upload.handleUploadImages} />
              </div>
            </>
          )
        }
        beforeScroll={
          <HiddenFileInputs
            imageInputRef={detail.upload.imageInputRef}
            folderInputRef={detail.upload.folderInputRef}
            handleFileChange={detail.upload.handleFileChange}
            accept={detail.upload.accept}
          />
        }
        footer={
          listSearch.keyword ? (
            resultSelection.footer
          ) : (
            <AssetSelectionFooter
              uploads={{
                files: detail.upload.uploadFiles,
                onClose: detail.upload.dismissUploadList,
                onCancel: detail.upload.cancelUploads,
                destination: detail.collection?.name,
              }}
              selection={selection}
              onDuplicate={detail.duplicateSelected}
              isBusy={detail.isDuplicating}
              onDelete={detail.handleBulkDelete}
              move={{
                targets: detail.moveTargets,
                scope: 'collection',
                isMoving: detail.isMoving,
                onMove: detail.moveSelected,
                onOpen: detail.loadMoveTargets,
              }}
            />
          )
        }
        aside={
          listSearch.keyword
            ? resultInfo.panel
            : detail.showDetail &&
              !selection.isSelectionMode && (
                <PropertyPanel
                  libraryId={Number(libraryId)}
                  emptyMessage='Select a clipart to see the details'
                  thumbnailPicker={thumbnailPicker}
                  onClose={() => detail.setShowDetail(false)}
                  onDeleteClipart={(id, name) => detail.removeClipart({ id, name })}
                />
              )
        }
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
          skeletonTiming.showSkeleton && <AssetGridSkeleton level='items' count={skeletonCount} />
        ) : detail.cliparts.length === 0 ? (
          <EmptyState icon={FolderEmpty} label='No clipart yet' />
        ) : (
          <AssetInfiniteScroll
            hasNextPage={detail.hasNextPage}
            isFetchingNextPage={detail.isFetchingNextPage}
            fetchNextPage={detail.fetchNextPage}
          >
            <AllClipartGrid
              moveTargets={detail.moveTargets}
              onMoveOpen={detail.loadMoveTargets}
              onMove={(id, targetId) => detail.moveTo([id], targetId)}
              isMoving={detail.isMoving}
              onMenuOpenChange={(isOpen) => isOpen && selection.exit()}
              cliparts={detail.cliparts}
              onViewInfo={detail.viewClipart}
              isPanelOpen={detail.showDetail}
              selectedIds={selection.selectedIds}
              onToggleSelect={selection.toggle}
              onRename={detail.renameClipart}
              onDuplicate={detail.duplicateClipart}
              onDelete={detail.removeClipart}
              onChangeThumbnail={detail.changeClipartThumbnail}
              isSavingThumbnail={detail.isSavingThumbnail}
              thumbnailPicker={thumbnailPicker}
              onReplace={detail.replaceClipart}
              replaceAccept={detail.replaceAccept}
              isBusy={detail.isBusy}
              isFlashing={detail.isFlashing}
              isFirstCopy={detail.isFirstCopy}
            />
          </AssetInfiniteScroll>
        )}
      </AssetPageFrame>
    </MoveTargetsProvider>
  );
}
