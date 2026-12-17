'use client';

import { useMemo, useState } from 'react';
import type { MoveTargetsSource } from '@/components/library/MoveTargetsContext';
import type { MoveTarget } from '@/components/library/MoveToLibraryPanel';
import { assetPageLimit } from '@/constants/assets.constant';
import { useLibraryList } from '@/hooks/library/useLibraryList';
import { libraryPreviews } from '@/utils/library.util';

export function useLibraryMoveTargets(
  excludeLibraryId?: number | string,
  enabled = true,
): { targets: MoveTarget[]; source: MoveTargetsSource } {
  const [search, setSearch] = useState('');
  const { libraries, hasNextPage, isFetchingNextPage, fetchNextPage } = useLibraryList({
    type: 'clipart',
    limit: assetPageLimit,
    search,
    enabled,
  });

  const targets = useMemo(
    () =>
      libraries
        .filter(
          (item) => excludeLibraryId === undefined || String(item.id) !== String(excludeLibraryId),
        )
        .map((item) => ({ id: item.id, name: item.name, previews: libraryPreviews(item) })),
    [libraries, excludeLibraryId],
  );

  return {
    targets,
    source: { hasNextPage, isFetchingNextPage, fetchNextPage, onSearch: setSearch },
  };
}
