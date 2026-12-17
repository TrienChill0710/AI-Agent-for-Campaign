'use client';

import { useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { CLIPART_QUERY_KEY } from '@/hooks/clipart/invalidateClipartSurfaces';
import { COLOR_QUERY_KEY } from '@/hooks/color/invalidateColorSurfaces';
import { PATTERN_QUERY_KEY } from '@/hooks/pattern/invalidatePatternSurfaces';
import { VECTOR_QUERY_KEY } from '@/hooks/vector/invalidateVectorSurfaces';
import { fetchCliparts, searchCliparts } from '@/lib/services/clipart.service';
import { fetchColors, searchColors } from '@/lib/services/color.service';
import { fetchPatterns, searchPatterns } from '@/lib/services/pattern.service';
import { fetchVectors, searchVectors } from '@/lib/services/vector.service';
import { normalizeHex } from '@/lib/editor/color';
import type { OffsetPagination } from '@/types/api.types';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';
import type { ColorRecord, PatternRecord, VectorRecord } from '@/types/element.types';
import type { ClipartRecord } from '@/types/library.types';
import { isSingleColorVector } from '@/utils/libraryAsset.util';
import { nextPageParam } from '@/utils/pagination.util';

const COLLECTION_ITEMS_LIMIT = 20;

export type ChooserAssetType = 'clipart' | 'vector' | 'color' | 'pattern';

export interface LibraryAssetChoice {
  id: number;
  name: string;
  src: string;
  isMonochrome?: boolean;
  fill?: ArtworkColor;
  libraryId?: number;
  libraryName?: string;
  collectionId?: number;
  collectionName?: string;
}

interface CollectionAssetItems {
  items: LibraryAssetChoice[];
  isLoading: boolean;
  isError: boolean;
}

interface CollectionScope {
  assetType: ChooserAssetType;
  libraryId: number | null;
  collectionId: number | null;
}

const toClipartChoice = (clipart: ClipartRecord): LibraryAssetChoice => ({
  id: clipart.id,
  name: clipart.name,
  src: clipart.media.fileUrl,
});

const toVectorChoice = (vector: VectorRecord): LibraryAssetChoice => ({
  id: vector.id,
  name: vector.name,
  src: vector.media.fileUrl,
  isMonochrome: isSingleColorVector(vector),
});

const toPatternChoice = (pattern: PatternRecord): LibraryAssetChoice => ({
  id: pattern.id,
  name: pattern.name,
  src: pattern.media.fileUrl,
});

const toColorChoice = (color: ColorRecord): LibraryAssetChoice | null => {
  const hex = color.fillType === 'solid' && color.solidHex ? normalizeHex(color.solidHex) : null;
  if (!hex) return null;
  return {
    id: color.id,
    name: color.name,
    src: '',
    fill: { hex, alpha: color.solidOpacity ?? 100 },
  };
};

const toColorChoices = (colors: ColorRecord[]) =>
  colors.flatMap((color) => toColorChoice(color) ?? []);

const fetchCollectionChoices = async (
  assetType: ChooserAssetType,
  libraryId: number,
  collectionId: number,
  page: number,
): Promise<{ items: LibraryAssetChoice[]; pagination: OffsetPagination }> => {
  const params = { libraryId, collectionId, page, limit: COLLECTION_ITEMS_LIMIT };
  if (assetType === 'color') {
    const { items, pagination } = await fetchColors(params);
    return { items: toColorChoices(items), pagination };
  }
  if (assetType === 'pattern') {
    const { items, pagination } = await fetchPatterns(params);
    return { items: items.map(toPatternChoice), pagination };
  }
  if (assetType === 'vector') {
    const { items, pagination } = await fetchVectors(params);
    return { items: items.map(toVectorChoice), pagination };
  }
  const { cliparts, pagination } = await fetchCliparts(params);
  return { items: cliparts.map(toClipartChoice), pagination };
};

const searchCollectionChoices = async (
  assetType: ChooserAssetType,
  libraryId: number,
  collectionId: number,
  text: string,
): Promise<LibraryAssetChoice[]> => {
  if (assetType === 'color')
    return toColorChoices(await searchColors(libraryId, collectionId, text));
  if (assetType === 'pattern') {
    const patterns = await searchPatterns(libraryId, collectionId, text);
    return patterns.map(toPatternChoice);
  }
  if (assetType === 'vector') {
    const vectors = await searchVectors(libraryId, collectionId, text);
    return vectors.map(toVectorChoice);
  }
  const cliparts = await searchCliparts(libraryId, collectionId, text);
  return cliparts.map(toClipartChoice);
};

const QUERY_KEY_BY_TYPE: Record<ChooserAssetType, string> = {
  clipart: CLIPART_QUERY_KEY,
  vector: VECTOR_QUERY_KEY,
  color: COLOR_QUERY_KEY,
  pattern: PATTERN_QUERY_KEY,
};

const collectionChoicesQueryKey = (
  assetType: ChooserAssetType,
  libraryId: number,
  collectionId: number,
  scope: 'preview' | 'list' | 'search',
) => [QUERY_KEY_BY_TYPE[assetType], 'chooser', scope, String(libraryId), String(collectionId)];

interface UseLibraryCollectionItemsOptions {
  assetType: ChooserAssetType;
  libraryId: number | null;
  collectionIds: number[];
}

export function useLibraryCollectionItems({
  assetType,
  libraryId,
  collectionIds,
}: UseLibraryCollectionItemsOptions) {
  const queries = useQueries({
    queries: collectionIds.map((collectionId) => ({
      queryKey: collectionChoicesQueryKey(assetType, libraryId ?? 0, collectionId, 'preview'),
      queryFn: async () =>
        (await fetchCollectionChoices(assetType, libraryId ?? 0, collectionId, 1)).items,
      enabled: libraryId !== null,
      staleTime: 30_000,
    })),
  });

  const byCollection = useMemo(() => {
    const map = new Map<number, CollectionAssetItems>();
    collectionIds.forEach((collectionId, index) => {
      const query = queries[index];
      map.set(collectionId, {
        items: query?.data ?? [],
        isLoading: query?.isLoading ?? false,
        isError: query?.isError ?? false,
      });
    });
    return map;
  }, [collectionIds, queries]);

  const isLoading = queries.some((query) => query.isLoading);
  const isError = queries.some((query) => query.isError);
  const refetch = () => {
    for (const query of queries) if (query.isError) void query.refetch();
  };

  return { byCollection, isLoading, isError, refetch };
}

export function useCollectionChoiceList({ assetType, libraryId, collectionId }: CollectionScope) {
  const enabled = libraryId !== null && collectionId !== null;
  const { data, isLoading, isError, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      queryKey: collectionChoicesQueryKey(assetType, libraryId ?? 0, collectionId ?? 0, 'list'),
      queryFn: ({ pageParam }) =>
        fetchCollectionChoices(assetType, libraryId ?? 0, collectionId ?? 0, pageParam),
      initialPageParam: 1,
      getNextPageParam: ({ pagination }) => nextPageParam(pagination),
      enabled,
      staleTime: 30_000,
    });

  const items = useMemo(() => (data?.pages ?? []).flatMap((page) => page.items), [data]);

  return {
    items,
    isLoading: enabled && isLoading,
    isError,
    refetch,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    fetchNextPage,
  };
}

export function useCollectionChoiceSearch({
  assetType,
  libraryId,
  collectionId,
  text,
}: CollectionScope & { text: string }) {
  const keyword = text.trim();
  const enabled = libraryId !== null && collectionId !== null && keyword.length > 0;
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      ...collectionChoicesQueryKey(assetType, libraryId ?? 0, collectionId ?? 0, 'search'),
      keyword,
    ],
    queryFn: () => searchCollectionChoices(assetType, libraryId ?? 0, collectionId ?? 0, keyword),
    enabled,
    placeholderData: (previous) => previous,
  });

  return { items: data ?? [], isLoading: enabled && isLoading, isError, error, refetch };
}
