'use client';

import { useCallback, useMemo, useState } from 'react';
import type { AssetFolderItem } from '@/components/assets/AssetFolderCard';
import {
  PALETTE_SEARCH,
  PALETTE_TILE,
  paletteFolderTiles,
} from '@/components/color/PaletteStripes';
import { assetPageLimit, ASSET_DEFAULT_SORT } from '@/constants/assets.constant';
import { routesConstant } from '@/constants/router.constant';
import { useLibraryCardActions } from '@/hooks/assets/useLibraryCardActions';
import { useLibraryList } from '@/hooks/library/useLibraryList';
import type { LibraryRecord } from '@/types/library.types';
import { useLibrarySearch } from '@/hooks/library/useLibrarySearch';
import { assetSortQuery } from '@/utils/assetSort.util';
import { paletteColorsFromLibraries, toPaletteMatch } from '@/utils/colorSearch.util';
import { withCount } from '@/utils/assetSearch.util';

export function useColorLibraries() {
  const [sortBy, setSortBy] = useState<string>(ASSET_DEFAULT_SORT);
  const [search, setSearch] = useState('');
  const [isNaming, setIsNaming] = useState(false);

  const { libraries, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } = useLibraryList({
    type: 'color',
    limit: assetPageLimit,
    ...assetSortQuery(sortBy),
  });
  const {
    matches,
    isLoading: isSearching,
    isError: isSearchError,
  } = useLibrarySearch('color', search);
  const actions = useLibraryCardActions('color', routesConstant.colorDetail);

  const tilesFor = useCallback(
    (library: LibraryRecord, size = PALETTE_TILE) =>
      paletteFolderTiles(library.id, library.colorCodes, size),
    [],
  );

  const items = useMemo<AssetFolderItem[]>(
    () =>
      libraries.map((library) => ({
        id: library.id,
        name: library.name,
        countLabel: withCount(library.collectionsCount, 'collection'),
        tiles: tilesFor(library),
      })),
    [libraries, tilesFor],
  );

  const loaded = useMemo(
    () => new Map(libraries.map((library) => [String(library.id), library])),
    [libraries],
  );

  const paletteColors = useMemo(() => paletteColorsFromLibraries(libraries), [libraries]);

  const searchMatches = useMemo(
    () => ({
      // A row draws the same palette tiles as the card it stands for. Search
      // sends only swatch thumbnails, so a library the grid has not loaded shows none.
      folders: matches.libraries.map((library) => {
        const card = loaded.get(String(library.id));
        return {
          folder: {
            id: library.id,
            name: library.name,
            tiles: card && tilesFor(card, PALETTE_SEARCH),
          },
          collectionCount: library.collectionsCount,
          itemCount: library.itemsCount,
        };
      }),
      collections: matches.collections.map((collection) =>
        toPaletteMatch(collection, paletteColors.get(collection.id)),
      ),
      items: [],
      isLoading: isSearching,
      isError: isSearchError,
    }),
    [matches, isSearching, isSearchError, tilesFor, loaded, paletteColors],
  );

  return {
    items,
    isLoading,
    paging: { hasNextPage, isFetchingNextPage, fetchNextPage },
    sortBy,
    setSortBy,
    setSearch,
    searchMatches,
    isNaming,
    startNaming: () => setIsNaming(true),
    cancelNaming: () => setIsNaming(false),
    createLibrary: actions.create,
    actions,
  };
}
