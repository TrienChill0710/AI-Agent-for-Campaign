'use client';

import { useQueryClient } from '@tanstack/react-query';
import { refreshMoveTargets } from '@/hooks/collection/invalidateCollectionSurfaces';
import { createElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PaletteThumbnail } from '@/components/assets/AssetSearch';
import type { MoveTarget } from '@/components/library/MoveToLibraryModal';
import { deleteCopy, useConfirmDelete } from '@/hooks/assets/useConfirmDelete';
import { useAssetInfoPanel } from '@/hooks/assets/useAssetInfoPanel';
import { useAssetBulkSelection } from '@/hooks/assets/useAssetBulkSelection';
import toast from '@/components/system/Toast/Toast';
import { useMoveAssets } from '@/hooks/assets/useMoveAssets';
import { useColorList } from '@/hooks/color/useColorList';
import { useCreateColors } from '@/hooks/color/useCreateColors';
import { useDeleteColors } from '@/hooks/color/useDeleteColors';
import { useSearchColors } from '@/hooks/color/useSearchColors';
import { useUpdateColor } from '@/hooks/color/useUpdateColor';
import { useCollection } from '@/hooks/collection/useCollection';
import { useCollectionList } from '@/hooks/collection/useCollectionList';
import { useLibrary } from '@/hooks/library/useLibrary';
import type { PaletteColor } from '@/components/color/PaletteModal';
import type { SwatchItem } from '@/interfaces/colorAsset.interface';
import type { AssetRemoveOptions } from '@/interfaces/folderTreeAsset.interface';
import { assetSortQuery } from '@/utils/assetSort.util';
import { duplicateName, duplicatedMessage } from '@/utils/duplicate.utils';
import { withCount } from '@/utils/assetSearch.util';
import { applySwatchPatch, swatchFillBody, toSwatch } from '@/utils/swatch.util';

const bareHex = (value: string) => value.trim().replace(/^#/, '').toLowerCase();

const isHexName = (name: string, hex: string) => bareHex(name) === bareHex(hex);

function hexNameLike(name: string, hex: string): string {
  const bare = bareHex(hex);
  const cased = name === name.toUpperCase() ? bare.toUpperCase() : bare;
  return name.trim().startsWith('#') ? `#${cased}` : cased;
}
import type { ThumbnailValue } from '@/components/library/ChangeThumbnailModal';
import type { ThumbnailSaveFields } from '@/types/library.types';
import { apiErrorMessage } from '@/utils/apiError.util';
import { thumbnailFields } from '@/utils/thumbnailFields.util';
import { useColorThumbnail } from '@/views/color/useColorThumbnail';
import {
  assetPageLimit,
  assetSwatchPageLimit,
  ASSET_DEFAULT_SORT,
} from '@/constants/assets.constant';

/** The picker fires on every drag step; the API hears one PUT per pause. */
export const COLOR_EDIT_DELAY = 500;

interface UsePaletteDetailOptions {
  folderId: string;
  paletteId: string;
}

export function usePaletteDetail({ folderId, paletteId }: UsePaletteDetailOptions) {
  const [sortBy, setSortBy] = useState<string>(ASSET_DEFAULT_SORT);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState<number | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  const { library } = useLibrary(folderId);
  const { collection } = useCollection(folderId, paletteId);
  const { colors, isLoading, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useColorList({
      libraryId: folderId,
      collectionId: paletteId,
      limit: assetSwatchPageLimit,
      ...assetSortQuery(sortBy),
    });
  const { colors: searchMatches } = useSearchColors(folderId, paletteId, search);
  const {
    colors: queryMatches,
    isLoading: isQueryLoading,
    isError: isQueryError,
  } = useSearchColors(folderId, paletteId, query);
  const querySwatches = useMemo(() => queryMatches.map(toSwatch), [queryMatches]);
  const selection = useAssetBulkSelection();
  // Move targets are read only once Move opens, so the page itself calls just the colour list.
  const queryClient = useQueryClient();
  const [wantsMoveTargets, setWantsMoveTargets] = useState(false);
  const [moveSearch, setMoveSearch] = useState('');
  const {
    collections,
    hasNextPage: hasMoreTargets,
    isFetchingNextPage: isFetchingMoreTargets,
    fetchNextPage: fetchMoreTargets,
  } = useCollectionList({
    libraryId: folderId,
    limit: assetPageLimit,
    search: moveSearch,
    enabled: wantsMoveTargets,
  });

  const createColors = useCreateColors({
    libraryId: folderId,
    collectionId: paletteId,
  });
  const updateColor = useUpdateColor({ libraryId: folderId });
  const { confirm, close: closeDeleteModal } = useConfirmDelete();
  // The confirm modal never closes itself; whoever ran the delete has to.
  const deleteColors = useDeleteColors({
    libraryId: folderId,
    collectionId: paletteId,
    onDeleted: closeDeleteModal,
  });
  const move = useMoveAssets({
    type: 'color',
    libraryId: folderId,
    collectionId: paletteId,
    movedOneMessage: (targetId) =>
      `Moved to ${collections.find((entry) => String(entry.id) === String(targetId))?.name ?? 'collection'}.`,
  });
  const { uploadImage, uploadSwatch, isUploading } = useColorThumbnail();

  // Colour edits show at once and reach the API after a pause (see COLOR_EDIT_DELAY).
  const [drafts, setDrafts] = useState<Record<number, SwatchItem>>({});
  const draftsRef = useRef(drafts);
  draftsRef.current = drafts;
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const isSearching = search.trim().length > 0;
  const items = useMemo<SwatchItem[]>(
    () =>
      (isSearching ? searchMatches : colors).map((record) => drafts[record.id] ?? toSwatch(record)),
    [colors, searchMatches, isSearching, drafts],
  );
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const moveTargets = useMemo<MoveTarget[]>(
    () =>
      collections
        .filter((entry) => String(entry.id) !== String(paletteId))
        .map((entry) => ({
          id: entry.id,
          name: entry.name,
          subtitle: withCount(entry.itemsCount ?? 0, 'color'),
          thumbnail: createElement(PaletteThumbnail, { colors: entry.colorCodes ?? [] }),
        })),
    [collections, paletteId],
  );

  const openAdd = () => {
    setActiveId(null);
    setIsAddOpen(true);
  };

  const openSwatch = (id: number) => {
    setIsAddOpen(false);
    setActiveId((current) => (current === id ? null : id));
  };

  useEffect(() => {
    if (activeId === null) return;

    const handle = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-color-picker-modal]')) return;
      if (target.closest('button[aria-label^="Edit #"]')) return;
      setActiveId(null);
    };

    document.addEventListener('pointerdown', handle);
    return () => document.removeEventListener('pointerdown', handle);
  }, [activeId]);

  /** Saving the modal adds every colour picked to this palette. */
  const addColors = async (_name: string, picked: PaletteColor[]) => {
    setIsAddOpen(false);
    const items = await Promise.all(
      picked.map(async (color) => {
        const name = color.name || color.hex;
        return {
          name,
          ...swatchFillBody({ hex: color.hex, opacity: color.opacity }),
          thumbnailMediaId: await uploadSwatch(color.hex, color.opacity, name),
        };
      }),
    );
    createColors.mutate(items, {
      onSuccess: () =>
        toast.success(picked.length > 1 ? 'New colors created' : 'New color created'),
    });
  };

  const persist = useCallback(
    async (id: number, body: Parameters<typeof updateColor.mutateAsync>[0]) => {
      const saved = await updateColor.mutateAsync(body).then(
        () => true,
        () => false,
      );
      if (!saved) await refetch();
      setDrafts(({ [id]: _dropped, ...rest }) => rest);
    },
    [updateColor.mutateAsync, refetch],
  );

  /** Changing the colour makes the old swatch image wrong, so it is drawn again. */
  const commitDraft = useCallback(
    async (id: number) => {
      timers.current.delete(id);
      const draft = draftsRef.current[id];
      if (!draft) return;
      // A picture the user chose keeps its crop source; only the drawn swatch follows the colour.
      const thumbnailMediaId = draft.thumbnailCrop
        ? undefined
        : await uploadSwatch(draft.hex, draft.opacity ?? 100, draft.name, draft.gradient);
      await persist(id, {
        collectionId: paletteId,
        id,
        name: draft.name,
        ...swatchFillBody({
          hex: draft.hex,
          opacity: draft.opacity ?? 100,
          gradient: draft.gradient,
        }),
        ...(thumbnailMediaId ? { thumbnailMediaId } : {}),
      });
    },
    [paletteId, persist, uploadSwatch],
  );

  const editColor = (id: number, patch: Partial<SwatchItem>) => {
    const current = itemsRef.current.find((item) => item.id === id);
    if (!current) return;

    if (patch.name !== undefined) {
      void persist(id, { collectionId: paletteId, id, name: patch.name });
      return;
    }

    const base = draftsRef.current[id] ?? current;
    const named =
      patch.hex !== undefined && isHexName(base.name, base.hex)
        ? { ...patch, name: hexNameLike(base.name, patch.hex) }
        : patch;
    setDrafts((all) => ({ ...all, [id]: applySwatchPatch(all[id] ?? current, named) }));
    const pending = timers.current.get(id);
    if (pending) clearTimeout(pending);
    timers.current.set(
      id,
      setTimeout(() => void commitDraft(id), COLOR_EDIT_DELAY),
    );
  };

  // Leaving the page must not drop a colour the user just picked.
  const commitRef = useRef(commitDraft);
  commitRef.current = commitDraft;
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const [id, timer] of pending) {
        clearTimeout(timer);
        void commitRef.current(id);
      }
      pending.clear();
    };
  }, []);

  const infoPanel = useAssetInfoPanel(items, {
    onRename: (id, name) => editColor(id, { name }),
  });

  /** A copy keeps the fill and the swatch image; the API gives it its own id. */
  const copiesOf = (ids: number[]) => {
    const taken = itemsRef.current.map((item) => item.name);
    return ids.flatMap((id) => {
      const current = itemsRef.current.find((item) => item.id === id);
      if (!current) return [];
      const name = duplicateName(current.name, taken);
      taken.push(name);
      return [
        {
          name,
          ...swatchFillBody({
            hex: current.hex,
            opacity: current.opacity ?? 100,
            gradient: current.gradient,
          }),
          ...(current.thumbnailMediaId ? { thumbnailMediaId: current.thumbnailMediaId } : {}),
        },
      ];
    });
  };

  const duplicateColor = (id: number) => {
    const copies = copiesOf([id]);
    if (!copies.length) return;
    createColors.mutate(copies, {
      onSuccess: () => toast.success(duplicatedMessage(1, 'color')),
    });
  };

  const duplicateSelected = async () => {
    const copies = copiesOf(selection.selectedIds);
    if (!copies.length) return;
    const created = await createColors.mutateAsync(copies).then(
      () => true,
      () => false,
    );
    if (!created) return;
    toast.success(duplicatedMessage(copies.length, 'color'));
    selection.exit();
  };

  const removeSelected = () => {
    const ids = selection.selectedIds;
    const only = ids.length === 1 ? itemsRef.current.find((item) => item.id === ids[0]) : undefined;
    setActiveId(null);
    confirm({
      title: only ? 'Delete this color?' : `Delete ${ids.length} colors?`,
      description: only
        ? deleteCopy('color', only.name)
        : deleteCopy('', `${ids.length} selected colors`),
      onConfirm: () =>
        deleteColors
          .mutateAsync(ids, {
            onSuccess: () => {
              if (infoPanel.info && ids.includes(infoPanel.info.id)) infoPanel.close();
              selection.exit();
            },
          })
          .catch(() => undefined),
    });
  };

  const moveSelected = async (targetId: MoveTarget['id']) => {
    const moved = await move.move(selection.selectedIds, targetId);
    if (moved) selection.exit();
    return moved;
  };

  /** The picture the editor rendered becomes the colour's thumbnail media. */
  const changeThumbnail = async (id: number, value: ThumbnailValue) => {
    let fields: ThumbnailSaveFields;
    try {
      fields = await thumbnailFields(value, uploadImage);
    } catch (error) {
      toast.danger(apiErrorMessage(error, 'Failed to update thumbnail. Please try again.'));
      return false;
    }
    await persist(id, { collectionId: paletteId, id, ...fields });
    return true;
  };

  const removeColor = (id: number, { onRemoved }: AssetRemoveOptions = {}) => {
    const current = itemsRef.current.find((item) => item.id === id);
    setActiveId(null);
    confirm({
      title: 'Delete this color?',
      description: deleteCopy('color', current?.name),
      onConfirm: () =>
        deleteColors.mutateAsync([id], { onSuccess: onRemoved }).catch(() => undefined),
    });
  };

  return {
    moveSource: {
      hasNextPage: hasMoreTargets,
      isFetchingNextPage: isFetchingMoreTargets,
      fetchNextPage: fetchMoreTargets,
      onSearch: setMoveSearch,
    },
    folderName: library?.name ?? 'Library',
    paletteName: collection?.name ?? 'Collection',
    items,
    isLoading,
    paging: {
      hasNextPage: !isSearching && hasNextPage,
      isFetchingNextPage,
      fetchNextPage,
    },

    sortBy,
    setSortBy,
    isSearching,
    setSearch,
    setQuery,
    queryMatches: querySwatches,
    isQueryLoading,
    isQueryError,
    selection,
    duplicateSelected,
    isDuplicating: createColors.isPending,
    removeSelected,
    moveSelected,

    isAddOpen,
    openAdd,
    closeAdd: () => setIsAddOpen(false),
    activeId,
    openSwatch,
    infoPanel,

    addColors,
    editColor,
    duplicateColor,
    changeThumbnail,
    isSavingThumbnail: isUploading || updateColor.isPending,
    removeColor,
    move: {
      targets: moveTargets,
      load: () => {
        setWantsMoveTargets(true);
        refreshMoveTargets(queryClient, 'collections', folderId);
      },
      isPending: move.isPending,
      to: (ids: number[], targetId: MoveTarget['id']) => move.move(ids, targetId),
    },
  };
}
