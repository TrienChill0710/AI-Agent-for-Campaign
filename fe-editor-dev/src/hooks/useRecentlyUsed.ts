'use client';

import { type QueryKey, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

const RECENTLY_USED_STALE_MS = 5 * 60 * 1000;
const NO_ITEMS: never[] = [];
const pendingWrites = new Map<string, number>();

type RecentlyUsedSource<T> = {
  /** Must be stable (module level): it keys the shared list. */
  queryKey: QueryKey;
  fetch: () => Promise<T[]>;
  save: (item: T) => Promise<unknown>;
  keyOf: (item: T) => string;
  max: number;
};

/**
 * A server-kept "Recently used" list. A use shows at the top at once and is recorded in the
 * background; once the last pending record settles the list is read back, since the server
 * validates and trims it. Failures stay silent: the list is a convenience.
 */
export function useRecentlyUsed<T>({ queryKey, fetch, save, keyOf, max }: RecentlyUsedSource<T>) {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey,
    queryFn: fetch,
    staleTime: RECENTLY_USED_STALE_MS,
    retry: false,
  });

  // A read in flight would land the old list over this change, so it is cancelled first.
  const update = useCallback(
    (change: (items: T[]) => T[]) => {
      void queryClient
        .cancelQueries({ queryKey })
        .then(() => queryClient.setQueryData<T[]>(queryKey, (items = []) => change(items)));
    },
    [queryClient, queryKey],
  );

  const push = useCallback(
    (item: T) => {
      const key = keyOf(item);
      update((items) => [item, ...items.filter((other) => keyOf(other) !== key)].slice(0, max));
      const writesKey = JSON.stringify(queryKey);
      pendingWrites.set(writesKey, (pendingWrites.get(writesKey) ?? 0) + 1);
      void save(item)
        .catch(() => undefined)
        .finally(() => {
          const left = (pendingWrites.get(writesKey) ?? 1) - 1;
          if (left > 0) {
            pendingWrites.set(writesKey, left);
            return;
          }
          pendingWrites.delete(writesKey);
          void queryClient.invalidateQueries({ queryKey });
        });
    },
    [keyOf, max, queryClient, queryKey, save, update],
  );

  const remove = useCallback(
    (key: string) => update((items) => items.filter((item) => keyOf(item) !== key)),
    [keyOf, update],
  );

  return { items: (data ?? NO_ITEMS) as T[], push, remove };
}
