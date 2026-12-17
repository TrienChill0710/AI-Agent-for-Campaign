'use client';

import { useRouter } from 'next/navigation';
import { Fragment, type ReactNode } from 'react';
import PaletteCard from '@/components/color/PaletteCard';
import { paletteFolderTiles } from '@/components/color/PaletteStripes';
import { useChangeCollectionThumbnail } from '@/hooks/collection/useChangeCollectionThumbnail';
import { useCollection } from '@/hooks/collection/useCollection';
import { useLibrary } from '@/hooks/library/useLibrary';
import { cropFromRecord } from '@/utils/thumbnailFields.util';
import { AssetCardUniformMedia } from '@/components/assets/AssetCard';
import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import AssetCollectionCard from '@/components/assets/AssetCollectionCard';
import AssetFolderCard from '@/components/assets/AssetFolderCard';
import AssetGrid from '@/components/assets/AssetGrid';
import AssetGridSkeleton from '@/components/assets/AssetGridSkeleton';
import AssetInfiniteScroll from '@/components/assets/AssetInfiniteScroll';
import AssetItemCard from '@/components/assets/AssetItemCard';
import { itemThumbnailFileRule } from '@/components/library/ChangeThumbnailModal';
import EmptyState from '@/components/common/EmptyState';
import type { AssetListSearch } from '@/hooks/assets/useAssetListSearch';
import { useCollectionCardActions } from '@/hooks/assets/useCollectionCardActions';
import { useLibraryCardActions } from '@/hooks/assets/useLibraryCardActions';
import type { SearchResultsSelection } from '@/hooks/assets/useSearchResultsSelection';
import type { CardSelection } from '@/components/assets/AssetCard';
import { useSearchResultItemActions } from '@/hooks/assets/useSearchResultItemActions';
import { useSkeletonTiming } from '@/hooks/assets/useSkeletonTiming';
import { useResultCollectionMove, useResultItemMove } from '@/hooks/assets/useSearchResultMove';
import { MoveTargetsProvider } from '@/components/library/MoveTargetsContext';
import type { MovableAssetType } from '@/types/assetMove.types';
import type { AssetListSearchRow } from '@/lib/services/assetListSearch.service';
import type { AssetCollectionItem } from '@/components/assets/AssetCollectionCard';
import type { AssetType } from '@/types/library.types';
import { withCount } from '@/utils/assetSearch.util';
import { mediaUrls } from '@/utils/libraryAsset.util';
import { type SearchResultsInfo, searchResultKey } from '@/components/assets/SearchResultInfoPanel';

function ResultCollectionCard({
  type,
  itemNoun,
  libraryId,
  item,
  href,
  isInfoOpen,
  isActive,
  onViewInfo,
  selection,
}: {
  type: AssetType;
  itemNoun: string;
  libraryId: number;
  item: AssetCollectionItem;
  href: string;
  isInfoOpen: boolean;
  isActive: boolean;
  onViewInfo: () => void;
  selection?: CardSelection;
}) {
  const actions = useCollectionCardActions(libraryId);
  const moving = useResultCollectionMove(type as MovableAssetType, libraryId, item.id);
  return (
    <MoveTargetsProvider value={moving.source}>
      <AssetCollectionCard
        move={moving.move}
        item={item}
        href={href}
        isInfoOpen={isInfoOpen}
        isActive={isActive}
        onViewInfo={onViewInfo}
        selection={selection}
        thumbnailPicker={
          type === 'color'
            ? undefined
            : {
                noun: itemNoun,
                collectionName: item.name,
                source: { type, libraryId, collectionId: item.id },
              }
        }
        onRename={(name) => actions.rename(item.id, name)}
        onDuplicate={() => void actions.duplicate([item.id]).catch(() => undefined)}
        onDelete={() => actions.remove([item.id], { name: item.name })}
      />
    </MoveTargetsProvider>
  );
}

function ResultPaletteCard({
  type,
  libraryId,
  row,
  href,
  isInfoOpen,
  isActive,
  onViewInfo,
  selection,
}: {
  type: AssetType;
  libraryId: number;
  row: AssetListSearchRow;
  href: string;
  isInfoOpen: boolean;
  isActive: boolean;
  onViewInfo: () => void;
  selection?: CardSelection;
}) {
  const { collection } = useCollection(libraryId, row.id);
  const actions = useCollectionCardActions(libraryId);
  const thumbnail = useChangeCollectionThumbnail({ libraryId });
  const moving = useResultCollectionMove(type as MovableAssetType, libraryId, row.id);
  return (
    <MoveTargetsProvider value={moving.source}>
      <PaletteCard
        move={moving.move}
        item={{
          id: row.id,
          name: row.name,
          colors: collection?.colorCodes ?? [],
          thumbnailUrl: collection?.thumbnailMedia?.fileUrl,
          thumbnailCrop: cropFromRecord(collection),
          itemsCount: row.itemsCount,
        }}
        href={href}
        isInfoOpen={isInfoOpen}
        isActive={isActive}
        onViewInfo={onViewInfo}
        selection={selection}
        onChangeThumbnail={(value) => thumbnail.changeThumbnail(row.id, value)}
        isSavingThumbnail={thumbnail.isSavingThumbnail}
        onRename={(name) => actions.rename(row.id, name)}
        onDuplicate={() => void actions.duplicate([row.id]).catch(() => undefined)}
        onDelete={() => actions.remove([row.id], { name: row.name })}
      />
    </MoveTargetsProvider>
  );
}

function ColorLibraryTiles({
  id,
  children,
}: {
  id: number;
  children: (tiles?: ReactNode[]) => ReactNode;
}) {
  const { library } = useLibrary(id);
  return children(paletteFolderTiles(id, library?.colorCodes));
}

function ResultItemCard({
  row,
  itemNoun,
  fit,
  isActive,
  onPress,
  onViewInfo,
  selection,
}: {
  row: AssetListSearchRow;
  itemNoun: string;
  fit?: 'contain' | 'cover';
  isActive: boolean;
  onPress: () => void;
  onViewInfo: () => void;
  selection?: CardSelection;
}) {
  const actions = useSearchResultItemActions(row, itemNoun);
  const moving = useResultItemMove(
    row.assetType as MovableAssetType,
    row.libraryId ?? 0,
    row.collectionId ?? 0,
    row.id,
    itemNoun,
    fit,
  );
  return (
    <MoveTargetsProvider value={moving.source}>
      <AssetItemCard
        move={moving.move}
        item={{
          id: row.id,
          name: row.name,
          imageUrl: row.media?.fileUrl ?? row.thumbnailMedia?.fileUrl,
          thumbnailUrl: row.thumbnailMedia?.fileUrl ?? row.media?.fileUrl,
          sourceImageUrl: row.media?.fileUrl,
          fit,
        }}
        isActive={isActive}
        onPress={onPress}
        onViewInfo={onViewInfo}
        selection={selection}
        onRename={actions.rename}
        onDuplicate={actions.duplicate}
        onChangeThumbnail={actions.changeThumbnail}
        thumbnailFileRule={itemThumbnailFileRule(row.assetType)}
        onReplace={actions.replace}
        replaceAccept={actions.replaceAccept}
        onDelete={actions.remove}
      />
    </MoveTargetsProvider>
  );
}

interface AssetSearchResultsGridProps {
  search: AssetListSearch;
  itemNoun: string;
  fit?: 'contain' | 'cover';
  libraryHref: (libraryId: number) => string;
  collectionHref: (libraryId: number, collectionId: number) => string;
  info?: SearchResultsInfo;
  selection?: SearchResultsSelection;
}

export default function AssetSearchResultsGrid({
  search,
  itemNoun,
  fit,
  libraryHref,
  collectionHref,
  info,
  selection,
}: AssetSearchResultsGridProps) {
  const router = useRouter();
  const libraryActions = useLibraryCardActions(search.type, (id) => libraryHref(Number(id)));
  const skeletonTiming = useSkeletonTiming(search.isLoading);

  if (skeletonTiming.isPending) {
    return skeletonTiming.showSkeleton ? <AssetGridSkeleton level='collections' /> : null;
  }
  if (search.isError) {
    return <EmptyState icon={FolderEmpty} label='Search failed. Please try again.' />;
  }
  if (search.rows.length === 0) return <EmptyState icon={FolderEmpty} label='No results found' />;

  const onlyItems = search.rows.every((row) => row.kind === 'item');

  const isInfoOpen = (info?.isOpen ?? false) && !selection?.isSelectionMode;

  const cardOf = (row: AssetListSearchRow) => {
    const previews = mediaUrls(row.previewItems);
    const libraryId = row.libraryId ?? 0;
    const isActive = info?.selectedKey === searchResultKey(row);
    const viewInfo = () => info?.select(row);

    if (row.kind === 'library') {
      const folder = (tiles?: ReactNode[]) => (
        <AssetFolderCard
          item={{
            id: row.id,
            name: row.name,
            countLabel: withCount(row.collectionsCount ?? 0, 'collection'),
            previews,
            tiles,
            fit,
          }}
          href={libraryHref(row.id)}
          selection={selection?.cardSelection(row)}
          onRename={(name) => libraryActions.rename(row.id, name)}
          onDuplicate={() => void libraryActions.duplicate(row.id).catch(() => undefined)}
          onDelete={() => libraryActions.remove(row.id, row.name)}
        />
      );
      const card =
        search.type === 'color' ? (
          <ColorLibraryTiles id={row.id}>{folder}</ColorLibraryTiles>
        ) : (
          folder()
        );
      return (
        <div
          className='contents'
          onClickCapture={
            isInfoOpen
              ? (event) => {
                  const target = event.target as HTMLElement;
                  if (target.closest('[aria-haspopup], [role="menuitem"]')) return;
                  event.preventDefault();
                  event.stopPropagation();
                }
              : undefined
          }
        >
          {card}
        </div>
      );
    }

    const href =
      row.kind === 'collection'
        ? collectionHref(libraryId, row.id)
        : collectionHref(libraryId, row.collectionId ?? 0);
    const open = () => router.push(href);

    return (
      <div
        className='contents'
        onDoubleClick={
          isInfoOpen && (row.kind === 'item' ? !search.isInCollection : search.type === 'color')
            ? open
            : undefined
        }
      >
        {row.kind === 'collection' && search.type === 'color' ? (
          <ResultPaletteCard
            type={search.type}
            libraryId={libraryId}
            row={row}
            href={href}
            isInfoOpen={isInfoOpen}
            isActive={isActive}
            onViewInfo={viewInfo}
            selection={selection?.cardSelection(row)}
          />
        ) : row.kind === 'collection' ? (
          <ResultCollectionCard
            type={search.type}
            itemNoun={itemNoun}
            libraryId={libraryId}
            item={{
              id: row.id,
              name: row.name,
              countLabel: withCount(row.itemsCount ?? 0, itemNoun),
              previews,
              fit,
            }}
            href={href}
            isInfoOpen={isInfoOpen}
            isActive={isActive}
            onViewInfo={viewInfo}
            selection={selection?.cardSelection(row)}
          />
        ) : (
          <ResultItemCard
            row={row}
            itemNoun={itemNoun}
            fit={fit}
            isActive={isActive}
            onPress={isInfoOpen || search.isInCollection ? viewInfo : open}
            onViewInfo={viewInfo}
            selection={selection?.cardSelection(row)}
          />
        )}
      </div>
    );
  };

  return (
    <AssetInfiniteScroll {...search.paging}>
      {onlyItems ? (
        <AssetGrid columns='item'>
          {search.rows.map((row) => (
            <Fragment key={`${row.kind}-${row.id}`}>{cardOf(row)}</Fragment>
          ))}
        </AssetGrid>
      ) : (
        <AssetCardUniformMedia value>
          <AssetGrid columns='card'>
            {search.rows.map((row) => (
              <Fragment key={`${row.kind}-${row.id}`}>{cardOf(row)}</Fragment>
            ))}
          </AssetGrid>
        </AssetCardUniformMedia>
      )}
    </AssetInfiniteScroll>
  );
}
