'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { findItemInLists } from '@/hooks/assets/patchItemInLists';
import { fetchCollection } from '@/lib/services/collection.service';
import type { CollectionRecord } from '@/types/library.types';

export const collectionDetailQueryKey = (libraryId: number | string, id: number | string) => [
  'collections',
  'detail',
  String(libraryId),
  String(id),
];

const STALE_TIME = 60_000;

interface UseCollectionOptions {
  enabled?: boolean;
  /** Shown until the detail arrives, e.g. the row a list already holds. */
  placeholderData?: () => CollectionRecord | undefined;
}

export function useCollection(
  libraryId: number | string,
  id: number | string,
  { enabled = true, placeholderData }: UseCollectionOptions = {},
) {
  const queryClient = useQueryClient();
  // A collection opened from its list is already known, so the list answers before the API does.
  const fromList = findItemInLists<CollectionRecord>(
    queryClient,
    'collections',
    'collections',
    id,
    (queryKey) =>
      String((queryKey[2] as { libraryId?: unknown } | undefined)?.libraryId) === String(libraryId),
  );
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: collectionDetailQueryKey(libraryId, id),
    queryFn: () => fetchCollection(libraryId, id),
    enabled,
    placeholderData,
    initialData: fromList?.item,
    initialDataUpdatedAt: fromList?.updatedAt,
    staleTime: STALE_TIME,
  });

  return { collection: data, isLoading, isError, error, refetch };
}
