import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import type { CharacterFolderRecord, CharacterListEntry } from '@/types/character.types';
import type { TagRecord } from '@/types/library.types';
import { CHARACTER_QUERY_KEY } from '@/hooks/character/invalidateCharacterSurfaces';
import { characterFolderQueryKey } from '@/hooks/character/useCharacterFolder';

type Pages = InfiniteData<{ items: CharacterListEntry[] }>;

const editLists = (
  queryClient: QueryClient,
  edit: (items: CharacterListEntry[]) => CharacterListEntry[],
) => {
  queryClient.setQueriesData<Pages>({ queryKey: [CHARACTER_QUERY_KEY, 'list'] }, (data) =>
    data
      ? { ...data, pages: data.pages.map((page) => ({ ...page, items: edit(page.items) })) }
      : data,
  );
  queryClient.invalidateQueries({ queryKey: [CHARACTER_QUERY_KEY], refetchType: 'none' });
};

/** Writes a folder or character the API just returned into the lists already loaded. */
export function patchCharacterEntry(queryClient: QueryClient, updated: CharacterListEntry) {
  editLists(queryClient, (items) =>
    items.map((entry) =>
      entry.id === updated.id && entry.type === updated.type
        ? ({ ...entry, ...updated } as CharacterListEntry)
        : entry,
    ),
  );
}

/** Writes the tag set the API just stored into the entry already loaded, and into the folder's own record. */
export function patchCharacterTags(
  queryClient: QueryClient,
  target: Pick<CharacterListEntry, 'id' | 'type'>,
  tags: TagRecord[],
) {
  if (target.type === 'FOLDER') {
    queryClient.setQueryData<CharacterFolderRecord>(characterFolderQueryKey(target.id), (folder) =>
      folder ? { ...folder, tags } : folder,
    );
  }
  editLists(queryClient, (items) =>
    items.map((entry) =>
      entry.id === target.id && entry.type === target.type ? { ...entry, tags } : entry,
    ),
  );
}

/** Drops deleted or moved-away entries from the lists already loaded. */
export function removeCharacterEntries(
  queryClient: QueryClient,
  gone: { folders?: number[]; characters?: number[] },
) {
  const folders = new Set(gone.folders);
  const characters = new Set(gone.characters);
  editLists(queryClient, (items) =>
    items.filter((entry) =>
      entry.type === 'FOLDER' ? !folders.has(entry.id) : !characters.has(entry.id),
    ),
  );
}
