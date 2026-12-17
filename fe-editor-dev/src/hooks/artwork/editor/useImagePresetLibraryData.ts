'use client';

import { useQuery } from '@tanstack/react-query';
import {
  libraryControllerFindAllOptions,
  libraryControllerFindOneOptions,
  libraryControllerSearchOptions,
} from '@/lib/api/@tanstack/react-query.gen';
import type {
  LibraryResponseDto,
  LibrarySearchItemDto,
  CollectionSearchItemDto,
  AssetItemSearchSummaryDto,
} from '@/lib/api/types.gen';
import type { LibraryAssetType } from '@/utils/libraryAsset.util';

function extractLibraries(response: unknown): LibraryResponseDto[] {
  if (!response) return [];
  const body = response as { data?: { data?: LibraryResponseDto[] } };
  return body.data?.data ?? [];
}

function extractLibrary(response: unknown): LibraryResponseDto | null {
  if (!response) return null;
  const wrapper = response as { data?: LibraryResponseDto };
  return wrapper.data ?? null;
}

interface LibrarySearchResults {
  libraries: LibrarySearchItemDto[];
  collections: CollectionSearchItemDto[];
  items: AssetItemSearchSummaryDto[];
}

function extractSearchResults(response: unknown): LibrarySearchResults {
  if (!response) return { libraries: [], collections: [], items: [] };
  const wrapper = response as { data?: LibrarySearchResults | LibrarySearchResults[] };
  const results = Array.isArray(wrapper.data) ? wrapper.data[0] : wrapper.data;
  if (!results) return { libraries: [], collections: [], items: [] };
  return {
    libraries: results.libraries ?? [],
    collections: results.collections ?? [],
    items: results.items ?? [],
  };
}

interface UseLibrariesOptions {
  limit?: number;
  page?: number;
  type?: LibraryAssetType;
}

export function useLibraries(opts?: UseLibrariesOptions) {
  return useQuery({
    ...libraryControllerFindAllOptions({
      query: { limit: opts?.limit ?? 50, page: opts?.page ?? 1, type: opts?.type ?? 'clipart' },
    }),
    staleTime: 30_000,
    select: extractLibraries,
  });
}

export function useLibrary(id: number | null) {
  return useQuery({
    ...libraryControllerFindOneOptions({
      path: { id: String(id) },
    }),
    staleTime: 30_000,
    enabled: id !== null,
    select: extractLibrary,
  });
}

export function useLibrarySearch(text: string, type: LibraryAssetType = 'clipart') {
  return useQuery({
    ...libraryControllerSearchOptions({
      query: { text, type },
    }),
    staleTime: 10_000,
    enabled: text.trim().length > 0,
    select: extractSearchResults,
  });
}
