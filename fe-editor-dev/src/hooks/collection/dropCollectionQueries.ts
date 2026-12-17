import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import type { FetchCollectionsResult } from '@/lib/services/collection.service';

export function dropCollectionQueries(
  queryClient: QueryClient,
  libraryId: number | string,
  ids: Array<number | string>,
) {
  const library = String(libraryId);
  const gone = new Set(ids.map(String));

  queryClient.setQueriesData<InfiniteData<FetchCollectionsResult>>(
    {
      predicate: ({ queryKey }) =>
        queryKey[0] === 'collections' &&
        queryKey[1] === 'list' &&
        (queryKey[2] as { libraryId?: string } | undefined)?.libraryId === library,
    },
    (data) =>
      data?.pages
        ? {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              collections: page.collections?.filter((entry) => !gone.has(String(entry.id))),
            })),
          }
        : data,
  );
  queryClient.removeQueries({
    predicate: ({ queryKey }) =>
      queryKey[0] === 'collections' &&
      queryKey[1] !== 'list' &&
      queryKey.includes(library) &&
      queryKey.some((part) => gone.has(String(part))),
  });
}
