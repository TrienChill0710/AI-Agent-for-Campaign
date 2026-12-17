'use client';

import { refreshMoveTargets } from '@/hooks/collection/invalidateCollectionSurfaces';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import type { PaletteColor } from '@/components/color/PaletteModal';
import type { MoveTarget } from '@/components/library/MoveToLibraryPanel';
import toast from '@/components/system/Toast/Toast';
import { assetPageLimit, ASSET_DEFAULT_SORT } from '@/constants/assets.constant';
import { useAssetBulkSelection } from '@/hooks/assets/useAssetBulkSelection';
import { useCollectionCardActions } from '@/hooks/assets/useCollectionCardActions';
import { useMoveCollections } from '@/hooks/assets/useMoveCollections';
import { useCollectionTagActions } from '@/hooks/assets/useCollectionTagActions';
import { refreshListOnly } from '@/hooks/collection/invalidateCollectionSurfaces';
import { useCollectionList } from '@/hooks/collection/useCollectionList';
import { useCollectionSearch } from '@/hooks/collection/useCollectionSearch';
import { useCreateCollection } from '@/hooks/collection/useCreateCollection';
import { useLibrary } from '@/hooks/library/useLibrary';
import { useLibraryList } from '@/hooks/library/useLibraryList';
import { useAssetInfoPanel } from '@/hooks/assets/useAssetInfoPanel';
import type { PaletteItem } from '@/interfaces/colorAsset.interface';
import { createColors } from '@/lib/services/color.service';
import { apiErrorMessage } from '@/utils/apiError.util';
import { assetSortQuery } from '@/utils/assetSort.util';
import { paletteColorsFromCollections, toPaletteMatch } from '@/utils/colorSearch.util';
import { mediaUrls } from '@/utils/libraryAsset.util';
import { cropFromRecord } from '@/utils/thumbnailFields.util';
import { useColorThumbnail } from '@/views/color/useColorThumbnail';

interface UseColorDetailOptions {
  folderId: string;
}

export function useColorDetail({ folderId }: UseColorDetailOptions) {
  const queryClient = useQueryClient();
  const [sortBy, setSortBy] = useState<string>(ASSET_DEFAULT_SORT);
  const [search, setSearch] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { library } = useLibrary(folderId);
  const { collections, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useCollectionList({
      libraryId: folderId,
      limit: assetPageLimit,
      ...assetSortQuery(sortBy),
    });
  const {
    matches,
    isLoading: isSearching,
    isError: isSearchError,
  } = useCollectionSearch(folderId, search);
  const [wantsMoveTargets, setWantsMoveTargets] = useState(false);
  const [moveSearch, setMoveSearch] = useState('');
  const {
    libraries,
    hasNextPage: hasMoreTargets,
    isFetchingNextPage: isFetchingMoreTargets,
    fetchNextPage: fetchMoreTargets,
  } = useLibraryList({
    type: 'color',
    limit: assetPageLimit,
    search: moveSearch,
    enabled: wantsMoveTargets,
  });

  /** A colour has no file of its own, so its preview is an uploaded swatch image. */
  const items = useMemo<PaletteItem[]>(
    () =>
      collections.map((collection) => ({
        id: collection.id,
        name: collection.name,
        // Stripes are the swatches' colours. previewItems are their thumbnails,
        // which a user can swap for any picture, so they never stand in here.
        colors: collection.colorCodes ?? [],
        // Without a thumbnail of its own, a palette shows its stripes (Figma 3354:39835).
        thumbnailUrl: collection.thumbnailMedia?.fileUrl,
        thumbnailCrop: cropFromRecord(collection),
        itemsCount: collection.itemsCount,
        tags: collection.tags,
        createdAt: collection.createdAt,
        updatedAt: collection.updatedAt,
      })),
    [collections],
  );

  const actions = useCollectionCardActions(folderId);
  const collectionTags = useCollectionTagActions(folderId);
  const infoPanel = useAssetInfoPanel(items, { onRename: actions.rename });
  const selection = useAssetBulkSelection();

  const moveTargets = useMemo<MoveTarget[]>(
    () =>
      libraries
        .filter((entry) => String(entry.id) !== String(folderId))
        .map((entry) => ({
          id: entry.id,
          name: entry.name,
          previews: mediaUrls(entry.previewItems),
        })),
    [libraries, folderId],
  );

  const paletteColors = useMemo(() => paletteColorsFromCollections(collections), [collections]);

  const searchMatches = useMemo(
    () => ({
      folders: [],
      collections: matches.collections.map((collection) =>
        toPaletteMatch(collection, paletteColors.get(collection.id)),
      ),
      items: [],
      isLoading: isSearching,
      isError: isSearchError,
    }),
    [matches, isSearching, isSearchError, paletteColors],
  );

  const createPalette = useCreateCollection({ libraryId: folderId });
  const { uploadSwatch } = useColorThumbnail();

  /** Saving the modal creates the palette, then fills it with the colours picked. */
  const savePalette = async (name: string, colors: PaletteColor[]) => {
    try {
      const palette = await createPalette.mutateAsync({ name });

      if (colors.length) {
        const withThumbnails = await Promise.all(
          colors.map(async (color) => ({
            name: color.name || color.hex,
            fillType: 'solid' as const,
            solidHex: color.hex,
            solidOpacity: color.opacity,
            thumbnailMediaId: await uploadSwatch(color.hex, color.opacity, color.name || color.hex),
          })),
        );
        await createColors(folderId, palette.id, withThumbnails);
      }

      refreshListOnly(queryClient, 'collections');
      setIsCreateOpen(false);
      toast.success('Collection created', 'Your collection has been saved.');
    } catch (error) {
      toast.danger(apiErrorMessage(error, 'Could not create the collection. Please try again.'));
    }
  };

  const move = useMoveCollections({ libraryId: folderId });

  return {
    moveSource: {
      hasNextPage: hasMoreTargets,
      isFetchingNextPage: isFetchingMoreTargets,
      fetchNextPage: fetchMoreTargets,
      onSearch: setMoveSearch,
    },
    folderName: library?.name ?? 'Library',
    items: infoPanel.list,
    isLoading,
    paging: { hasNextPage, isFetchingNextPage, fetchNextPage },

    sortBy,
    setSortBy,
    setSearch,
    searchMatches,

    isCreateOpen,
    openCreate: () => setIsCreateOpen(true),
    closeCreate: () => setIsCreateOpen(false),
    savePalette,

    actions,
    collectionTags,
    infoPanel,
    selection,
    moveTargets,
    loadMoveTargets: () => {
      setWantsMoveTargets(true);
      refreshMoveTargets(queryClient, 'libraries');
    },
    moveTo: move.move,
    isMoving: move.isPending,
  };
}
