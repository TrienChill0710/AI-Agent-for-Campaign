'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useState } from 'react';
import { ELEMENTS_PAGE_LIMIT } from '@/constants/assets.constant';
import { findItemInLists } from '@/hooks/assets/patchItemInLists';
import { libraryDetailQueryKey } from '@/hooks/library/useLibrary';

export function useCollectionsCount(libraryId: number | string) {
  const queryClient = useQueryClient();
  return (
    findItemInLists<{ id: number | string; collectionsCount?: number }>(
      queryClient,
      'libraries',
      'libraries',
      libraryId,
    )?.item.collectionsCount ??
    queryClient.getQueryData<{ collectionsCount?: number }>(libraryDetailQueryKey(libraryId))
      ?.collectionsCount
  );
}

export function useItemsCount(libraryId: number | string, collectionId: number | string) {
  const queryClient = useQueryClient();
  return findItemInLists<{ id: number | string; itemsCount?: number }>(
    queryClient,
    'collections',
    'collections',
    collectionId,
    (queryKey) =>
      String((queryKey[2] as { libraryId?: unknown } | undefined)?.libraryId) === String(libraryId),
  )?.item.itemsCount;
}

const countStorageKey = (key: string) => `assets:list-count:${key}`;

/**
 * A top-level list has no parent to tell how many cards it holds, so the skeleton uses
 * what the list showed last time; the first visit falls back to the default.
 */
export function useRememberedCount(key: string, loaded: number, isLoading: boolean) {
  const [count, setCount] = useState<number | undefined>();

  useLayoutEffect(() => {
    try {
      const stored = window.localStorage.getItem(countStorageKey(key));
      if (stored !== null) setCount(Number(stored));
    } catch {}
  }, [key]);

  useEffect(() => {
    if (isLoading) return;
    try {
      window.localStorage.setItem(
        countStorageKey(key),
        String(Math.min(loaded, ELEMENTS_PAGE_LIMIT)),
      );
    } catch {}
  }, [key, loaded, isLoading]);

  return count;
}

const kindsStorageKey = (key: string) => `assets:list-kinds:${key}`;

export function useRememberedKinds<Kind extends string>(
  key: string,
  loaded: Kind[],
  isLoading: boolean,
) {
  const [kinds, setKinds] = useState<Kind[] | undefined>();
  const serialized = loaded.slice(0, ELEMENTS_PAGE_LIMIT).join(',');

  useLayoutEffect(() => {
    try {
      const stored = window.localStorage.getItem(kindsStorageKey(key));
      if (stored !== null) setKinds((stored ? stored.split(',') : []) as Kind[]);
    } catch {}
  }, [key]);

  useEffect(() => {
    if (isLoading) return;
    try {
      window.localStorage.setItem(kindsStorageKey(key), serialized);
    } catch {}
  }, [key, serialized, isLoading]);

  return kinds;
}
