import type { QueryClient } from '@tanstack/react-query';
import { refetchFirstItemThumbnails } from '@/hooks/assets/useFirstItemThumbnail';

export const CLIPART_QUERY_KEY = 'cliparts';

export function invalidateClipartSurfaces(queryClient: QueryClient) {
  queryClient.invalidateQueries({
    predicate: (query) => {
      const key = query.queryKey[0];
      if (typeof key === 'string') {
        return key === CLIPART_QUERY_KEY || key === 'collections' || key === 'libraries';
      }
      const id = (key as { _id?: string } | undefined)?._id;
      return (
        id === 'clipartControllerFindAll' ||
        id === 'clipartControllerFindOne' ||
        id === 'collectionControllerFindOne' ||
        id === 'libraryControllerFindOne'
      );
    },
  });
  refetchFirstItemThumbnails(queryClient);
}
