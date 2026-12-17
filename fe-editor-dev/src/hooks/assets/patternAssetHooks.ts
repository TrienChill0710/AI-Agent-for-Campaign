'use client';

import { createElementAssetHooks } from '@/hooks/assets/createElementAssetHooks';
import { useCreatePatterns } from '@/hooks/pattern/useCreatePatterns';
import { useDeletePatterns } from '@/hooks/pattern/useDeletePatterns';
import { usePatternList } from '@/hooks/pattern/usePatternList';
import { useSearchPatterns } from '@/hooks/pattern/useSearchPatterns';
import { useUpdatePattern } from '@/hooks/pattern/useUpdatePattern';
import { createPatterns } from '@/lib/services/pattern.service';

export const patternAssetHooks = createElementAssetHooks({
  type: 'pattern',
  fit: 'cover',
  thumbnailUpdatedMessage: 'Thumbnail updated',
  useRecords: (params) => {
    const { patterns, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } =
      usePatternList(params);
    return {
      items: patterns,
      isLoading,
      paging: { hasNextPage, isFetchingNextPage, fetchNextPage },
    };
  },
  useUpdate: useUpdatePattern,
  useDelete: useDeletePatterns,
  useCreate: useCreatePatterns,
  useSearchItems: (libraryId, collectionId, text) => {
    const { patterns, isLoading, isError } = useSearchPatterns(libraryId, collectionId, text);
    return { items: patterns, isLoading, isError };
  },
  createItems: createPatterns,
});
