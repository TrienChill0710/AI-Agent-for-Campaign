'use client';

import { useQuery } from '@tanstack/react-query';
import { CLIPART_QUERY_KEY } from '@/hooks/clipart/invalidateClipartSurfaces';
import { fetchClipart } from '@/lib/services/clipart.service';
import type { ClipartRecord } from '@/types/library.types';

export const clipartDetailQueryKey = (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
) => [CLIPART_QUERY_KEY, 'detail', String(libraryId), String(collectionId), String(id)];

interface UseClipartOptions {
  enabled?: boolean;
  /** Shown until the detail arrives, e.g. the row a list already holds. */
  placeholderData?: () => ClipartRecord | undefined;
}

export function useClipart(
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
  { enabled = true, placeholderData }: UseClipartOptions = {},
) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: clipartDetailQueryKey(libraryId, collectionId, id),
    queryFn: () => fetchClipart(libraryId, collectionId, id),
    enabled,
    placeholderData,
  });

  return { clipart: data, isLoading, isError, error, refetch };
}
