'use client';

import { useSkeletonTiming } from '@/hooks/assets/useSkeletonTiming';
import { PanelRightOpen } from 'lucide-react';
import { useState } from 'react';
import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import AssetInfoPanel from '@/components/assets/AssetInfoPanel';
import AssetInfoPanelMessage from '@/components/assets/AssetInfoPanelMessage';
import AssetGridSkeleton from '@/components/assets/AssetGridSkeleton';
import { assetSwatchGridColumns } from '@/constants/assets.constant';
import { useMiniSidebarColumns } from '@/hooks/assets/useMiniSidebarColumns';
import { useItemsCount } from '@/hooks/assets/useKnownCount';
import AssetPageFrame, {
  AssetAddButton,
  AssetToolbarButton,
} from '@/components/assets/AssetPageFrame';
import { SWATCH_THUMBNAIL_FILE_RULE } from '@/components/library/ChangeThumbnailModal';
import { MoveTargetsProvider } from '@/components/library/MoveTargetsContext';
import AssetSortDropdown from '@/components/assets/AssetSortDropdown';
import PaletteModal from '@/components/color/PaletteModal';
import ColorSwatchCard from '@/components/color/ColorSwatchCard';
import EmptyState from '@/components/common/EmptyState';
import AssetInfiniteScroll from '@/components/assets/AssetInfiniteScroll';
import AssetSearch from '@/components/assets/AssetSearch';
import AssetSelectionFooter from '@/components/assets/AssetSelectionFooter';
import { useCloseOnSelection } from '@/hooks/assets/useCloseOnSelection';
import type { SwatchItem } from '@/interfaces/colorAsset.interface';
import { assetSortOptions } from '@/constants/assets.constant';
import { routesConstant } from '@/constants/router.constant';
import { formatDate } from '@/utils/assetDate.util';
import {
  checkerboard,
  PREVIEW_CHECKER,
  swatchBackdrop,
  swatchThumbnailColor,
} from '@/utils/swatch.util';
import { usePaletteDetail } from '@/views/color/usePaletteDetail';
import { useGridFlip } from '@/hooks/assets/useGridFlip';

interface PaletteDetailViewProps {
  folderId: string;
  paletteId: string;
}

export default function PaletteDetailView({ folderId, paletteId }: PaletteDetailViewProps) {
  const skeletonCount = useItemsCount(folderId, paletteId);
  const palette = usePaletteDetail({ folderId, paletteId });
  const [swatchGrid, setSwatchGrid] = useState<HTMLDivElement | null>(null);
  useGridFlip(swatchGrid);
  const miniColumns = useMiniSidebarColumns(swatchGrid, 'swatch');
  const { infoPanel, selection } = palette;
  useCloseOnSelection(selection.isSelectionMode, infoPanel.close);
  const cardOrder = palette.items.map((item) => item.id);

  const skeletonTiming = useSkeletonTiming(palette.isLoading);
  return (
    <MoveTargetsProvider value={palette.moveSource}>
      <AssetPageFrame
        breadcrumbs={[
          { label: 'Color', href: routesConstant.color },
          { label: palette.folderName, href: routesConstant.colorDetail(folderId) },
          { label: palette.paletteName },
        ]}
        search={
          <AssetSearch
            placeholder='Search color'
            className='w-60'
            isLoading={palette.isQueryLoading}
            isError={palette.isQueryError}
            onQueryChange={palette.setQuery}
            onSubmit={palette.setSearch}
            groups={[
              {
                title: 'Colors',
                results: palette.queryMatches.map((swatch) => ({
                  key: `color-${swatch.id}`,
                  name: swatch.name,
                  thumbnail: <SwatchSearchThumbnail swatch={swatch} />,
                  onSelect: () => infoPanel.open(swatch),
                })),
              },
            ]}
          />
        }
        sort={
          <AssetSortDropdown
            options={assetSortOptions}
            value={palette.sortBy}
            onChange={palette.setSortBy}
          />
        }
        actions={
          <>
            <AssetToolbarButton
              iconElement={<PanelRightOpen size={16} />}
              onPress={infoPanel.toggle}
            >
              Info
            </AssetToolbarButton>
            <div className='ml-0.5'>
              <AssetAddButton onPress={palette.openAdd} />
            </div>
          </>
        }
        isActionsDisabled={selection.isSelectionMode}
        footer={
          <AssetSelectionFooter
            selection={selection}
            onDuplicate={palette.duplicateSelected}
            isBusy={palette.isDuplicating}
            onDelete={palette.removeSelected}
            move={{
              targets: palette.move.targets,
              scope: 'collection',
              isMoving: palette.move.isPending,
              onMove: palette.moveSelected,
              onOpen: palette.move.load,
            }}
          />
        }
        aside={
          infoPanel.showDetail &&
          !selection.isSelectionMode &&
          (infoPanel.info ? (
            <AssetInfoPanel
              {...infoPanel.nameProps}
              thumbnail={{
                preview: (
                  <span
                    role='img'
                    aria-label={`${infoPanel.info.name} thumbnail`}
                    className='absolute inset-0 rounded-xl bg-center bg-cover'
                    style={
                      infoPanel.info.thumbnailUrl
                        ? {
                            background: `url(${infoPanel.info.thumbnailUrl}) center / cover no-repeat, ${checkerboard(PREVIEW_CHECKER)}`,
                          }
                        : { background: swatchBackdrop(infoPanel.info, PREVIEW_CHECKER) }
                    }
                  />
                ),
                source: infoPanel.info.thumbnailUrl,
                onSave: async (value) => {
                  if (infoPanel.info) await palette.changeThumbnail(infoPanel.info.id, value);
                },
                crop: infoPanel.info.thumbnailCrop,
                defaultColor: swatchThumbnailColor(infoPanel.info),
                imageBackdrop: checkerboard(PREVIEW_CHECKER),
                fileRule: SWATCH_THUMBNAIL_FILE_RULE,
                isSaving: palette.isSavingThumbnail,
              }}
              nameErrorLabel='Please type your color name'
              details={[
                { label: 'Date created', value: formatDate(infoPanel.info.createdAt) },
                { label: 'Date modified', value: formatDate(infoPanel.info.updatedAt) },
              ]}
              deleteLabel='Delete color'
              onDelete={() =>
                infoPanel.info &&
                palette.removeColor(infoPanel.info.id, { onRemoved: infoPanel.close })
              }
              onClose={infoPanel.close}
            />
          ) : (
            <AssetInfoPanelMessage onClose={infoPanel.close}>
              Select a color to see the details
            </AssetInfoPanelMessage>
          ))
        }
        scrollClassName='px-5'
        beforeScroll={
          <PaletteModal
            isOpen={palette.isAddOpen}
            onClose={palette.closeAdd}
            onSave={palette.addColors}
            title={palette.paletteName}
          />
        }
      >
        {skeletonTiming.isPending ? (
          skeletonTiming.showSkeleton && (
            <AssetGridSkeleton level='swatches' count={skeletonCount} />
          )
        ) : palette.items.length === 0 ? (
          <EmptyState
            icon={FolderEmpty}
            label={palette.isSearching ? 'No results found' : 'No color yet'}
          />
        ) : (
          <AssetInfiniteScroll
            hasNextPage={palette.paging.hasNextPage}
            isFetchingNextPage={palette.paging.isFetchingNextPage}
            fetchNextPage={palette.paging.fetchNextPage}
          >
            <div
              ref={setSwatchGrid}
              className='relative grid gap-x-4 gap-y-2'
              style={{ gridTemplateColumns: miniColumns ?? assetSwatchGridColumns }}
            >
              {palette.items.map((item) => (
                <ColorSwatchCard
                  key={item.id}
                  item={item}
                  isEditing={palette.activeId === item.id}
                  isActive={infoPanel.isActive(item.id)}
                  selection={selection.cardSelection(item.id, cardOrder)}
                  onMenuOpenChange={(isOpen) => isOpen && selection.clear()}
                  move={{
                    targets: palette.move.targets,
                    scope: 'collection',
                    isMoving: palette.move.isPending,
                    onMove: (targetId) => palette.move.to([item.id], targetId),
                    onOpen: palette.move.load,
                  }}
                  onSelect={() =>
                    infoPanel.showDetail ? infoPanel.open(item) : palette.openSwatch(item.id)
                  }
                  onChange={(patch) => palette.editColor(item.id, patch)}
                  onDuplicate={() => palette.duplicateColor(item.id)}
                  onViewInfo={() => infoPanel.open(item)}
                  onChangeThumbnail={(value) => palette.changeThumbnail(item.id, value)}
                  isSavingThumbnail={palette.isSavingThumbnail}
                  onDelete={() => palette.removeColor(item.id)}
                />
              ))}
            </div>
          </AssetInfiniteScroll>
        )}
      </AssetPageFrame>
    </MoveTargetsProvider>
  );
}

function SwatchSearchThumbnail({ swatch }: { swatch: SwatchItem }) {
  return (
    <div className='relative flex size-14 shrink-0 items-center justify-center rounded-lg border border-(--border-neutral-light) bg-(--background-common-surface)'>
      <span
        aria-hidden
        className='size-9 rounded-full inset-ring-1 inset-ring-(--color-black-alpha-100)'
        style={{ background: swatchBackdrop(swatch) }}
      />
    </div>
  );
}
