'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import MoveTargetFolder from '@/components/assets/MoveTargetFolder';
import type { MoveTargetsSource } from '@/components/library/MoveTargetsContext';
import type { MoveTarget } from '@/components/library/MoveToLibraryPanel';
import { assetPageLimit } from '@/constants/assets.constant';
import type { CardMove } from '@/hooks/assets/useCardMovePopover';
import { useMoveAssets } from '@/hooks/assets/useMoveAssets';
import { useMoveCollections } from '@/hooks/assets/useMoveCollections';
import { refreshMoveTargets } from '@/hooks/collection/invalidateCollectionSurfaces';
import { useCollectionList } from '@/hooks/collection/useCollectionList';
import { useLibraryList } from '@/hooks/library/useLibraryList';
import type { MovableAssetType } from '@/types/assetMove.types';
import { withCount } from '@/utils/assetSearch.util';
import { mediaUrls } from '@/utils/libraryAsset.util';

interface ResultMove {
  move: CardMove;
  source: MoveTargetsSource;
}

export function useResultCollectionMove(
  type: MovableAssetType,
  libraryId: number,
  collectionId: number,
): ResultMove {
  const queryClient = useQueryClient();
  const [wantsTargets, setWantsTargets] = useState(false);
  const [search, setSearch] = useState('');
  const { libraries, hasNextPage, isFetchingNextPage, fetchNextPage } = useLibraryList({
    type,
    limit: assetPageLimit,
    search,
    enabled: wantsTargets,
  });
  const mover = useMoveCollections({ libraryId });

  const targets = useMemo<MoveTarget[]>(
    () =>
      libraries
        .filter((library) => library.id !== libraryId)
        .map((library) => ({
          id: library.id,
          name: library.name,
          previews: mediaUrls(library.previewItems),
        })),
    [libraries, libraryId],
  );

  return {
    move: {
      targets,
      scope: 'library',
      isMoving: mover.isPending,
      onMove: (targetId) => mover.move([collectionId], targetId),
      onOpen: () => {
        setWantsTargets(true);
        refreshMoveTargets(queryClient, 'libraries');
      },
    },
    source: {
      hasNextPage: Boolean(hasNextPage),
      isFetchingNextPage,
      fetchNextPage: () => void fetchNextPage(),
      onSearch: setSearch,
    },
  };
}

export function useResultItemMove(
  type: MovableAssetType,
  libraryId: number,
  collectionId: number,
  itemId: number,
  noun: string,
  fit?: 'contain' | 'cover',
): ResultMove {
  const queryClient = useQueryClient();
  const [wantsTargets, setWantsTargets] = useState(false);
  const [search, setSearch] = useState('');
  const { collections, hasNextPage, isFetchingNextPage, fetchNextPage } = useCollectionList({
    libraryId,
    limit: assetPageLimit,
    search,
    enabled: wantsTargets,
  });
  const mover = useMoveAssets({ type, libraryId, collectionId });

  const targets = useMemo<MoveTarget[]>(
    () =>
      collections
        .filter((collection) => collection.id !== collectionId)
        .map((collection) => ({
          id: collection.id,
          name: collection.name,
          subtitle: withCount(collection.itemsCount, noun),
          thumbnail: (
            <MoveTargetFolder
              images={mediaUrls(collection.previewItems)}
              thumbnail={collection.thumbnailMedia?.fileUrl}
              fit={fit}
            />
          ),
        })),
    [collections, collectionId, noun, fit],
  );

  return {
    move: {
      targets,
      scope: 'collection',
      isMoving: mover.isPending,
      onMove: (targetId) => mover.move([itemId], targetId),
      onOpen: () => {
        setWantsTargets(true);
        refreshMoveTargets(queryClient, 'collections', libraryId);
      },
    },
    source: {
      hasNextPage,
      isFetchingNextPage,
      fetchNextPage: () => void fetchNextPage(),
      onSearch: setSearch,
    },
  };
}
