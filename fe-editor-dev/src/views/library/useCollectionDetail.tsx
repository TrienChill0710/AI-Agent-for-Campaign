'use client';

import { refreshMoveTargets } from '@/hooks/collection/invalidateCollectionSurfaces';
import { useRouter } from 'next/navigation';
import toast from '@/components/system/Toast/Toast';
import { useMemo, useState } from 'react';
import type { MoveTarget } from '@/components/library/MoveToLibraryPanel';
import AssetUsagePanel from '@/components/modal/AssetUsagePanel';
import { CLIPART_DEFAULT_SORT } from '@/constants/assets.constant';
import { routesConstant } from '@/constants/router.constant';
import { useClipartList } from '@/hooks/clipart/useClipartList';
import type { ThumbnailValue } from '@/components/library/ChangeThumbnailModal';
import { cropFromRecord } from '@/utils/thumbnailFields.util';
import { useChangeClipartThumbnail } from '@/hooks/clipart/useChangeClipartThumbnail';
import MoveTargetFolder from '@/components/assets/MoveTargetFolder';
import { useClipartSearch } from '@/hooks/clipart/useClipartSearch';
import { useCreateCliparts } from '@/hooks/clipart/useCreateCliparts';
import { useDeleteCliparts } from '@/hooks/clipart/useDeleteCliparts';
import { useUpdateClipart } from '@/hooks/clipart/useUpdateClipart';
import { useCollection } from '@/hooks/collection/useCollection';
import { useCollectionList } from '@/hooks/collection/useCollectionList';
import { useFlashItems } from '@/hooks/character/useFlashItems';
import { useLibrary } from '@/hooks/library/useLibrary';
import { useAddClipartToCollection } from '@/hooks/useAddClipartToCollection.hook';
import { USAGE_LEAD_MANY, useAssetUsageMany } from '@/hooks/useAssetUsage.hook';
import { useAssetBulkSelection } from '@/hooks/assets/useAssetBulkSelection';
import { deleteCopy, useConfirmDelete } from '@/hooks/assets/useConfirmDelete';
import { useQueryClient } from '@tanstack/react-query';
import { useMoveAssets } from '@/hooks/assets/useMoveAssets';
import { useReplaceItemFile } from '@/hooks/assets/useReplaceItemFile';
import { type ClipartItem, useClipartStore } from '@/stores/clipartStore';
import { assetSortQuery } from '@/utils/assetSort.util';
import { duplicateName, duplicatedMessage } from '@/utils/duplicate.utils';
import { clipartImageUrl, mediaUrls } from '@/utils/libraryAsset.util';
import { assetPageLimit } from '@/constants/assets.constant';
import { withCount } from '@/utils/assetSearch.util';

interface UseCollectionDetailOptions {
  libraryId: string;
  collectionId: string;
}

export function useCollectionDetail({ libraryId, collectionId }: UseCollectionDetailOptions) {
  const router = useRouter();
  const setSelection = useClipartStore((state) => state.setSelection);

  const [showDetail, setShowDetail] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState(CLIPART_DEFAULT_SORT);
  const [busyIds, setBusyIds] = useState<number[]>([]);
  const copies = useFlashItems();

  const { library } = useLibrary(libraryId);
  const { collection, isLoading } = useCollection(libraryId, collectionId);
  const {
    cliparts: searchMatches,
    isLoading: isSearching,
    isError: isSearchError,
  } = useClipartSearch(libraryId, collectionId, searchText);
  const {
    cliparts: listCliparts,
    isLoading: isClipartsLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = useClipartList({ libraryId, collectionId, ...assetSortQuery(sortBy) });

  const upload = useAddClipartToCollection({
    libraryId: Number(libraryId),
    collectionId: Number(collectionId),
  });
  // Cliparts move between collections of the same library, as the API allows. The list
  // is only read once Move opens, so the page itself calls just the clipart list.
  const [wantsMoveTargets, setWantsMoveTargets] = useState(false);
  const [moveSearch, setMoveSearch] = useState('');
  const {
    collections: siblings,
    hasNextPage: hasMoreTargets,
    isFetchingNextPage: isFetchingMoreTargets,
    fetchNextPage: fetchMoreTargets,
  } = useCollectionList({
    libraryId,
    limit: assetPageLimit,
    search: moveSearch,
    enabled: wantsMoveTargets,
  });
  const moveTargets = useMemo<MoveTarget[]>(
    () =>
      siblings
        .filter((entry) => String(entry.id) !== String(collectionId))
        .map((entry) => ({
          id: entry.id,
          name: entry.name,
          subtitle: withCount(entry.itemsCount ?? 0, 'clipart'),
          thumbnail: (
            <MoveTargetFolder
              images={mediaUrls(entry.previewItems)}
              thumbnail={entry.thumbnailMedia?.fileUrl}
            />
          ),
        })),
    [siblings, collectionId],
  );

  const move = useMoveAssets({ type: 'clipart', libraryId, collectionId });
  const selection = useAssetBulkSelection();
  const { selectedIds } = selection;

  const cliparts = useMemo<ClipartItem[]>(
    () =>
      listCliparts.map((clipart) => ({
        id: clipart.id,
        collectionId: Number(collectionId),
        name: clipart.name,
        img: clipartImageUrl(clipart),
        sourceImg: clipartImageUrl(clipart),
        thumbnailImg: clipart.thumbnailMedia?.fileUrl,
        thumbnailCrop: cropFromRecord(clipart),
        dateCreated: clipart.createdAt,
        dateModified: clipart.updatedAt,
      })),
    [listCliparts, collectionId],
  );

  const moveSelected = async (targetId: number | string) => {
    const failed = await move.moveSome(selectedIds, targetId);
    if (!failed?.length) return failed !== null;
    selection.exit();
    for (const id of failed) selection.toggle(id, true);
    return false;
  };

  const queryClient = useQueryClient();
  const createCliparts = useCreateCliparts({
    libraryId,
    collectionId,
    failureMessage: 'Failed to duplicate. Please try again.',
  });

  const duplicateCliparts = async (ids: number[]) => {
    const taken = cliparts.map((item) => item.name);
    const payload = ids.flatMap((id) => {
      const source = listCliparts.find((record) => record.id === id);
      if (!source?.media) return [];
      const name = duplicateName(source.name, taken);
      taken.push(name);
      return [
        {
          name,
          mediaId: source.media.id,
          ...(source.thumbnailMedia ? { thumbnailMediaId: source.thumbnailMedia.id } : {}),
        },
      ];
    });
    if (!payload.length) return false;

    setBusyIds(ids);
    try {
      const created = await createCliparts.mutateAsync({ cliparts: payload });
      copies.flash(created.map((record) => record.id));
      toast.success(duplicatedMessage(created.length, 'clipart'));
      return true;
    } catch {
      // The mutation already toasts the failure.
      return false;
    } finally {
      setBusyIds([]);
    }
  };

  const duplicateClipart = (item: ClipartItem) => void duplicateCliparts([item.id]);

  const duplicateSelected = async () => {
    if (await duplicateCliparts(selectedIds)) selection.exit();
  };

  const { confirm, close: closeDeleteModal } = useConfirmDelete();
  const removeClipartMutation = useDeleteCliparts({ libraryId, collectionId });
  const bulkUsage = useAssetUsageMany('clipart', selectedIds);

  const handleBulkDelete = () => {
    const only =
      selectedIds.length === 1 ? cliparts.find((item) => item.id === selectedIds[0]) : undefined;
    return confirm({
      title: only ? 'Delete this clipart?' : `Delete ${selectedIds.length} cliparts?`,
      usage: (
        <AssetUsagePanel
          lead={USAGE_LEAD_MANY.clipart}
          unit='campaigns'
          total={bulkUsage.total}
          items={bulkUsage.items}
        />
      ),
      description: only
        ? deleteCopy('clipart', only.name)
        : deleteCopy('', `${selectedIds.length} selected cliparts`),
      onConfirm: async () => {
        await removeClipartMutation.mutateAsync(selectedIds);
        closePanelIfShowing(selectedIds);
        selection.exit();
        closeDeleteModal();
      },
    });
  };

  const updateClipart = useUpdateClipart({ libraryId });
  const thumbnailMutation = useChangeClipartThumbnail({ libraryId });

  const renameClipart = (item: ClipartItem, name: string) =>
    updateClipart
      .mutateAsync({ collectionId: item.collectionId ?? collectionId, id: item.id, name })
      .then(
        () => true,
        () => false,
      );

  // US-13F EC-18: deleting the clipart the panel shows closes the panel.
  const closePanelIfShowing = (ids: number[]) => {
    const { selection: shown, clearSelection } = useClipartStore.getState();
    if (shown.type !== 'clipart' || !ids.includes(Number(shown.id))) return;
    clearSelection();
    setShowDetail(false);
  };

  const removeClipart = (item: Pick<ClipartItem, 'id' | 'name'>) =>
    confirm({
      title: 'Delete this clipart?',
      description: deleteCopy('clipart', item.name),
      onConfirm: async () => {
        await removeClipartMutation.mutateAsync([item.id]);
        closePanelIfShowing([item.id]);
        closeDeleteModal();
      },
    });

  /** Resolves false when the upload or update failed, so the editor stays open. */
  const changeClipartThumbnail = async (item: ClipartItem, value: ThumbnailValue) => {
    try {
      await thumbnailMutation.mutateAsync({
        collectionId: item.collectionId ?? collectionId,
        id: item.id,
        value,
      });
      return true;
    } catch {
      return false;
    }
  };

  const replaceFile = useReplaceItemFile('clipart', libraryId);
  const replaceClipart = (item: ClipartItem, file: File) =>
    replaceFile.replace({ collectionId: item.collectionId ?? collectionId, id: item.id, file });

  /** "View information" on a card: the panel shows whichever clipart the store points at. */
  const viewClipart = (item: ClipartItem) => {
    setSelection({
      type: 'clipart',
      id: item.id,
      collectionId: item.collectionId ?? Number(collectionId),
      libraryId: Number(libraryId),
    });
    setShowDetail(true);
  };

  /** Picking a search hit selects the clipart and swings the panel open. */
  const openClipart = (id: number) => {
    setSelection({
      type: 'clipart',
      id,
      collectionId: Number(collectionId),
      libraryId: Number(libraryId),
    });
    setShowDetail(true);
  };

  return {
    moveSource: {
      hasNextPage: hasMoreTargets,
      isFetchingNextPage: isFetchingMoreTargets,
      fetchNextPage: fetchMoreTargets,
      onSearch: setMoveSearch,
    },
    collection,
    libraryName: library?.name ?? 'Library',
    isLoading,
    cliparts,
    isBusy: (id: number) => busyIds.includes(id),
    isDuplicating: busyIds.length > 0,
    isFlashing: copies.isFlashing,
    isFirstCopy: copies.isFirst,
    isClipartsLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,

    searchMatches,
    isSearching,
    isSearchError,
    setSearchText,
    openClipart,

    sortBy,
    setSortBy,
    showDetail,
    setShowDetail,

    selection,

    moveTargets,
    loadMoveTargets: () => {
      setWantsMoveTargets(true);
      refreshMoveTargets(queryClient, 'collections', libraryId);
    },
    moveTo: move.move,
    moveSelected,
    isMoving: move.isPending,

    upload,
    duplicateClipart,
    duplicateSelected,
    renameClipart,
    removeClipart,
    changeClipartThumbnail,
    isSavingThumbnail: thumbnailMutation.isPending,
    replaceClipart,
    replaceAccept: replaceFile.accept,
    viewClipart,
    handleBulkDelete,
    goBack: () => router.push(routesConstant.libraryDetail(libraryId)),
  };
}
