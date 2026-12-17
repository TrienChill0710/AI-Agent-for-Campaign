'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { CHARACTER_QUERY_KEY } from '@/hooks/character/invalidateCharacterSurfaces';
import { fetchCharacterRoot, fetchFolderCharacters } from '@/lib/services/character.service';
import type { CharacterMatches } from '@/types/character.types';
import { toCharacterItem } from '@/utils/character.util';

const NO_MATCHES: CharacterMatches = { folders: [], artworks: [] };

export function useCharacterSearch(query: string, folderId?: number) {
  const keyword = query.trim();

  const { data, isLoading, isError } = useQuery({
    queryKey: [CHARACTER_QUERY_KEY, 'search', folderId ?? 'root', keyword],
    queryFn: () =>
      folderId === undefined
        ? fetchCharacterRoot({ search: keyword, limit: 20 })
        : fetchFolderCharacters(folderId, { search: keyword, limit: 20 }),
    enabled: keyword.length > 0,
    placeholderData: (previous) => previous,
  });

  return useMemo<CharacterMatches>(() => {
    if (!keyword || !data)
      return { ...NO_MATCHES, isLoading: keyword.length > 0 && isLoading, isError };
    const items = data.items.map(toCharacterItem);
    return {
      folders: items
        .filter((item) => item.kind === 'folder')
        .map((folder) => ({ folder, artworkCount: folder.artworkCount ?? 0 })),
      artworks: items
        .filter((item) => item.kind === 'artwork')
        .map((artwork) => ({ artwork, folderId: artwork.folderId ?? undefined })),
    };
  }, [data, keyword, isLoading, isError]);
}
