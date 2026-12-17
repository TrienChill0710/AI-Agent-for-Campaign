'use client';

import { createElementAssetHooks } from '@/hooks/assets/createElementAssetHooks';
import { useCreateFonts } from '@/hooks/font/useCreateFonts';
import { useDeleteFonts } from '@/hooks/font/useDeleteFonts';
import { useFontList } from '@/hooks/font/useFontList';
import { useSearchFonts } from '@/hooks/font/useSearchFonts';
import { useUpdateFont } from '@/hooks/font/useUpdateFont';
import { createFonts } from '@/lib/services/font.service';

export const fontAssetHooks = createElementAssetHooks({
  type: 'font',
  useRecords: (params) => {
    const { fonts, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } =
      useFontList(params);
    return { items: fonts, isLoading, paging: { hasNextPage, isFetchingNextPage, fetchNextPage } };
  },
  useUpdate: useUpdateFont,
  useDelete: useDeleteFonts,
  useCreate: useCreateFonts,
  useSearchItems: (libraryId, collectionId, text) => {
    const { fonts, isLoading, isError } = useSearchFonts(libraryId, collectionId, text);
    return { items: fonts, isLoading, isError };
  },
  createItems: createFonts,
});
