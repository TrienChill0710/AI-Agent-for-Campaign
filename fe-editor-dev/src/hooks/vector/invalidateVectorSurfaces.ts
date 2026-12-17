import type { QueryClient } from '@tanstack/react-query';
import { refetchFirstItemThumbnails } from '@/hooks/assets/useFirstItemThumbnail';

export const VECTOR_QUERY_KEY = 'vectors';

export function invalidateVectorSurfaces(queryClient: QueryClient) {
  queryClient.invalidateQueries({
    predicate: (query) => {
      const key = query.queryKey[0];
      if (typeof key === 'string') {
        return key === VECTOR_QUERY_KEY || key === 'collections' || key === 'libraries';
      }
      // The generated findOne hooks key by an object, so both shapes must match.
      const id = (key as { _id?: string } | undefined)?._id;
      return (
        id === 'vectorControllerFindAll' ||
        id === 'vectorControllerFindOne' ||
        id === 'collectionControllerFindOne' ||
        id === 'libraryControllerFindOne'
      );
    },
  });
  refetchFirstItemThumbnails(queryClient);
}
