'use client';

import { useQuery } from '@tanstack/react-query';
import { PATTERN_QUERY_KEY } from '@/hooks/pattern/invalidatePatternSurfaces';
import { searchPatterns } from '@/lib/services/pattern.service';
import type { PatternRecord } from '@/types/element.types';

const NO_MATCHES: PatternRecord[] = [];

export const patternSearchQueryKey = (
  libraryId: number | string,
  collectionId: number | string,
  text: string,
) => [PATTERN_QUERY_KEY, 'search', String(libraryId), String(collectionId), text];

export function useSearchPatterns(
  libraryId: number | string,
  collectionId: number | string,
  text: string,
) {
  const keyword = text.trim();

  const { data, isLoading, isError } = useQuery({
    queryKey: patternSearchQueryKey(libraryId, collectionId, keyword),
    queryFn: () => searchPatterns(libraryId, collectionId, keyword),
    enabled: keyword.length > 0,
    placeholderData: (previous) => previous,
  });

  return { patterns: data ?? NO_MATCHES, isLoading: keyword.length > 0 && isLoading, isError };
}
