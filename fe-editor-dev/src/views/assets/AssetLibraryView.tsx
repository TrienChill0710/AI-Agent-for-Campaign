'use client';

import { useSkeletonTiming } from '@/hooks/assets/useSkeletonTiming';
import { useQueryClient } from '@tanstack/react-query';
import { refreshMoveTargets } from '@/hooks/collection/invalidateCollectionSurfaces';
import { useDuplicateFeedback } from '@/hooks/assets/useDuplicateFeedback';
import { useChangeCollectionThumbnail } from '@/hooks/collection/useChangeCollectionThumbnail';
import { useMemo, useState } from 'react';
import { useCollectionFileDrop } from '@/hooks/assets/useCollectionFileDrop';
import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import AssetCollectionCard from '@/components/assets/AssetCollectionCard';
import AssetFolderSearch from '@/components/assets/AssetFolderSearch';
import AssetSearchResultsGrid from '@/components/assets/AssetSearchResultsGrid';
import { useAssetListSearch } from '@/hooks/assets/useAssetListSearch';
import { useSearchResultsInfo } from '@/components/assets/SearchResultInfoPanel';
import { useSearchResultsSelection } from '@/hooks/assets/useSearchResultsSelection';
import AssetInfoPanel from '@/components/assets/AssetInfoPanel';
import AssetInfoPanelMessage from '@/components/assets/AssetInfoPanelMessage';
import AssetPageFrame from '@/components/assets/AssetPageFrame';
import { MoveTargetsProvider } from '@/components/library/MoveTargetsContext';
import AssetSelectionFooter from '@/components/assets/AssetSelectionFooter';
import AssetUploadActions, { AssetUploadInputs } from '@/components/assets/AssetUploadActions';
import EmptyState from '@/components/common/EmptyState';
import AssetSortDropdown from '@/components/assets/AssetSortDropdown';
import type { MoveTarget } from '@/components/library/MoveToLibraryPanel';
import {
  assetCollectionSortOptions,
  assetPageLimit,
  ASSET_DEFAULT_SORT,
} from '@/constants/assets.constant';
import { useCloseOnSelection } from '@/hooks/assets/useCloseOnSelection';
import { useAssetBulkSelection } from '@/hooks/assets/useAssetBulkSelection';
import { useMoveCollections } from '@/hooks/assets/useMoveCollections';
import { useCollectionCardActions } from '@/hooks/assets/useCollectionCardActions';
import { useCollectionTagActions } from '@/hooks/assets/useCollectionTagActions';
import { useAssetInfoPanel } from '@/hooks/assets/useAssetInfoPanel';
import type { FolderTreeAsset } from '@/interfaces/folderTreeAsset.interface';
import { formatDate } from '@/utils/assetDate.util';
import { assetSortQuery } from '@/utils/assetSort.util';
import AssetGrid from '@/components/assets/AssetGrid';
import AssetGridSkeleton from '@/components/assets/AssetGridSkeleton';
import { useCollectionsCount } from '@/hooks/assets/useKnownCount';
import AssetInfiniteScroll from '@/components/assets/AssetInfiniteScroll';

interface AssetLibraryViewProps {
  asset: FolderTreeAsset;
  libraryId: string;
}

export default function AssetLibraryView({ asset, libraryId }: AssetLibraryViewProps) {
  const skeletonCount = useCollectionsCount(libraryId);
  const copies = useDuplicateFeedback('collection');
  const [sortBy, setSortBy] = useState<string>(ASSET_DEFAULT_SORT);
  const [search, setSearch] = useState('');
  const searchMatches = asset.useSearch(search, { libraryId: Number(libraryId) });
  const listSearch = useAssetListSearch(
    { type: asset.type, libraryId: Number(libraryId) },
    assetSortQuery(sortBy),
  );
  const resultInfo = useSearchResultsInfo(listSearch, asset.noun);
  const resultSelection = useSearchResultsSelection(listSearch, asset.noun);
  const { items, folderName, isLoading, paging } = asset.useCollections(
    Number(libraryId),
    assetSortQuery(sortBy),
  );
  const [wantsMoveTargets, setWantsMoveTargets] = useState(false);
  const [moveSearch, setMoveSearch] = useState('');
  const { items: libraries, paging: movePaging } = asset.useLibraries(
    { search: moveSearch },
    assetPageLimit,
    wantsMoveTargets,
  );
  const queryClient = useQueryClient();
  const loadMoveTargets = () => {
    setWantsMoveTargets(true);
    refreshMoveTargets(queryClient, 'libraries');
  };

  const actions = useCollectionCardActions(libraryId);
  const upload = asset.useUpload(Number(libraryId));
  const drop = useCollectionFileDrop(upload.dropFiles, `${asset.label} Library`);
  const collectionTags = useCollectionTagActions(libraryId);
  const infoPanel = useAssetInfoPanel(items, { onRename: actions.rename });
  const collectionPicker = (collection: { id: number; name: string }) => ({
    noun: asset.noun,
    collectionName: collection.name,
    source: { type: asset.type, libraryId, collectionId: collection.id },
  });
  const panelThumbnail = infoPanel.info?.thumbnail ?? infoPanel.info?.previews?.[0];
  const panelThumbnailSave = useChangeCollectionThumbnail({ libraryId });

  const selection = useAssetBulkSelection();
  useCloseOnSelection(selection.isSelectionMode, infoPanel.close);

  const moveTargets = useMemo<MoveTarget[]>(
    () =>
      libraries
        .filter((library) => String(library.id) !== String(libraryId))
        .map((library) => ({ id: library.id, name: library.name, previews: library.previews })),
    [libraries, libraryId],
  );

  const move = useMoveCollections({
    libraryId,
    onMoved: (ids) => {
      if (infoPanel.info && ids.includes(infoPanel.info.id)) infoPanel.close();
    },
  });

  const skeletonTiming = useSkeletonTiming(isLoading);
  const cardOrder = infoPanel.list.map((entry) => entry.id);
  return (
    <MoveTargetsProvider value={{ ...movePaging, onSearch: setMoveSearch }}>
      <AssetPageFrame
        isActionsDisabled={
          listSearch.keyword ? resultSelection.isSelectionMode : selection.isSelectionMode
        }
        breadcrumbs={[{ label: asset.label, href: asset.routes.libraries }, { label: folderName }]}
        search={
          <AssetFolderSearch
            type={asset.type}
            placeholder={`Search collection, ${asset.noun}...`}
            className='w-60'
            itemNoun={asset.noun}
            itemsTitle={asset.itemsTitle}
            matches={searchMatches}
            onQueryChange={setSearch}
            onSubmit={listSearch.submit}
            folderHref={asset.routes.library}
            collectionHref={asset.routes.collection}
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
            <AssetUploadActions
              upload={upload}
              onToggleInfo={infoPanel.toggle}
              sync={{ libraryId, noun: asset.noun }}
            />
          )
        }
        scrollClassName={asset.libraryScrollClassName}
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
                collectionHref: (id) => asset.routes.collection(libraryId, id),
              }}
              selection={selection}
              onDuplicate={async () => {
                const ids = selection.selectedIds;
                const { created } = await copies.run(ids, () => actions.duplicateEach(ids));
                if (created.length) selection.exit();
              }}
              isBusy={copies.isRunning}
              onDelete={() => actions.remove(selection.selectedIds, { onRemoved: selection.exit })}
              move={{
                targets: moveTargets,
                onOpen: loadMoveTargets,
                scope: 'library',
                isMoving: move.isPending,
                onMove: (targetId) => move.move(selection.selectedIds, targetId),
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
                    src: panelThumbnail,
                    onSave: (value) =>
                      infoPanel.info &&
                      panelThumbnailSave.changeThumbnail(infoPanel.info.id, value),
                    crop: infoPanel.info.thumbnailCrop,
                    isSaving: panelThumbnailSave.isSavingThumbnail,
                    picker: collectionPicker(infoPanel.info),
                  }}
                  nameErrorLabel='Please type your collection name'
                  tags={collectionTags(infoPanel.info)}
                  details={[
                    { label: 'Items', value: infoPanel.info.itemCount },
                    { label: 'Date created', value: formatDate(infoPanel.info.createdAt) },
                    { label: 'Date modified', value: formatDate(infoPanel.info.updatedAt) },
                  ]}
                  onClose={infoPanel.close}
                />
              ) : (
                <AssetInfoPanelMessage onClose={infoPanel.close}>
                  Select a collection to see the details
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
          skeletonTiming.showSkeleton && (
            <AssetGridSkeleton level='collections' count={skeletonCount} />
          )
        ) : infoPanel.list.length === 0 ? (
          <EmptyState icon={FolderEmpty} label='No collection yet' />
        ) : (
          <AssetInfiniteScroll {...paging}>
            <AssetGrid columns='card'>
              {infoPanel.list.map((item) => (
                <AssetCollectionCard
                  key={item.id}
                  isInfoOpen={infoPanel.showDetail}
                  isBusy={copies.isBusy(item.id)}
                  isFlashing={copies.isFlashing(item.id)}
                  scrollOnFlash={copies.isFirst(item.id)}
                  item={item}
                  href={asset.routes.collection(libraryId, item.id)}
                  selection={selection.cardSelection(item.id, cardOrder)}
                  isActive={infoPanel.isActive(item.id)}
                  thumbnailPicker={collectionPicker(item)}
                  move={{
                    targets: moveTargets,
                    onOpen: loadMoveTargets,
                    scope: 'library',
                    isMoving: move.isPending,
                    onMove: (targetId) => move.move([item.id], targetId),
                  }}
                  onMenuOpenChange={(isOpen) => isOpen && selection.clear()}
                  onViewInfo={() => infoPanel.open(item)}
                  onDuplicate={() => copies.run([item.id], () => actions.duplicate([item.id]))}
                  onRename={(name) => actions.rename(item.id, name)}
                  onDelete={() => actions.remove([item.id], { name: item.name })}
                />
              ))}
            </AssetGrid>
          </AssetInfiniteScroll>
        )}
      </AssetPageFrame>
    </MoveTargetsProvider>
  );
}
