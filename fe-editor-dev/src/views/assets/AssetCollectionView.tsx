'use client';

import { useCollectionFileDrop } from '@/hooks/assets/useCollectionFileDrop';
import { useSkeletonTiming } from '@/hooks/assets/useSkeletonTiming';
import { useQueryClient } from '@tanstack/react-query';
import { refreshMoveTargets } from '@/hooks/collection/invalidateCollectionSurfaces';
import { useDuplicateFeedback } from '@/hooks/assets/useDuplicateFeedback';
import { useFlashItems } from '@/hooks/character/useFlashItems';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import AssetFolderSearch from '@/components/assets/AssetFolderSearch';
import AssetSearchResultsGrid from '@/components/assets/AssetSearchResultsGrid';
import { useAssetListSearch } from '@/hooks/assets/useAssetListSearch';
import { useSearchResultsInfo } from '@/components/assets/SearchResultInfoPanel';
import { useSearchResultsSelection } from '@/hooks/assets/useSearchResultsSelection';
import AssetInfoPanel from '@/components/assets/AssetInfoPanel';
import AssetInfoPanelMessage from '@/components/assets/AssetInfoPanelMessage';
import AssetItemCard, { type AssetItem } from '@/components/assets/AssetItemCard';
import { itemThumbnailFileRule } from '@/components/library/ChangeThumbnailModal';
import AssetPageFrame from '@/components/assets/AssetPageFrame';
import { AssetPageNotFound } from '@/components/assets/AssetPageState';
import { MoveTargetsProvider } from '@/components/library/MoveTargetsContext';
import AssetSelectionFooter from '@/components/assets/AssetSelectionFooter';
import AssetUploadActions, { AssetUploadInputs } from '@/components/assets/AssetUploadActions';
import MoveTargetFolder from '@/components/assets/MoveTargetFolder';
import EmptyState from '@/components/common/EmptyState';
import AssetSortDropdown from '@/components/assets/AssetSortDropdown';
import type { MoveTarget } from '@/components/library/MoveToLibraryPanel';
import { assetPageLimit, assetSortOptions, ASSET_DEFAULT_SORT } from '@/constants/assets.constant';
import { useCloseOnSelection } from '@/hooks/assets/useCloseOnSelection';
import { useAssetBulkSelection } from '@/hooks/assets/useAssetBulkSelection';
import { deleteCopy, useConfirmDelete } from '@/hooks/assets/useConfirmDelete';
import { useAssetInfoPanel } from '@/hooks/assets/useAssetInfoPanel';
import { useMoveAssets } from '@/hooks/assets/useMoveAssets';
import { type ReplaceableItemType, useReplaceItemFile } from '@/hooks/assets/useReplaceItemFile';
import type { AssetRemoveOptions, FolderTreeAsset } from '@/interfaces/folderTreeAsset.interface';
import { formatDate } from '@/utils/assetDate.util';
import { assetSortQuery } from '@/utils/assetSort.util';
import AssetGrid from '@/components/assets/AssetGrid';
import AssetGridSkeleton from '@/components/assets/AssetGridSkeleton';
import { useItemsCount } from '@/hooks/assets/useKnownCount';
import AssetInfiniteScroll from '@/components/assets/AssetInfiniteScroll';

interface AssetCollectionViewProps {
  asset: FolderTreeAsset;
  libraryId: string;
  collectionId: string;
}

export default function AssetCollectionView({
  asset,
  libraryId,
  collectionId,
}: AssetCollectionViewProps) {
  const skeletonCount = useItemsCount(libraryId, collectionId);
  const router = useRouter();
  const copies = useDuplicateFeedback(asset.noun);
  const [sortBy, setSortBy] = useState<string>(ASSET_DEFAULT_SORT);
  const [search, setSearch] = useState('');
  const searchMatches = asset.useSearch(search, {
    libraryId: Number(libraryId),
    collectionId: Number(collectionId),
  });
  const [wantsMoveTargets, setWantsMoveTargets] = useState(false);
  const [moveSearch, setMoveSearch] = useState('');
  const {
    items: siblingCollections,
    folderName,
    paging: movePaging,
  } = asset.useCollections(
    Number(libraryId),
    { search: moveSearch },
    assetPageLimit,
    wantsMoveTargets,
  );
  const queryClient = useQueryClient();
  const loadMoveTargets = () => {
    setWantsMoveTargets(true);
    refreshMoveTargets(queryClient, 'collections', libraryId);
  };
  const { items, collectionName, isLoading, isMissing, actions, paging } = asset.useItems(
    Number(libraryId),
    Number(collectionId),
    assetSortQuery(sortBy),
  );

  const infoPanel = useAssetInfoPanel(items, { onRename: actions.rename });
  const listSearch = useAssetListSearch(
    {
      type: asset.type,
      libraryId: Number(libraryId),
      collectionId: Number(collectionId),
    },
    assetSortQuery(sortBy),
  );
  const resultInfo = useSearchResultsInfo(listSearch, asset.noun);
  const resultSelection = useSearchResultsSelection(listSearch, asset.noun);
  const thumbnailPicker = useMemo(
    () => ({ noun: asset.noun, items, collectionName }),
    [asset.noun, items, collectionName],
  );
  const { confirm } = useConfirmDelete();
  const upload = asset.useUpload(Number(libraryId), Number(collectionId));
  const drop = useCollectionFileDrop(upload.dropFiles, collectionName);
  const replaceFile = useReplaceItemFile(asset.type as ReplaceableItemType, libraryId);

  const confirmRemove = (ids: number[], options: AssetRemoveOptions = {}) =>
    confirm({
      title: ids.length > 1 ? `Delete ${ids.length} ${asset.noun}s?` : `Delete this ${asset.noun}?`,
      description:
        ids.length > 1
          ? deleteCopy('', `${ids.length} selected ${asset.noun}s`)
          : deleteCopy(asset.noun, options.name),
      onConfirm: () => actions.remove(ids, options),
    });

  const selection = useAssetBulkSelection();
  useCloseOnSelection(selection.isSelectionMode, infoPanel.close);

  const moveTargets = useMemo<MoveTarget[]>(
    () =>
      siblingCollections
        .filter((collection) => String(collection.id) !== String(collectionId))
        .map((collection) => ({
          id: collection.id,
          name: collection.name,
          subtitle: collection.countLabel,
          thumbnail: (
            <MoveTargetFolder
              images={collection.previews ?? []}
              thumbnail={collection.thumbnail}
              fit={collection.fit}
            />
          ),
        })),
    [siblingCollections, collectionId],
  );

  const move = useMoveAssets({ type: asset.type, libraryId, collectionId });

  const found = useFlashItems();
  const showMatch = (match: AssetItem) => {
    const loaded = items.find((entry) => entry.id === match.id);
    if (!loaded) return listSearch.submit(match.name);
    infoPanel.open(loaded);
    found.flash([loaded.id]);
  };

  const skeletonTiming = useSkeletonTiming(isLoading);
  const cardOrder = infoPanel.list.map((entry) => entry.id);
  if (isMissing) {
    return (
      <AssetPageNotFound
        message='Collection not found'
        actionLabel='Back to collections'
        onAction={() => router.push(asset.routes.library(libraryId))}
      />
    );
  }

  return (
    <MoveTargetsProvider value={{ ...movePaging, onSearch: setMoveSearch }}>
      <AssetPageFrame
        isActionsDisabled={
          listSearch.keyword ? resultSelection.isSelectionMode : selection.isSelectionMode
        }
        breadcrumbs={[
          { label: asset.label, href: asset.routes.libraries },
          { label: folderName, href: asset.routes.library(libraryId) },
          { label: collectionName },
        ]}
        search={
          <AssetFolderSearch
            type={asset.type}
            placeholder={`Search ${asset.noun}...`}
            className='w-60'
            itemNoun={asset.noun}
            itemsTitle={asset.itemsTitle}
            matches={searchMatches}
            onQueryChange={setSearch}
            onSubmit={listSearch.submit}
            folderHref={asset.routes.library}
            collectionHref={asset.routes.collection}
            currentCollectionId={Number(collectionId)}
            currentCollectionName={collectionName}
            onSelectItem={showMatch}
          />
        }
        sort={<AssetSortDropdown options={assetSortOptions} value={sortBy} onChange={setSortBy} />}
        actions={
          listSearch.keyword ? (
            resultInfo.button
          ) : (
            <AssetUploadActions upload={upload} onToggleInfo={infoPanel.toggle} filesOnly />
          )
        }
        beforeScroll={<AssetUploadInputs upload={upload} />}
        drop={listSearch.keyword ? undefined : drop}
        footer={
          listSearch.keyword ? (
            resultSelection.footer
          ) : (
            <AssetSelectionFooter
              uploads={{
                files: upload.uploadFiles,
                onClose: upload.dismissUploadList,
                onCancel: upload.cancelUploads,
                destination: collectionName,
                collectionHref: (id) => asset.routes.collection(libraryId, id),
              }}
              selection={selection}
              onDuplicate={async () => {
                const ids = selection.selectedIds;
                const { created } = await copies.run(ids, () => actions.duplicate(ids));
                if (created.length) selection.exit();
              }}
              isBusy={copies.isRunning}
              onDelete={() => confirmRemove(selection.selectedIds, { onRemoved: selection.exit })}
              move={{
                targets: moveTargets,
                scope: 'collection',
                isMoving: move.isPending,
                onMove: (targetId) => move.move(selection.selectedIds, targetId),
                onOpen: loadMoveTargets,
              }}
            />
          )
        }
        aside={
          listSearch.keyword
            ? resultInfo.panel
            : infoPanel.showDetail &&
              !selection.isSelectionMode &&
              (infoPanel.info ? (
                <AssetInfoPanel
                  {...infoPanel.nameProps}
                  thumbnail={{
                    src: infoPanel.info.thumbnailUrl,
                    source: infoPanel.info.sourceImageUrl,
                    onSave: (value) =>
                      infoPanel.info && actions.changeThumbnail(infoPanel.info.id, value),
                    crop: infoPanel.info.thumbnailCrop,
                    isSaving: actions.isPending,
                    picker: thumbnailPicker,
                    fileRule: itemThumbnailFileRule(asset.type),
                  }}
                  nameErrorLabel={`Please type your ${asset.noun} name`}
                  details={[
                    { label: 'Date created', value: formatDate(infoPanel.info.createdAt) },
                    { label: 'Date modified', value: formatDate(infoPanel.info.updatedAt) },
                  ]}
                  deleteLabel={`Delete ${asset.noun}`}
                  onDelete={() =>
                    infoPanel.info &&
                    confirmRemove([infoPanel.info.id], {
                      name: infoPanel.info.name,
                      onRemoved: infoPanel.close,
                    })
                  }
                  onClose={infoPanel.close}
                />
              ) : (
                <AssetInfoPanelMessage onClose={infoPanel.close}>
                  {`Select a ${asset.noun} to see the details`}
                </AssetInfoPanelMessage>
              ))
        }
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
          skeletonTiming.showSkeleton && <AssetGridSkeleton level='items' count={skeletonCount} />
        ) : infoPanel.list.length === 0 ? (
          <EmptyState icon={FolderEmpty} label={`No ${asset.noun} yet`} />
        ) : (
          <AssetInfiniteScroll {...paging}>
            <AssetGrid columns='item'>
              {infoPanel.list.map((item) => (
                <AssetItemCard
                  key={item.id}
                  isBusy={copies.isBusy(item.id)}
                  isFlashing={copies.isFlashing(item.id) || found.isFlashing(item.id)}
                  scrollOnFlash={copies.isFirst(item.id) || found.isFirst(item.id)}
                  item={item}
                  selection={selection.cardSelection(item.id, cardOrder)}
                  isActive={infoPanel.isActive(item.id)}
                  move={{
                    targets: moveTargets,
                    scope: 'collection',
                    isMoving: move.isPending,
                    onMove: (targetId) => move.move([item.id], targetId),
                    onOpen: loadMoveTargets,
                  }}
                  onMenuOpenChange={(isOpen) => isOpen && selection.clear()}
                  onViewInfo={() => infoPanel.open(item)}
                  onDuplicate={() => copies.run([item.id], () => actions.duplicate([item.id]))}
                  onRename={(name) => actions.rename(item.id, name)}
                  onDelete={() => confirmRemove([item.id], { name: item.name })}
                  onChangeThumbnail={(value) => actions.changeThumbnail(item.id, value)}
                  thumbnailPicker={thumbnailPicker}
                  thumbnailFileRule={itemThumbnailFileRule(asset.type)}
                  onReplace={(file) => replaceFile.replace({ collectionId, id: item.id, file })}
                  replaceAccept={replaceFile.accept}
                />
              ))}
            </AssetGrid>
          </AssetInfiniteScroll>
        )}
      </AssetPageFrame>
    </MoveTargetsProvider>
  );
}
