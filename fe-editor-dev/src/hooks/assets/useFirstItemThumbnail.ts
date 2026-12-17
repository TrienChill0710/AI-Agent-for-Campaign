'use client';

import { type QueryClient, useQuery } from '@tanstack/react-query';
import { fetchCliparts } from '@/lib/services/clipart.service';
import { fetchColors } from '@/lib/services/color.service';
import { fetchCollections } from '@/lib/services/collection.service';
import { fetchFonts } from '@/lib/services/font.service';
import { fetchPatterns } from '@/lib/services/pattern.service';
import { fetchVectors } from '@/lib/services/vector.service';
import type { ThumbnailPickerItem } from '@/components/library/ChooseItemModal';
import type { MediaRecord } from '@/types/library.types';

type FirstItemParams = { libraryId: number | string; collectionId: number | string; limit: number };
type ItemMedia = {
  id: number;
  name: string;
  createdAt?: string;
  updatedAt?: string;
  thumbnailMedia?: MediaRecord | null;
  media?: MediaRecord | null;
};

const FIRST_ITEMS: Record<
  'clipart' | 'vector' | 'pattern' | 'font' | 'color',
  (params: FirstItemParams) => Promise<ItemMedia[]>
> = {
  clipart: async (params) => (await fetchCliparts({ ...params, page: 1 })).cliparts,
  vector: async (params) => (await fetchVectors({ ...params, page: 1 })).items,
  pattern: async (params) => (await fetchPatterns({ ...params, page: 1 })).items,
  font: async (params) => (await fetchFonts({ ...params, page: 1 })).items,
  color: async (params) => (await fetchColors({ ...params, page: 1 })).items,
};

export type FirstItemThumbnailType = keyof typeof FIRST_ITEMS;

export const refetchFirstItemThumbnails = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({
    predicate: ({ queryKey }) =>
      queryKey[0] === 'collections' &&
      (queryKey[1] === 'first-item-thumbnail' || queryKey[1] === 'first-item-files'),
    refetchType: 'all',
  });

const fileUrls = (items: ItemMedia[]) =>
  items.map((item) => item.media?.fileUrl).filter((url): url is string => Boolean(url));

export function useFirstItemFiles(
  type: FirstItemThumbnailType,
  libraryId: number | string,
  collectionId: number | string,
  limit: number,
) {
  const { data } = useQuery({
    queryKey: ['collections', 'first-item-files', type, String(libraryId), String(collectionId)],
    queryFn: async () => fileUrls(await FIRST_ITEMS[type]({ libraryId, collectionId, limit })),
  });

  return { files: data };
}

export function useLibraryFirstFiles(
  type: FirstItemThumbnailType,
  libraryId: number | string,
  limit: number,
) {
  const { data } = useQuery({
    queryKey: ['collections', 'first-item-files', type, String(libraryId), 'library'],
    queryFn: async () => {
      const [first] = (await fetchCollections({ libraryId, page: 1, limit: 1 })).collections;
      if (!first) return [];
      return fileUrls(await FIRST_ITEMS[type]({ libraryId, collectionId: first.id, limit }));
    },
  });

  return { files: data };
}

/**
 * A collection shows its first item's own thumbnail. `previewItems` cannot
 * stand in: the API fills it with each item's thumbnail or, failing that, its
 * file, and never says which, so the first item is read directly.
 */
export function useFirstItemThumbnail(
  type: FirstItemThumbnailType,
  libraryId: number | string,
  collectionId: number | string | undefined,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const { data, isLoading } = useQuery({
    // Under 'collections', so an item's thumbnail change refreshes it with the rest.
    queryKey: [
      'collections',
      'first-item-thumbnail',
      type,
      String(libraryId),
      String(collectionId),
    ],
    queryFn: async () =>
      (await FIRST_ITEMS[type]({ libraryId, collectionId: collectionId ?? 0, limit: 1 }))[0]
        ?.thumbnailMedia?.fileUrl ?? null,
    enabled: enabled && Boolean(collectionId),
  });

  return { thumbnailUrl: data ?? undefined, isLoading };
}

export interface PickerSource {
  type: FirstItemThumbnailType;
  libraryId: number | string;
  collectionId: number | string;
}

const PICKER_LIMIT = 100;

/** A collection's items for the thumbnail picker; nothing is read until a source is given. */
export function useCollectionPickerItems(source?: PickerSource) {
  const { data, isLoading } = useQuery({
    queryKey: [
      'collections',
      'picker-items',
      source?.type,
      String(source?.libraryId),
      String(source?.collectionId),
    ],
    queryFn: async (): Promise<ThumbnailPickerItem[]> => {
      if (!source) return [];
      const items = await FIRST_ITEMS[source.type]({ ...source, limit: PICKER_LIMIT });
      return items.map((item) => ({
        id: item.id,
        name: item.name,
        imageUrl: item.media?.fileUrl,
        mediaId: item.media?.id,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      }));
    },
    enabled: Boolean(source),
  });

  return { items: data ?? [], isLoading: Boolean(source) && isLoading };
}
