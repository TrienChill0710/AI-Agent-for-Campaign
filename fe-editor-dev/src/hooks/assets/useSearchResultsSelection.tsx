'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import AssetSelectionFooter from '@/components/assets/AssetSelectionFooter';
import MoveTargetFolder from '@/components/assets/MoveTargetFolder';
import { searchResultKey } from '@/components/assets/SearchResultInfoPanel';
import { MoveTargetsProvider } from '@/components/library/MoveTargetsContext';
import type { MoveTarget } from '@/components/library/MoveToLibraryPanel';
import toast from '@/components/system/Toast/Toast';
import { assetPageLimit } from '@/constants/assets.constant';
import type { AssetListSearch } from '@/hooks/assets/useAssetListSearch';
import { useAssetBulkSelection } from '@/hooks/assets/useAssetBulkSelection';
import { deleteCopy, useConfirmDelete } from '@/hooks/assets/useConfirmDelete';
import { useCollectionList } from '@/hooks/collection/useCollectionList';
import { useLibraryList } from '@/hooks/library/useLibraryList';
import type { AssetListSearchRow } from '@/lib/services/assetListSearch.service';
import { moveAssets, moveCollections } from '@/lib/services/assetMove.service';
import { createCliparts, deleteClipart } from '@/lib/services/clipart.service';
import { deleteColor, duplicateColor } from '@/lib/services/color.service';
import { deleteCollection, duplicateCollection } from '@/lib/services/collection.service';
import { deleteLibrary, duplicateLibrary } from '@/lib/services/library.service';
import { createFonts, deleteFont } from '@/lib/services/font.service';
import { createPatterns, deletePattern } from '@/lib/services/pattern.service';
import { createVectors, deleteVector } from '@/lib/services/vector.service';
import type { MovableAssetType } from '@/types/assetMove.types';
import type { CreateClipartItem } from '@/types/library.types';
import { withCount } from '@/utils/assetSearch.util';
import { duplicatedMessage, duplicateName } from '@/utils/duplicate.utils';
import { mediaUrls } from '@/utils/libraryAsset.util';

type Id = number | string;

const ITEM_WRITES: Record<
  string,
  {
    remove: (libraryId: Id, collectionId: Id, id: Id) => Promise<unknown>;
    create?: (libraryId: Id, collectionId: Id, items: CreateClipartItem[]) => Promise<unknown>;
  }
> = {
  clipart: { remove: deleteClipart, create: createCliparts },
  vector: { remove: deleteVector, create: createVectors },
  font: { remove: deleteFont, create: createFonts },
  pattern: { remove: deletePattern, create: createPatterns },
  color: { remove: deleteColor },
};

const removeRow = (row: AssetListSearchRow) => {
  if (row.kind === 'library') return deleteLibrary(row.id);
  return row.kind === 'collection'
    ? deleteCollection(row.libraryId ?? 0, row.id)
    : ITEM_WRITES[row.assetType].remove(row.libraryId ?? 0, row.collectionId ?? 0, row.id);
};

const duplicateRow = (row: AssetListSearchRow) => {
  if (row.kind === 'library') return duplicateLibrary(row.id);
  if (row.kind === 'collection') return duplicateCollection(row.libraryId ?? 0, row.id);
  const name = duplicateName(row.name, [row.name]);
  const create = ITEM_WRITES[row.assetType].create;
  if (!create) return duplicateColor(row.libraryId ?? 0, row.collectionId ?? 0, row.id, name);
  if (!row.media) return Promise.reject(new Error('Nothing to copy'));
  return create(row.libraryId ?? 0, row.collectionId ?? 0, [
    {
      name,
      mediaId: row.media.id,
      ...(row.thumbnailMedia ? { thumbnailMediaId: row.thumbnailMedia.id } : {}),
    },
  ]);
};

const groupBy = (rows: AssetListSearchRow[], key: (row: AssetListSearchRow) => number) => {
  const groups = new Map<number, AssetListSearchRow[]>();
  for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), row]);
  return groups;
};

export function useSearchResultsSelection(search: AssetListSearch, itemNoun: string) {
  const queryClient = useQueryClient();
  const selection = useAssetBulkSelection<string>();
  const { confirm, close } = useConfirmDelete();
  const [isBusy, setIsBusy] = useState(false);
  const [wantsTargets, setWantsTargets] = useState(false);
  const [targetSearch, setTargetSearch] = useState('');

  const picked = search.rows.filter((row) => selection.selectedIds.includes(searchResultKey(row)));
  const kinds = new Set(picked.map((row) => row.kind));
  const isCollections = kinds.size === 1 && kinds.has('collection');
  const itemLibraries = new Set(picked.map((row) => row.libraryId));
  const canMove =
    kinds.size === 1 && !kinds.has('library') && (isCollections || itemLibraries.size === 1);
  const sources = new Set(picked.map((row) => (isCollections ? row.libraryId : row.collectionId)));
  const itemLibraryId = !isCollections ? (picked[0]?.libraryId ?? 0) : 0;

  const libraries = useLibraryList({
    type: search.type,
    limit: assetPageLimit,
    search: targetSearch,
    enabled: wantsTargets && canMove && isCollections,
  });
  const collections = useCollectionList({
    libraryId: itemLibraryId,
    limit: assetPageLimit,
    search: targetSearch,
    enabled: wantsTargets && canMove && !isCollections && itemLibraryId > 0,
  });
  const onlySource = sources.size === 1 ? [...sources][0] : undefined;

  const targets = useMemo<MoveTarget[]>(
    () =>
      isCollections
        ? libraries.libraries
            .filter((library) => library.id !== onlySource)
            .map((library) => ({
              id: library.id,
              name: library.name,
              previews: mediaUrls(library.previewItems),
            }))
        : collections.collections
            .filter((collection) => collection.id !== onlySource)
            .map((collection) => ({
              id: collection.id,
              name: collection.name,
              subtitle: withCount(collection.itemsCount, itemNoun),
              thumbnail: (
                <MoveTargetFolder
                  images={mediaUrls(collection.previewItems)}
                  thumbnail={collection.thumbnailMedia?.fileUrl}
                />
              ),
            })),
    [isCollections, libraries.libraries, collections.collections, onlySource, itemNoun],
  );
  const paging = isCollections ? libraries : collections;

  const refresh = () => queryClient.invalidateQueries();
  const run = async (write: () => Promise<void>) => {
    setIsBusy(true);
    try {
      await write();
    } finally {
      setIsBusy(false);
      void refresh();
    }
  };

  const nounOf = (row?: AssetListSearchRow) =>
    row?.kind === 'library' ? 'library' : row?.kind === 'collection' ? 'collection' : itemNoun;

  const remove = () =>
    confirm({
      title:
        picked.length > 1 ? `Delete ${picked.length} items?` : `Delete this ${nounOf(picked[0])}?`,
      description:
        picked.length > 1
          ? deleteCopy('', `${picked.length} selected items`)
          : deleteCopy(nounOf(picked[0]), picked[0]?.name),
      onConfirm: () =>
        run(async () => {
          const results = await Promise.allSettled(picked.map(removeRow));
          const failed = results.filter((result) => result.status === 'rejected').length;
          if (failed)
            toast.danger(`Deleted ${picked.length - failed}/${picked.length}. ${failed} failed.`);
          else toast.success(picked.length > 1 ? `${picked.length} items deleted` : 'Deleted');
          selection.exit();
          close();
        }),
    });

  const duplicate = () => {
    if (!picked.length) return;
    void run(async () => {
      const results = await Promise.allSettled(picked.map(duplicateRow));
      const failed = results.filter((result) => result.status === 'rejected').length;
      if (failed === picked.length) toast.danger('Failed to duplicate. Please try again.');
      else if (failed)
        toast.danger(`Duplicated ${picked.length - failed}/${picked.length}. ${failed} failed.`);
      else
        toast.success(
          picked.length > 1
            ? `${picked.length} items duplicated`
            : duplicatedMessage(1, nounOf(picked[0])),
        );
      if (failed < picked.length) selection.exit();
    });
  };

  const move = async (targetId: Id) => {
    let moved = false;
    await run(async () => {
      const groups = groupBy(picked, (row) =>
        isCollections ? (row.libraryId ?? 0) : (row.collectionId ?? 0),
      );
      const results = await Promise.allSettled(
        [...groups].map(([sourceId, rows]) =>
          isCollections
            ? moveCollections(sourceId, {
                collectionIds: rows.map((row) => row.id),
                targetLibraryId: Number(targetId),
              })
            : moveAssets(rows[0].assetType as MovableAssetType, itemLibraryId, sourceId, {
                assetIds: rows.map((row) => row.id),
                targetCollectionId: Number(targetId),
              }),
        ),
      );
      moved = results.every((result) => result.status === 'fulfilled');
      if (moved) toast.success('Move successful', 'Your object has been moved.');
      else toast.danger('Failed to move. Please try again.');
    });
    return moved;
  };

  const cardOrder = search.rows.map(searchResultKey);

  return {
    isSelectionMode: selection.isSelectionMode,
    cardSelection: (row: AssetListSearchRow) =>
      selection.cardSelection(searchResultKey(row), cardOrder),
    footer: (
      <MoveTargetsProvider
        value={{
          hasNextPage: Boolean(paging.hasNextPage),
          isFetchingNextPage: paging.isFetchingNextPage,
          fetchNextPage: () => void paging.fetchNextPage(),
          onSearch: setTargetSearch,
        }}
      >
        <AssetSelectionFooter
          selection={selection}
          onDelete={remove}
          onDuplicate={duplicate}
          move={{
            targets,
            onMove: move,
            isMoving: isBusy,
            scope: isCollections ? 'library' : 'collection',
            onOpen: () => setWantsTargets(true),
          }}
          isBusy={isBusy}
          isMoveDisabled={!canMove}
        />
      </MoveTargetsProvider>
    ),
  };
}

export type SearchResultsSelection = ReturnType<typeof useSearchResultsSelection>;
