import type { QueryClient } from '@tanstack/react-query';
import { TAG_LIST_QUERY_KEY } from '@/hooks/tag/useTagList';
import type { TagRecord } from '@/types/library.types';

type Entry = { tags?: TagRecord[] } & Record<string, unknown>;

const retag = (entry: unknown, edit: (tags: TagRecord[]) => TagRecord[]) => {
  const record = entry as Entry | null;
  return record && Array.isArray(record.tags) ? { ...record, tags: edit(record.tags) } : entry;
};

export function syncTagChange(queryClient: QueryClient, edit: (tags: TagRecord[]) => TagRecord[]) {
  queryClient.setQueriesData<unknown>({ queryKey: ['collections'] }, (data: unknown) => {
    const pages = (data as { pages?: Array<Record<string, unknown>> } | undefined)?.pages;
    if (!pages) return retag(data, edit);
    return {
      ...(data as object),
      pages: pages.map((page) =>
        Object.fromEntries(
          Object.entries(page).map(([field, value]) => [
            field,
            Array.isArray(value) ? value.map((entry) => retag(entry, edit)) : value,
          ]),
        ),
      ),
    };
  });
  queryClient.invalidateQueries({
    predicate: ({ queryKey }) => {
      const key = queryKey[0];
      if (typeof key === 'string') return key === 'collections' || key === 'libraries';
      const id = (key as { _id?: string } | undefined)?._id;
      return id === 'collectionControllerFindOne' || id === 'libraryControllerFindOne';
    },
    refetchType: 'none',
  });
  queryClient.invalidateQueries({ queryKey: [TAG_LIST_QUERY_KEY] });
}
