'use client';

import { useQuery } from '@tanstack/react-query';
import { searchLibraries } from '@/lib/services/library.service';
import type { AssetType, LibrarySearchMatches } from '@/types/library.types';

const EMPTY_MATCHES: LibrarySearchMatches = { libraries: [], collections: [], items: [] };

export const librarySearchQueryKey = (type: AssetType, text: string) => [
  'libraries',
  'search',
  type,
  text,
];

export function useLibrarySearch(type: AssetType, text: string) {
  const keyword = text.trim();

  const { data, isLoading, isError } = useQuery({
    queryKey: librarySearchQueryKey(type, keyword),
    queryFn: () => searchLibraries(type, keyword),
    enabled: keyword.length > 0,
    placeholderData: (previous) => previous,
  });

  return { matches: data ?? EMPTY_MATCHES, isLoading: keyword.length > 0 && isLoading, isError };
}
