'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { invalidateCharacterSurfaces } from '@/hooks/character/invalidateCharacterSurfaces';

/** Tags are shop-wide and renamed or deleted outside the character API, so its lists refetch after. */
const TAG_MUTATIONS = new Set(['rename-tag', 'delete-tag']);

export function useCharacterTagRefresh() {
  const queryClient = useQueryClient();

  useEffect(
    () =>
      queryClient.getMutationCache().subscribe((event) => {
        if (
          event.type === 'updated' &&
          event.action.type === 'success' &&
          TAG_MUTATIONS.has(String(event.mutation.options.mutationKey?.[0]))
        ) {
          invalidateCharacterSurfaces(queryClient);
        }
      }),
    [queryClient],
  );
}
