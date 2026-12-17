import type { QueryClient } from '@tanstack/react-query';

/**
 * A collection's name and counts are copied into its library payload. Libraries
 * and collections are each read through two layers — the service hooks keyed by
 * a plain string, and the generated findOne keyed by an object — so both shapes
 * have to be matched or the panel keeps showing stale data.
 */
export function invalidateCollectionSurfaces(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: ['collections'] });
  queryClient.invalidateQueries({ queryKey: ['libraries'] });
  queryClient.invalidateQueries({
    predicate: (query) => {
      const id = (query.queryKey[0] as { _id?: string } | undefined)?._id;
      return id === 'collectionControllerFindOne' || id === 'libraryControllerFindOne';
    },
  });
}

/**
 * Reloads only the list on screen, since that is the one whose contents changed; every other
 * library and collection query is marked stale and reloads the next time its screen opens.
 */
export function refreshListOnly(queryClient: QueryClient, kind?: 'libraries' | 'collections') {
  const isScreenList = (queryKey: readonly unknown[]) =>
    queryKey[0] === kind && queryKey[1] === 'list';

  queryClient.invalidateQueries({
    predicate: ({ queryKey }) => {
      if (isScreenList(queryKey)) return false;
      const key = queryKey[0];
      if (typeof key === 'string') return key === 'collections' || key === 'libraries';
      const id = (key as { _id?: string } | undefined)?._id;
      return id === 'collectionControllerFindOne' || id === 'libraryControllerFindOne';
    },
    refetchType: 'none',
  });
  if (kind) queryClient.invalidateQueries({ predicate: ({ queryKey }) => isScreenList(queryKey) });
}

/**
 * Opening a Move popup reloads the list it chooses from, so its counts and previews are
 * current. A list not yet enabled is only marked stale and loads when it is enabled.
 */
export function refreshMoveTargets(
  queryClient: QueryClient,
  kind: 'collections' | 'libraries',
  libraryId?: number | string,
) {
  queryClient.invalidateQueries({
    predicate: ({ queryKey }) => {
      const key = queryKey[0];
      if (typeof key !== 'string') {
        return (
          kind === 'libraries' &&
          (key as { _id?: string } | undefined)?._id === 'libraryControllerFindAll'
        );
      }
      if (key !== kind || queryKey[1] !== 'list') return false;
      if (kind === 'libraries') return true;
      return (
        String((queryKey[2] as { libraryId?: unknown } | undefined)?.libraryId) ===
        String(libraryId)
      );
    },
    refetchType: 'active',
  });
}
