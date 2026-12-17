'use client';

import { useQuery } from '@tanstack/react-query';
import { COLOR_QUERY_KEY } from '@/hooks/color/invalidateColorSurfaces';
import { fetchColor } from '@/lib/services/color.service';

export const colorDetailQueryKey = (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
) => [COLOR_QUERY_KEY, 'detail', String(libraryId), String(collectionId), String(id)];

interface UseColorOptions {
  enabled?: boolean;
}

export function useColor(
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
  { enabled = true }: UseColorOptions = {},
) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: colorDetailQueryKey(libraryId, collectionId, id),
    queryFn: () => fetchColor(libraryId, collectionId, id),
    enabled,
  });

  return { color: data, isLoading, isError, error, refetch };
}
