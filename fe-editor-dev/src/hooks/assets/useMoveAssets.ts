'use client';

import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { moveAssets } from '@/lib/services/assetMove.service';
import type { MovableAssetType } from '@/types/assetMove.types';
import {
  destinationGoneMessage,
  isDestinationGone,
  MOVE_FAILED,
  MOVE_TOO_MANY,
  isWithinMoveLimit,
  refreshMoveDestinations,
  uniqueIds,
} from '@/utils/assetMove.util';

const ITEM_QUERY_KEY: Record<MovableAssetType, string> = {
  clipart: 'cliparts',
  vector: 'vectors',
  font: 'fonts',
  pattern: 'patterns',
  color: 'colors',
};

/**
 * Only the list the items left is reloaded now; everything else that counts or previews
 * them is marked stale and reloads when its screen is next opened.
 */
function refreshAfterMove(
  queryClient: QueryClient,
  type: MovableAssetType,
  collectionId: number | string,
) {
  const itemKey = ITEM_QUERY_KEY[type];
  const isSourceList = (key: readonly unknown[]) =>
    key[0] === itemKey &&
    key[1] === 'list' &&
    String((key[2] as { collectionId?: unknown } | undefined)?.collectionId) ===
      String(collectionId);

  queryClient.invalidateQueries({
    predicate: ({ queryKey }) => {
      if (isSourceList(queryKey)) return false;
      const key = queryKey[0];
      if (typeof key === 'string') {
        return key === itemKey || key === 'collections' || key === 'libraries';
      }
      const id = (key as { _id?: string } | undefined)?._id;
      return !!id && /^(collection|library|clipart|vector|font|pattern|color)Controller/.test(id);
    },
    refetchType: 'none',
  });
  queryClient.invalidateQueries({ predicate: ({ queryKey }) => isSourceList(queryKey) });
}

const MOVE_COPY: Partial<
  Record<
    MovableAssetType,
    { failed: (count: number) => string; movedMany: (count: number) => string }
  >
> = {
  pattern: {
    failed: (count) => `Failed to move ${count > 1 ? 'patterns' : 'pattern'}. Please try again.`,
    movedMany: (count) => `${count} patterns moved`,
  },
};

interface UseMoveAssetsOptions {
  type: MovableAssetType;
  libraryId: number | string;
  collectionId: number | string;
  onMoved?: () => void;
  movedOneMessage?: (targetCollectionId: number | string) => string;
}

/** Sends items to another collection; the API keeps them inside one library. */
export function useMoveAssets({
  type,
  libraryId,
  collectionId,
  onMoved,
  movedOneMessage,
}: UseMoveAssetsOptions) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationKey: ['move-assets', type, String(libraryId), String(collectionId), 'no-message'],
    mutationFn: ({
      ids,
      targetCollectionId,
    }: {
      ids: Array<number | string>;
      targetCollectionId: number | string;
    }) =>
      moveAssets(type, libraryId, collectionId, {
        assetIds: uniqueIds(ids),
        targetCollectionId: Number(targetCollectionId),
      }),
    onSuccess: (moved, { ids, targetCollectionId }) => {
      refreshAfterMove(queryClient, type, collectionId);
      const requested = uniqueIds(ids).length;
      if (moved.length < requested) {
        toast.danger(
          `Moved ${moved.length}/${requested} ${type}s. ${requested - moved.length} failed.`,
        );
      } else if (moved.length === 1 && movedOneMessage) {
        toast.success(movedOneMessage(targetCollectionId));
      } else if (moved.length === 1) {
        toast.success('Move successful', 'Your object has been moved.');
      } else {
        toast.success(
          MOVE_COPY[type]?.movedMany(moved.length) ??
            `Moved ${moved.length} ${type}s successfully.`,
        );
      }
      onMoved?.();
    },
    onError: (error, { ids }) => {
      if (isDestinationGone(error)) {
        toast.danger(destinationGoneMessage('collection'));
        refreshMoveDestinations(queryClient);
        return;
      }
      toast.danger(MOVE_COPY[type]?.failed(uniqueIds(ids).length) ?? MOVE_FAILED);
    },
  });

  /** Resolves the ids the API left behind, or null when nothing moved. */
  const moveSome = async (ids: Array<number | string>, targetCollectionId: number | string) => {
    if (!isWithinMoveLimit(ids)) {
      toast.danger(MOVE_TOO_MANY);
      return null;
    }

    try {
      const moved = new Set(await mutation.mutateAsync({ ids, targetCollectionId }));
      return uniqueIds(ids).filter((id) => !moved.has(id));
    } catch {
      return null;
    }
  };

  /** Resolves true once the move landed, so the caller can close its popover. */
  const move = async (ids: Array<number | string>, targetCollectionId: number | string) =>
    (await moveSome(ids, targetCollectionId)) !== null;

  return { move, moveSome, isPending: mutation.isPending };
}
