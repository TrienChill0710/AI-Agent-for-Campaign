'use client';

import AssetSyncButton from '@/components/assets/AssetSyncButton';
import { useSkeletonTiming } from '@/hooks/assets/useSkeletonTiming';
import { useCloseOnSelection } from '@/hooks/assets/useCloseOnSelection';
import { useDuplicateFeedback } from '@/hooks/assets/useDuplicateFeedback';
import { useChangeCollectionThumbnail } from '@/hooks/collection/useChangeCollectionThumbnail';
import { usePaletteStripesUrl } from '@/hooks/color/usePaletteStripesUrl';
import { PanelRightOpen } from 'lucide-react';
import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import AssetInfoPanel from '@/components/assets/AssetInfoPanel';
import AssetInfoPanelMessage from '@/components/assets/AssetInfoPanelMessage';
import AssetPageFrame, {
  AssetAddButton,
  AssetToolbarButton,
} from '@/components/assets/AssetPageFrame';
import { MoveTargetsProvider } from '@/components/library/MoveTargetsContext';
import AssetSelectionFooter from '@/components/assets/AssetSelectionFooter';
import PaletteCard from '@/components/color/PaletteCard';
import PaletteStripes, { PALETTE_PANEL } from '@/components/color/PaletteStripes';
import PaletteModal from '@/components/color/PaletteModal';
import PaletteSearch from '@/components/color/PaletteSearch';
import EmptyState from '@/components/common/EmptyState';
import AssetSortDropdown from '@/components/assets/AssetSortDropdown';
import { assetCollectionSortOptions } from '@/constants/assets.constant';
import { routesConstant } from '@/constants/router.constant';
import { formatDate } from '@/utils/assetDate.util';
import { useColorDetail } from '@/views/color/useColorDetail';
import AssetGrid from '@/components/assets/AssetGrid';
import AssetGridSkeleton from '@/components/assets/AssetGridSkeleton';
import { useCollectionsCount } from '@/hooks/assets/useKnownCount';
import AssetInfiniteScroll from '@/components/assets/AssetInfiniteScroll';
import AssetSearchResultsGrid from '@/components/assets/AssetSearchResultsGrid';
import { useSearchResultsInfo } from '@/components/assets/SearchResultInfoPanel';
import { useAssetListSearch } from '@/hooks/assets/useAssetListSearch';
import { useSearchResultsSelection } from '@/hooks/assets/useSearchResultsSelection';
import { assetSortQuery } from '@/utils/assetSort.util';

interface ColorDetailViewProps {
  folderId: string;
}

export default function ColorDetailView({ folderId }: ColorDetailViewProps) {
  const skeletonCount = useCollectionsCount(folderId);
  const copies = useDuplicateFeedback('collection');
  const detail = useColorDetail({ folderId });
  const { infoPanel, selection } = detail;
  const listSearch = useAssetListSearch(
    { type: 'color', libraryId: Number(folderId) },
    assetSortQuery(detail.sortBy),
  );
  const resultInfo = useSearchResultsInfo(listSearch, 'color');
  const resultSelection = useSearchResultsSelection(listSearch, 'color');
  useCloseOnSelection(selection.isSelectionMode, infoPanel.close);
  const thumbnailSave = useChangeCollectionThumbnail({ libraryId: folderId });
  const panelStripesUrl = usePaletteStripesUrl(
    infoPanel.info?.colors ?? [],
    infoPanel.info?.name ?? 'Palette',
    infoPanel.showDetail && Boolean(infoPanel.info) && !infoPanel.info?.thumbnailUrl,
  );

  const skeletonTiming = useSkeletonTiming(detail.isLoading);
  const cardOrder = detail.items.map((entry) => entry.id);
  return (
    <MoveTargetsProvider value={detail.moveSource}>
      <AssetPageFrame
        isActionsDisabled={
          listSearch.keyword ? resultSelection.isSelectionMode : selection.isSelectionMode
        }
        breadcrumbs={[{ label: 'Color', href: routesConstant.color }, { label: detail.folderName }]}
        search={
          <PaletteSearch
            placeholder='Search collection...'
            className='w-60'
            matches={detail.searchMatches}
            onQueryChange={detail.setSearch}
            onSubmit={listSearch.submit}
          />
        }
        sort={
          <AssetSortDropdown
            options={assetCollectionSortOptions}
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
                <AssetSyncButton libraryId={folderId} noun='color' />
                <AssetToolbarButton
                  iconElement={<PanelRightOpen size={16} />}
                  onPress={infoPanel.toggle}
                >
                  Info
                </AssetToolbarButton>
              </div>
              <div className='ml-0.5'>
                <AssetAddButton onPress={detail.openCreate} />
              </div>
            </>
          )
        }
        footer={
          listSearch.keyword ? (
            resultSelection.footer
          ) : (
            <>
              <PaletteModal
                isOpen={detail.isCreateOpen}
                onClose={detail.closeCreate}
                onSave={detail.savePalette}
              />
              <AssetSelectionFooter
                selection={selection}
                onDuplicate={async () => {
                  const ids = selection.selectedIds;
                  const { created } = await copies.run(ids, () =>
                    detail.actions.duplicateEach(ids),
                  );
                  if (created.length) selection.exit();
                }}
                isBusy={copies.isRunning}
                onDelete={() =>
                  detail.actions.remove(selection.selectedIds, { onRemoved: selection.exit })
                }
                move={{
                  targets: detail.moveTargets,
                  onOpen: detail.loadMoveTargets,
                  scope: 'library',
                  isMoving: detail.isMoving,
                  onMove: (targetId) => detail.moveTo(selection.selectedIds, targetId),
                }}
              />
            </>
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
                    source: panelStripesUrl,
                    preview: !infoPanel.info.thumbnailUrl && (
                      <PaletteStripes colors={infoPanel.info.colors} size={PALETTE_PANEL} />
                    ),
                    onSave: (value) =>
                      infoPanel.info && thumbnailSave.changeThumbnail(infoPanel.info.id, value),
                    crop: infoPanel.info.thumbnailCrop,
                    isSaving: thumbnailSave.isSavingThumbnail,
                  }}
                  nameErrorLabel='Please type your collection name'
                  tags={detail.collectionTags(infoPanel.info)}
                  details={[
                    { label: 'Items', value: infoPanel.info.itemsCount },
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
            itemNoun='color'
            fit='cover'
            libraryHref={routesConstant.colorDetail}
            collectionHref={routesConstant.paletteDetail}
          />
        ) : skeletonTiming.isPending ? (
          skeletonTiming.showSkeleton && (
            <AssetGridSkeleton level='palettes' count={skeletonCount} />
          )
        ) : detail.items.length === 0 ? (
          <EmptyState icon={FolderEmpty} label='No collection yet' />
        ) : (
          <AssetInfiniteScroll {...detail.paging}>
            <AssetGrid columns='card'>
              {detail.items.map((item) => (
                <PaletteCard
                  key={item.id}
                  isInfoOpen={infoPanel.showDetail}
                  isBusy={copies.isBusy(item.id)}
                  isFlashing={copies.isFlashing(item.id)}
                  scrollOnFlash={copies.isFirst(item.id)}
                  item={item}
                  href={routesConstant.paletteDetail(folderId, item.id)}
                  selection={selection.cardSelection(item.id, cardOrder)}
                  isActive={infoPanel.isActive(item.id)}
                  onChangeThumbnail={(value) => thumbnailSave.changeThumbnail(item.id, value)}
                  isSavingThumbnail={thumbnailSave.isSavingThumbnail}
                  move={{
                    targets: detail.moveTargets,
                    onOpen: detail.loadMoveTargets,
                    scope: 'library',
                    isMoving: detail.isMoving,
                    onMove: (targetId) => detail.moveTo([item.id], targetId),
                  }}
                  onMenuOpenChange={(isOpen) => isOpen && selection.clear()}
                  onViewInfo={() => infoPanel.open(item)}
                  onDuplicate={() =>
                    copies.run([item.id], () => detail.actions.duplicate([item.id]))
                  }
                  onRename={(name) => detail.actions.rename(item.id, name)}
                  onDelete={() => detail.actions.remove([item.id], { name: item.name })}
                />
              ))}
            </AssetGrid>
          </AssetInfiniteScroll>
        )}
      </AssetPageFrame>
    </MoveTargetsProvider>
  );
}
