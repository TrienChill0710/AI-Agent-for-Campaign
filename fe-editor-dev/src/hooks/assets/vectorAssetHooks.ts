'use client';

import { createElementAssetHooks } from '@/hooks/assets/createElementAssetHooks';
import { useCreateVectors } from '@/hooks/vector/useCreateVectors';
import { useDeleteVectors } from '@/hooks/vector/useDeleteVectors';
import { useSearchVectors } from '@/hooks/vector/useSearchVectors';
import { useUpdateVector } from '@/hooks/vector/useUpdateVector';
import { useVectorList } from '@/hooks/vector/useVectorList';
import { createVectors } from '@/lib/services/vector.service';

export const vectorAssetHooks = createElementAssetHooks({
  type: 'vector',
  useRecords: (params) => {
    const { vectors, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } =
      useVectorList(params);
    return {
      items: vectors,
      isLoading,
      paging: { hasNextPage, isFetchingNextPage, fetchNextPage },
    };
  },
  useUpdate: useUpdateVector,
  useDelete: useDeleteVectors,
  useCreate: useCreateVectors,
  useSearchItems: (libraryId, collectionId, text) => {
    const { vectors, isLoading, isError } = useSearchVectors(libraryId, collectionId, text);
    return { items: vectors, isLoading, isError };
  },
  createItems: createVectors,
});
