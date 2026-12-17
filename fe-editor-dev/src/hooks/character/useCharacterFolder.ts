'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CHARACTER_QUERY_KEY } from '@/hooks/character/invalidateCharacterSurfaces';
import { fetchCharacterFolder } from '@/lib/services/character.service';
import type { CharacterFolderRecord, CharacterListEntry } from '@/types/character.types';

export const characterFolderQueryKey = (id: number) => [CHARACTER_QUERY_KEY, 'folder', String(id)];

const STALE_TIME = 60_000;

/** A folder opened from the root list is already known, so it is read from there. */
export function useCharacterFolder(id: number) {
  const queryClient = useQueryClient();
  let fromList: { folder: CharacterFolderRecord; updatedAt: number } | undefined;
  for (const query of queryClient
    .getQueryCache()
    .findAll({ queryKey: [CHARACTER_QUERY_KEY, 'list', 'root'] })) {
    const pages = (query.state.data as { pages?: Array<{ items: CharacterListEntry[] }> })?.pages;
    const folder = pages
      ?.flatMap((page) => page.items)
      .find((entry) => entry.type === 'FOLDER' && entry.id === id);
    if (folder) {
      fromList = { folder: folder as CharacterFolderRecord, updatedAt: query.state.dataUpdatedAt };
      break;
    }
  }

  const { data, isLoading } = useQuery({
    queryKey: characterFolderQueryKey(id),
    queryFn: () => fetchCharacterFolder(id),
    enabled: Number.isFinite(id) && id > 0,
    initialData: fromList?.folder,
    initialDataUpdatedAt: fromList?.updatedAt,
    staleTime: STALE_TIME,
  });

  return { folder: data, isLoading };
}
