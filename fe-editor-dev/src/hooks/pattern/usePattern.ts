'use client';

import { useQuery } from '@tanstack/react-query';
import { PATTERN_QUERY_KEY } from '@/hooks/pattern/invalidatePatternSurfaces';
import { fetchPattern } from '@/lib/services/pattern.service';

export const patternDetailQueryKey = (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
) => [PATTERN_QUERY_KEY, 'detail', String(libraryId), String(collectionId), String(id)];

interface UsePatternOptions {
  enabled?: boolean;
}

export function usePattern(
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
  { enabled = true }: UsePatternOptions = {},
) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: patternDetailQueryKey(libraryId, collectionId, id),
    queryFn: () => fetchPattern(libraryId, collectionId, id),
    enabled,
  });

  return { pattern: data, isLoading, isError, error, refetch };
}
