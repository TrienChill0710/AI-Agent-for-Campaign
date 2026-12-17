'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import { dropCollectionQueries } from '@/hooks/collection/dropCollectionQueries';
import { refreshListOnly } from '@/hooks/collection/invalidateCollectionSurfaces';
import { moveCollections } from '@/lib/services/assetMove.service';
import {
  destinationGoneMessage,
  isDestinationGone,
  MOVE_FAILED,
  MOVE_TOO_MANY,
  isWithinMoveLimit,
  refreshMoveDestinations,
  uniqueIds,
} from '@/utils/assetMove.util';

interface UseMoveCollectionsOptions {
  libraryId: number | string;
  onMoved?: (movedIds: number[]) => void;
}

/** Sends collections to another library of the same asset type. */
export function useMoveCollections({ libraryId, onMoved }: UseMoveCollectionsOptions) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationKey: ['move-collections', String(libraryId), 'no-message'],
    mutationFn: ({
      ids,
      targetLibraryId,
    }: {
      ids: Array<number | string>;
      targetLibraryId: number | string;
    }) =>
      moveCollections(libraryId, {
        collectionIds: uniqueIds(ids),
        targetLibraryId: Number(targetLibraryId),
      }),
    onSuccess: (moved, { ids }) => {
      dropCollectionQueries(queryClient, libraryId, moved);
      refreshListOnly(queryClient);
      const requested = uniqueIds(ids).length;
      // US-13D moves one, US-13E a batch; each has its own copy.
      if (moved.length < requested) {
        toast.danger(
          `Moved ${moved.length}/${requested} collections. ${requested - moved.length} failed.`,
        );
      } else if (moved.length === 1) {
        toast.success('Move successful', 'Your object has been moved.');
      } else {
        toast.success(`Moved ${moved.length} collections successfully.`);
      }
      onMoved?.(moved);
    },
    onError: (error) => {
      if (isDestinationGone(error)) {
        toast.danger(destinationGoneMessage('library'));
        refreshMoveDestinations(queryClient);
        return;
      }
      toast.danger(MOVE_FAILED);
    },
  });

  /** Resolves true once the move landed, so the caller can close its popover. */
  const move = async (ids: Array<number | string>, targetLibraryId: number | string) => {
    if (!isWithinMoveLimit(ids)) {
      toast.danger(MOVE_TOO_MANY);
      return false;
    }

    try {
      await mutation.mutateAsync({ ids, targetLibraryId });
      return true;
    } catch {
      return false;
    }
  };

  return { move, isPending: mutation.isPending };
}
