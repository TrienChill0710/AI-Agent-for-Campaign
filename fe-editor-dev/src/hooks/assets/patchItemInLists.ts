import type { InfiniteData, QueryClient } from '@tanstack/react-query';

/**
 * Writes an item the API just returned into the lists already loaded, so a change to one
 * item needs no list request. Anything else that shows it is marked stale for its next visit.
 */
export function patchItemInLists(
  queryClient: QueryClient,
  itemKey: string,
  updated: { id: number | string },
) {
  queryClient.setQueriesData<InfiniteData<Record<string, unknown>>>(
    { queryKey: [itemKey, 'list'] },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) =>
          Object.fromEntries(
            Object.entries(page).map(([field, value]) => [
              field,
              Array.isArray(value)
                ? value.map((entry) =>
                    entry?.id === updated.id ? { ...entry, ...updated } : entry,
                  )
                : value,
            ]),
          ),
        ),
      },
  );
  queryClient.setQueriesData(
    {
      queryKey: [itemKey, 'detail'],
      predicate: ({ queryKey }) => queryKey.at(-1) === String(updated.id),
    },
    (data) => data && { ...data, ...updated },
  );
  queryClient.invalidateQueries({ queryKey: [itemKey], refetchType: 'none' });
}

/** Drops deleted items from the lists already loaded; nothing is requested again. */
export function removeItemsFromLists(
  queryClient: QueryClient,
  itemKey: string,
  ids: Array<number | string>,
) {
  const gone = new Set(ids.map(String));
  queryClient.setQueriesData<InfiniteData<Record<string, unknown>>>(
    { queryKey: [itemKey, 'list'] },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) =>
          Object.fromEntries(
            Object.entries(page).map(([field, value]) => [
              field,
              Array.isArray(value) ? value.filter((entry) => !gone.has(String(entry?.id))) : value,
            ]),
          ),
        ),
      },
  );
  queryClient.invalidateQueries({ queryKey: [itemKey], refetchType: 'none' });
}

/**
 * After items are added to a collection, only that collection's own list is reloaded; the
 * other item queries are marked stale for their next visit.
 */
export function refreshItemList(
  queryClient: QueryClient,
  itemKey: string,
  collectionId: number | string,
) {
  const isCollectionList = (queryKey: readonly unknown[]) =>
    queryKey[0] === itemKey &&
    queryKey[1] === 'list' &&
    String((queryKey[2] as { collectionId?: unknown } | undefined)?.collectionId) ===
      String(collectionId);

  queryClient.invalidateQueries({
    predicate: ({ queryKey }) => queryKey[0] === itemKey && !isCollectionList(queryKey),
    refetchType: 'none',
  });
  queryClient.invalidateQueries({ predicate: ({ queryKey }) => isCollectionList(queryKey) });
}

/** An item a loaded list already holds, with when that list was fetched. */
export function findItemInLists<T extends { id: number | string }>(
  queryClient: QueryClient,
  itemKey: string,
  field: string,
  id: number | string,
  isRightList: (queryKey: readonly unknown[]) => boolean = () => true,
): { item: T; updatedAt: number } | undefined {
  for (const query of queryClient.getQueryCache().findAll({ queryKey: [itemKey, 'list'] })) {
    if (!isRightList(query.queryKey)) continue;
    const pages = (query.state.data as { pages?: Array<Record<string, unknown>> } | undefined)
      ?.pages;
    for (const page of pages ?? []) {
      const entries = page[field];
      const item = Array.isArray(entries)
        ? (entries as T[]).find((entry) => String(entry.id) === String(id))
        : undefined;
      if (item) return { item, updatedAt: query.state.dataUpdatedAt };
    }
  }
  return undefined;
}
