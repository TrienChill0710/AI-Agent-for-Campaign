'use client';

import { useSkeletonTiming } from '@/hooks/assets/useSkeletonTiming';
import { useQueryClient } from '@tanstack/react-query';
import { refreshMoveTargets } from '@/hooks/collection/invalidateCollectionSurfaces';
import { useDuplicateFeedback } from '@/hooks/assets/useDuplicateFeedback';
import { useClipartStore } from '@/stores/clipartStore';
import { PanelRightOpen, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import AssetGridSkeleton from '@/components/assets/AssetGridSkeleton';
import { useCollectionsCount } from '@/hooks/assets/useKnownCount';
import AssetPageFrame, { AssetToolbarButton } from '@/components/assets/AssetPageFrame';
import { MoveTargetsProvider } from '@/components/library/MoveTargetsContext';
import AssetSelectionFooter from '@/components/assets/AssetSelectionFooter';
import EmptyState from '@/components/common/EmptyState';
import AssetInfiniteScroll from '@/components/assets/AssetInfiniteScroll';
import AssetSortDropdown from '@/components/assets/AssetSortDropdown';
import { assetCollectionSortOptions, ASSET_DEFAULT_SORT } from '@/constants/assets.constant';
import SyncModal from '@/components/library/SyncModal';
import AddCollectionDropdown from '@/components/library/collection/AddCollectionDropdown';
import CollectionDetailGrid from '@/components/library/collection/CollectionDetailGrid';
import PropertyPanel from '@/components/library/collection/PropertyPanel';
import toast from '@/components/system/Toast/Toast';
import { routesConstant } from '@/constants/router.constant';
import HiddenFileInputs from '@/components/upload/HiddenFileInputs';
import AssetUsagePanel from '@/components/modal/AssetUsagePanel';
import { USAGE_LEAD_MANY, useAssetUsageMany } from '@/hooks/useAssetUsage.hook';
import { useLibraryMoveTargets } from '@/hooks/useLibraryMoveTargets.hook';
import { useSyncCandidates } from '@/hooks/useSyncCandidates.hook';
import AssetSearchResultsGrid from '@/components/assets/AssetSearchResultsGrid';
import { useAssetListSearch } from '@/hooks/assets/useAssetListSearch';
import { useSearchResultsInfo } from '@/components/assets/SearchResultInfoPanel';
import { useSearchResultsSelection } from '@/hooks/assets/useSearchResultsSelection';
import CollectionSearch from '@/components/library/CollectionSearch';
import { useDeleteCollection } from '@/hooks/collection/useDeleteCollection';
import { useCollectionList } from '@/hooks/collection/useCollectionList';
import { useDuplicateCollection } from '@/hooks/collection/useDuplicateCollection';
import { useLibrary } from '@/hooks/library/useLibrary';
import { useCloseOnSelection } from '@/hooks/assets/useCloseOnSelection';
import { useAssetBulkSelection } from '@/hooks/assets/useAssetBulkSelection';
import { useCollectionCardActions } from '@/hooks/assets/useCollectionCardActions';
import { deleteCopy, useConfirmDelete } from '@/hooks/assets/useConfirmDelete';
import { useMoveCollections } from '@/hooks/assets/useMoveCollections';
import { assetSortQuery } from '@/utils/assetSort.util';
import { useCollectionFileDrop } from '@/hooks/assets/useCollectionFileDrop';
import { useLibraryUpload } from '@/views/library/useLibraryUpload';

interface LibraryDetailViewProps {
  libraryId: string;
}

export default function LibraryDetailView({ libraryId }: LibraryDetailViewProps) {
  const skeletonCount = useCollectionsCount(libraryId);
  const router = useRouter();
  const upload = useLibraryUpload(libraryId);
  const drop = useCollectionFileDrop(upload.dropFiles, 'Clipart Library');

  const [showDetail, setShowDetail] = useState(false);
  const [sortBy, setSortBy] = useState<string>(ASSET_DEFAULT_SORT);
  const listSearch = useAssetListSearch(
    { type: 'clipart', libraryId: Number(libraryId) },
    assetSortQuery(sortBy),
  );
  const resultInfo = useSearchResultsInfo(listSearch, 'clipart');
  const resultSelection = useSearchResultsSelection(listSearch, 'clipart');

  const selection = useAssetBulkSelection();
  const { selectedIds, isSelectionMode } = selection;
  useCloseOnSelection(isSelectionMode, () => {
    useClipartStore.getState().clearSelection();
    setShowDetail(false);
  });

  const [wantsMoveTargets, setWantsMoveTargets] = useState(false);
  const { targets: moveTargets, source: moveSource } = useLibraryMoveTargets(
    libraryId,
    wantsMoveTargets,
  );
  const queryClient = useQueryClient();
  const loadMoveTargets = () => {
    setWantsMoveTargets(true);
    refreshMoveTargets(queryClient, 'libraries');
  };
  const move = useMoveCollections({
    libraryId,
    onMoved: (ids) => closePanelIfShowing(ids),
  });
  const { confirm, close: closeDeleteModal } = useConfirmDelete();

  const bulkUsage = useAssetUsageMany('collection', selectedIds);

  const handleBulkDelete = () => {
    const only =
      selectedIds.length === 1
        ? listCollections.find((collection) => collection.id === selectedIds[0])
        : undefined;
    return confirm({
      title: only ? 'Delete this collection?' : `Delete ${selectedIds.length} collections?`,
      usage: (
        <AssetUsagePanel
          lead={USAGE_LEAD_MANY.collection}
          unit='campaigns'
          total={bulkUsage.total}
          items={bulkUsage.items}
        />
      ),
      description: only
        ? deleteCopy('collection', only.name)
        : deleteCopy('', `${selectedIds.length} selected collections`),
      onConfirm: async () => {
        await removeCollections.mutateAsync(selectedIds);
        closePanelIfShowing(selectedIds);
        selection.exit();
        closeDeleteModal();
      },
    });
  };

  const [isSyncOpen, setIsSyncOpen] = useState(false);
  const syncCandidates = useSyncCandidates(libraryId);

  const { library, isLoading: isLibraryLoading } = useLibrary(libraryId);
  const libraryName = useMemo(() => library?.name ?? 'Library', [library?.name]);

  const {
    collections: listCollections,
    isLoading: isCollectionsLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useCollectionList({ libraryId, ...assetSortQuery(sortBy) });

  const duplicateCollections = useDuplicateCollection({ libraryId, onDuplicated: refetch });
  const removeCollections = useDeleteCollection({ libraryId, onDeleted: refetch });
  const cardActions = useCollectionCardActions(libraryId);
  const copies = useDuplicateFeedback('collection');

  const closePanelIfShowing = (ids: Array<number | string>) => {
    const { selection: shown, clearSelection } = useClipartStore.getState();
    if (shown.type !== 'collection' || !ids.map(Number).includes(Number(shown.id))) return;
    clearSelection();
    setShowDetail(false);
  };
  const removeCollection = (id: number, name: string) =>
    cardActions.remove([id], { name, onRemoved: () => closePanelIfShowing([id]) });

  const skeletonTiming = useSkeletonTiming(isLibraryLoading || isCollectionsLoading);
  return (
    <MoveTargetsProvider value={moveSource}>
      <AssetPageFrame
        isActionsDisabled={listSearch.keyword ? resultSelection.isSelectionMode : isSelectionMode}
        scrollClassName='px-3'
        drop={listSearch.keyword ? undefined : drop}
        breadcrumbs={[
          { label: 'Clipart', href: routesConstant.clipartLibrary },
          { label: libraryName },
        ]}
        search={
          <CollectionSearch
            libraryId={libraryId}
            placeholder='Search collection, clipart...'
            onSubmit={listSearch.submit}
            className='w-60'
            onSelect={(type, id) => {
              if (type === 'collection')
                router.push(routesConstant.collectionDetail(libraryId, id));
            }}
          />
        }
        sort={
          <AssetSortDropdown
            options={assetCollectionSortOptions}
            value={sortBy}
            onChange={setSortBy}
          />
        }
        actions={
          listSearch.keyword ? (
            resultInfo.button
          ) : (
            <>
              <div className='flex items-center'>
                <AssetToolbarButton
                  iconElement={<RefreshCw size={16} />}
                  onPress={() => setIsSyncOpen(true)}
                  isDisabled={isLibraryLoading}
                >
                  Sync
                </AssetToolbarButton>
                <AssetToolbarButton
                  iconElement={<PanelRightOpen size={16} />}
                  onPress={() => setShowDetail((open) => !open)}
                >
                  Info
                </AssetToolbarButton>
              </div>
              <div className='ml-0.5'>
                <AddCollectionDropdown
                  onUploadImages={upload.handleUploadImages}
                  onUploadFolders={upload.handleUploadFolders}
                />
              </div>
            </>
          )
        }
        beforeScroll={
          <HiddenFileInputs
            imageInputRef={upload.imageInputRef}
            folderInputRef={upload.folderInputRef}
            handleFileChange={upload.handleFileChange}
            accept={upload.accept}
          />
        }
        footer={
          listSearch.keyword ? (
            resultSelection.footer
          ) : (
            <>
              <AssetSelectionFooter
                uploads={{
                  files: upload.uploadFiles,
                  onClose: upload.dismissUploadList,
                  onCancel: upload.cancelUploads,
                }}
                selection={selection}
                onDuplicate={async () => {
                  const ids = selectedIds;
                  const { created } = await copies.run(ids, () => cardActions.duplicateEach(ids));
                  if (created.length) selection.exit();
                }}
                isBusy={copies.isRunning}
                onDelete={handleBulkDelete}
                move={{
                  targets: moveTargets,
                  onOpen: loadMoveTargets,
                  scope: 'library',
                  isMoving: move.isPending,
                  onMove: (targetId) => move.move(selectedIds, targetId),
                }}
              />

              <SyncModal
                isOpen={isSyncOpen}
                onClose={() => setIsSyncOpen(false)}
                groups={syncCandidates.groups}
                onSync={() => {
                  setIsSyncOpen(false);
                  toast.success('Sync successful', 'Your cliparts has been synced.');
                }}
              />
            </>
          )
        }
        aside={
          listSearch.keyword
            ? resultInfo.panel
            : showDetail &&
              !isSelectionMode && (
                <PropertyPanel
                  libraryId={Number(libraryId)}
                  emptyMessage='Select a collection to see the details'
                  onClose={() => setShowDetail(false)}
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
          skeletonTiming.showSkeleton && (
            <AssetGridSkeleton level='collections' count={skeletonCount} />
          )
        ) : listCollections.length === 0 ? (
          <EmptyState icon={FolderEmpty} label='No collection yet' />
        ) : (
          <AssetInfiniteScroll
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            fetchNextPage={fetchNextPage}
          >
            <CollectionDetailGrid
              isPanelOpen={showDetail}
              onMove={(id, targetId) => move.move([id], targetId)}
              isMoving={move.isPending}
              moveTargets={moveTargets}
              onMoveOpen={loadMoveTargets}
              onMenuOpenChange={(isOpen) => isOpen && selection.exit()}
              libraryId={libraryId}
              collections={listCollections}
              onViewInfo={() => setShowDetail(true)}
              onRename={(collection, name) => cardActions.rename(collection.id, name)}
              onDuplicate={(collection) =>
                copies.run([collection.id], () => duplicateCollections.mutateAsync([collection.id]))
              }
              isBusy={copies.isBusy}
              isFlashing={copies.isFlashing}
              isFirstCopy={copies.isFirst}
              onDelete={(collection) => removeCollection(collection.id, collection.name)}
              selectedIds={selectedIds}
              onToggleSelect={selection.toggle}
            />
          </AssetInfiniteScroll>
        )}
      </AssetPageFrame>
    </MoveTargetsProvider>
  );
}
