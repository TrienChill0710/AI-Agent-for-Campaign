'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import { routesConstant } from '@/constants/router.constant';
import {
  artworkControllerFindAllInfiniteQueryKey,
  artworkControllerFindAllQueryKey,
  artworkControllerFindOneOptions,
  artworkControllerFindOneQueryKey,
  artworkControllerFindPickerArtworksInfiniteQueryKey,
  artworkControllerFindPickerArtworksQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';
import { syncArtworkUserFonts } from '@/hooks/artwork/editor/artworkUserFonts';
import { ARTWORK_LIST_QUERY_KEY } from '@/constants/artwork.constants';
import type { ArtworkResponseDto } from '@/lib/api/types.gen';
import { readArtworkDpi } from '@/lib/artwork/artworkDpi';
import { hydrateArtworkDocument } from '@/lib/artwork/artworkDocumentHydration';
import { getDefaultSetupResolution } from '@/lib/artwork/setupArtwork';
import {
  ensureEnabledRuntimePlugins,
  prepareRuntimePluginsFor,
  runtimePluginPinsLoaded,
} from '@/lib/artwork/runtimePlugins/prepare';
import { prefetchRuntimeArtworkAssets } from '@/lib/artwork/runtimePlugins/artworkAssets';
import { notifyUnreadableRuntimeLayers } from '@/lib/artwork/runtimePlugins/unreadable';
import {
  getDraft,
  resolveDraftKey,
  clearDraft,
  readArtworkDocument,
  type ArtworkDraftRecord,
} from '@/lib/artwork/artworkDraftStorage';
import {
  artworkContentKey,
  isRestorableDraftDocument,
} from '@makeit-pod/core/artwork/pages/artworkPages';
import { isContentUnchangedSince, sendArtworkSave } from '@/lib/artwork/artworkSaveRequest';
import { useArtworkEditorStore, useHasDirtyPages } from '@/stores/artworkEditorStore';
import { apiErrorMessage } from '@/utils/apiError.util';

const DEFAULT_ARTWORK_NAME = 'Untitled Artwork';

const artworkThumbnailQueryKeys = () => [
  ARTWORK_LIST_QUERY_KEY,
  artworkControllerFindAllQueryKey(),
  artworkControllerFindAllInfiniteQueryKey(),
  artworkControllerFindPickerArtworksQueryKey(),
  artworkControllerFindPickerArtworksInfiniteQueryKey(),
];

interface SaveVariables {
  name: string;
  dpi: number;
  /** Silent save (e.g. before duplicating a page): no toast, no redirect, stay in the editor. */
  silent: boolean;
}

/**
 * Connects {@link ArtworkEditorView} to the artwork API: loads an artwork by id
 * (all pages) and hydrates the editor store, exposes `save()` (creates without
 * id, otherwise updates the dirty pages) and `saveSilently()`, and tracks
 * dirty/saving/loading state.
 */
export function useArtworkDocument(artworkId?: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const numericId = useMemo(() => {
    if (!artworkId) return null;
    const parsed = Number.parseInt(artworkId, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [artworkId]);
  const isEditing = numericId !== null;

  const [name, setName] = useState(DEFAULT_ARTWORK_NAME);
  const [lastSavedName, setLastSavedName] = useState(DEFAULT_ARTWORK_NAME);
  const [dpi, setDpi] = useState(getDefaultSetupResolution);
  const [lastSavedDpi, setLastSavedDpi] = useState(getDefaultSetupResolution);
  const [loadedQueryVersion, setLoadedQueryVersion] = useState<number | null>(null);
  const errorToastKeyRef = useRef<string | null>(null);
  // Cheap dirty signal: a boolean selector — no content serialisation per edit.
  const hasDirtyPages = useHasDirtyPages();

  const { data, error, isLoading, dataUpdatedAt } = useQuery({
    ...artworkControllerFindOneOptions({ path: { id: numericId ?? 0 } }),
    enabled: isEditing,
    refetchOnMount: 'always',
  });

  // Invalid id (non-numeric / non-positive) or load error → toast once + redirect.
  useEffect(() => {
    const failed = (!!artworkId && numericId === null) || (!!error && !!artworkId);
    if (!failed || !artworkId || errorToastKeyRef.current === artworkId) return;
    errorToastKeyRef.current = artworkId;
    toast.danger('Failed to load artwork.');
    router.replace(routesConstant.artwork);
  }, [artworkId, numericId, error, router]);

  useEffect(() => {
    void syncArtworkUserFonts(numericId);
    return () => {
      void syncArtworkUserFonts(null);
    };
  }, [numericId]);

  // The enabled runtime plugins: the Element menu offers them, new artwork included.
  useEffect(() => {
    void ensureEnabledRuntimePlugins();
  }, []);

  const [pendingDraft, setPendingDraft] = useState<ArtworkDraftRecord | null>(null);
  const draftCheckedRef = useRef(false);
  const [isPreparingPlugins, setPreparingPlugins] = useState(false);
  /** The latest hydration asked for; an earlier one still loading plugins is dropped. */
  const hydrationRef = useRef(0);
  useEffect(
    () => () => {
      hydrationRef.current += 1;
    },
    [],
  );

  /**
   * Hydrate the editor from the server (optionally with a draft) and reset the baselines,
   * once the runtime plugin versions both pin are loaded (reading a layer is synchronous):
   * at once when they are (or nothing is pinned), else after loading them.
   */
  const hydrateFromServer = useCallback(
    (artwork: ArtworkResponseDto, draft?: ArtworkDraftRecord): void => {
      const hydration = ++hydrationRef.current;
      const hydrate = () => {
        hydrateArtworkDocument(artwork, { draft: draft?.snapshot });
        const document = readArtworkDocument();
        useArtworkEditorStore
          .getState()
          .setListingThumbnailPageId(artwork.thumbnail ? (document.pages[0]?.id ?? null) : null);
        notifyUnreadableRuntimeLayers(document);
        void prefetchRuntimeArtworkAssets(artwork.id, document);
        setName(draft?.name ?? artwork.name);
        setLastSavedName(artwork.name);
        setDpi(draft?.dpi ?? readArtworkDpi(artwork));
        setLastSavedDpi(readArtworkDpi(artwork));
        setLoadedQueryVersion(dataUpdatedAt);
        setPreparingPlugins(false);
      };
      const pinned = [artwork, draft?.snapshot];
      if (runtimePluginPinsLoaded(pinned)) {
        hydrate();
        return;
      }
      setPreparingPlugins(true);
      void prepareRuntimePluginsFor(pinned).then(() => {
        if (hydration === hydrationRef.current) hydrate();
      });
    },
    [dataUpdatedAt],
  );

  // Hydrate once per fetch (guarded by dataUpdatedAt). A newer client-side draft
  // defers hydration and is surfaced to the caller for a recovery prompt.
  useEffect(() => {
    const artwork = data?.data;
    if (!artwork || !isEditing || loadedQueryVersion === dataUpdatedAt) return;
    if (draftCheckedRef.current) {
      hydrateFromServer(artwork);
      return;
    }
    draftCheckedRef.current = true;
    const key = resolveDraftKey(numericId);
    getDraft(key)
      .then((draft) => {
        const serverUpdatedAt = Date.parse(artwork.updatedAt);
        const draftIsNewer =
          !!draft &&
          isRestorableDraftDocument(draft.snapshot) &&
          Number.isFinite(serverUpdatedAt) &&
          draft.savedAt > serverUpdatedAt;
        if (draftIsNewer) {
          setPendingDraft(draft);
          return;
        }
        // No draft, a pre-pages draft, or the server is newer (saved elsewhere) → API wins.
        hydrateFromServer(artwork);
        if (draft) void clearDraft(key);
      })
      .catch(() => hydrateFromServer(artwork));
  }, [data, dataUpdatedAt, isEditing, loadedQueryVersion, numericId, hydrateFromServer]);

  const restoreDraft = useCallback(() => {
    const artwork = data?.data;
    if (!pendingDraft || !artwork) return;
    hydrateFromServer(artwork, pendingDraft);
    setPendingDraft(null);
  }, [pendingDraft, data?.data, hydrateFromServer]);

  /** Discard the pending draft and hydrate from the server. */
  const discardDraft = useCallback(() => {
    if (!pendingDraft) return;
    void clearDraft(pendingDraft.id);
    setPendingDraft(null);
    const artwork = data?.data;
    if (artwork) hydrateFromServer(artwork);
  }, [pendingDraft, data?.data, hydrateFromServer]);

  const isHydrated = loadedQueryVersion !== null;
  const dirty =
    !isEditing || (isHydrated && (name !== lastSavedName || dpi !== lastSavedDpi || hasDirtyPages));

  const mutation = useMutation({
    mutationKey: ['save-artwork'],
    networkMode: 'always',
    mutationFn: async ({ name: artworkName, dpi: artworkDpi, silent }: SaveVariables) =>
      sendArtworkSave(
        numericId,
        artworkName,
        artworkDpi === lastSavedDpi ? undefined : artworkDpi,
        silent,
      ),
    onSuccess: async (result, { name: savedName, dpi: savedDpi, silent }) => {
      const { artwork, savedPageIds } = result;
      const store = useArtworkEditorStore.getState();
      setLastSavedName(savedName);
      setLastSavedDpi(savedDpi);
      void clearDraft(resolveDraftKey(numericId));
      void result.saveThumbnailsInBackground?.().then((changed) => {
        if (!changed) return;
        for (const queryKey of artworkThumbnailQueryKeys()) {
          void queryClient.invalidateQueries({ queryKey });
        }
        if (numericId !== null) {
          void queryClient.invalidateQueries({
            queryKey: artworkControllerFindOneQueryKey({ path: { id: numericId } }),
            refetchType: 'none',
          });
        }
      });

      if (silent) {
        // The campaign steps reuse a fetched artwork for minutes: mark it stale (no
        // refetch under the editor), so their next use fetches the saved one.
        if (numericId !== null) {
          void queryClient.invalidateQueries({
            queryKey: artworkControllerFindOneQueryKey({ path: { id: numericId } }),
            refetchType: 'none',
          });
        }
        for (const queryKey of artworkThumbnailQueryKeys()) {
          void queryClient.invalidateQueries({ queryKey, refetchType: 'none' });
        }
        // Stay in the editor: adopt the server ids of layouts/layers created
        // locally, so the next save updates them instead of re-creating them.
        // Edited while the request was in flight → keep the local state (still
        // dirty); the next save re-sends those pages in full, which is correct.
        if (!isContentUnchangedSince(result)) return;
        if (artwork) {
          hydrateArtworkDocument(artwork, {
            activePageId: store.activePageId,
            keepLayerAspectLocks: true,
          });
        } else {
          store.clearDirtyPages(savedPageIds);
        }
        return;
      }
      store.clearDirtyPages(savedPageIds);
      store.setPersistedContentKey(artworkContentKey(readArtworkDocument()));

      await Promise.all(
        artworkThumbnailQueryKeys().map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      );
      if (isEditing && numericId !== null) {
        await queryClient.invalidateQueries({
          queryKey: artworkControllerFindOneQueryKey({ path: { id: numericId } }),
        });
      }

      toast.success(isEditing ? 'Saved' : 'Artwork created');
      // US-03I AC-01: Automatically redirect back to the Artwork List or Folder after save.
      const folderId = searchParams.get('folderId');
      router.replace(folderId ? routesConstant.artworkFolder(folderId) : routesConstant.artwork);
    },
    onError: (saveError) => {
      // Prefer the server's own error text (details.message → message) over the generic fallback.
      toast.danger(apiErrorMessage(saveError, 'Save failed. Please try again.'));
    },
  });

  const save = useCallback(() => {
    const trimmed = name.trim();
    if (mutation.isPending || !trimmed) return;
    mutation.mutate({ name: trimmed, dpi, silent: false });
  }, [mutation, name, dpi]);

  /** Persists unsaved pages without leaving the editor. Rejects when the save fails. */
  const saveSilently = useCallback(async (): Promise<void> => {
    await mutation.mutateAsync({ name: name.trim() || lastSavedName, dpi, silent: true });
  }, [mutation, name, lastSavedName, dpi]);

  return {
    isEditing,
    numericId,
    isLoading: isEditing && (isLoading || isPreparingPlugins),
    isSaving: mutation.isPending,
    error,
    dirty,
    name,
    setName,
    dpi,
    setDpi,
    isDpiDirty: dpi !== lastSavedDpi,
    save,
    saveSilently,
    pendingDraft,
    restoreDraft,
    discardDraft,
  };
}
