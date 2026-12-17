'use client';

import { type InfiniteData, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useClipart } from '@/hooks/clipart/useClipart';
import { useCollection } from '@/hooks/collection/useCollection';
import type { FetchClipartsResult } from '@/lib/services/clipart.service';
import type { FetchCollectionsResult } from '@/lib/services/collection.service';
import { CLIPART_QUERY_KEY } from '@/hooks/clipart/invalidateClipartSurfaces';
import { useClipartStore } from '@/stores/clipartStore';

export function usePropertyPanelSelection(libraryId: number) {
  const selection = useClipartStore((s) => s.selection);
  const clearSelection = useClipartStore((s) => s.clearSelection);

  const isForeignSelection =
    selection.type !== null && selection.id !== null && selection.libraryId !== libraryId;

  useEffect(() => {
    if (isForeignSelection) {
      clearSelection();
    }
  }, [isForeignSelection, clearSelection]);

  const queryClient = useQueryClient();
  // The grid's row already holds everything the panel shows, so it opens filled, not on "Loading...".
  const listedCollection = () =>
    queryClient
      .getQueriesData<InfiniteData<FetchCollectionsResult>>({ queryKey: ['collections', 'list'] })
      .flatMap(([, data]) => data?.pages.flatMap((page) => page.collections) ?? [])
      .find((collection) => collection.id === selection.id);

  const { collection: collectionData } = useCollection(libraryId, selection.id ?? 0, {
    enabled: selection.type === 'collection' && !!selection.id && !isForeignSelection,
    placeholderData: listedCollection,
  });

  // Same for a clipart: its row in the grid opens the panel filled while the detail loads.
  const listedClipart = () =>
    queryClient
      .getQueriesData<InfiniteData<FetchClipartsResult>>({ queryKey: [CLIPART_QUERY_KEY, 'list'] })
      .flatMap(([, data]) => data?.pages.flatMap((page) => page.cliparts) ?? [])
      .find((clipart) => clipart.id === selection.id);

  const { clipart: clipartData } = useClipart(
    libraryId,
    selection.collectionId ?? 0,
    selection.id ?? 0,
    {
      enabled:
        selection.type === 'clipart' &&
        !!selection.id &&
        !!selection.collectionId &&
        !isForeignSelection,
      placeholderData: listedClipart,
    },
  );

  return {
    selection,
    clearSelection,
    isForeignSelection,
    collectionData,
    clipartData,
    isLoading:
      (selection.type === 'collection' && !collectionData) ||
      (selection.type === 'clipart' && !clipartData),
  };
}
