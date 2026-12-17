'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { findItemInLists } from '@/hooks/assets/patchItemInLists';
import { fetchLibrary } from '@/lib/services/library.service';
import type { LibraryRecord } from '@/types/library.types';

export const libraryDetailQueryKey = (id: number | string) => ['libraries', 'detail', String(id)];

const STALE_TIME = 60_000;

/**
 * A library opened from its list is already known, so it is read from there and only
 * requested when the page was opened directly.
 */
export function useLibrary(id: number | string) {
  const queryClient = useQueryClient();
  const fromList = findItemInLists<LibraryRecord>(queryClient, 'libraries', 'libraries', id);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: libraryDetailQueryKey(id),
    queryFn: () => fetchLibrary(id),
    enabled: id !== '' && id !== undefined && id !== null,
    initialData: fromList?.item,
    initialDataUpdatedAt: fromList?.updatedAt,
    staleTime: STALE_TIME,
  });

  return { library: data, isLoading, isError, error, refetch };
}
