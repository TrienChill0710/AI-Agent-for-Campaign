'use client';

import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import { getCanvaRedirectOrigin, isCanvaOauthMessage } from '@/constants/canva.constant';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  artworkControllerImportCanvaMutation,
  canvaControllerGetConnectionOptions,
  canvaControllerStartOauthMutation,
  canvaControllerVerifySessionLayersMutation,
} from '@/lib/api/@tanstack/react-query.gen';
import { Canva } from '@/lib/api/sdk.gen';
import type {
  CanvaDesignListItemDto,
  CanvaImportLayerTreeNodeDto,
  UseCanvaDesignResponseDto,
} from '@/lib/api/types.gen';
import {
  abortRequest,
  getImportLayerTargetOptions,
  getRequestErrorMessage,
  hasAbortedRequestSignal,
  IMPORT_FAILED_TOAST_TITLE,
  type ImportLayerItem,
  isAbortLikeError,
  waitForImportPrepareJob,
} from '@/utils/artworkImport.util';
import { useImportJobStatus } from './useImportJobStatus';
import { useImportLayerSelection } from './useImportLayerSelection';

const CANVA_DESIGNS_PAGE_SIZE = 20;
const CANVA_SEARCH_DEBOUNCE_MS = 300;
const CANVA_CONNECTION_POLL_INTERVAL = 2000;
const CANVA_POPUP_POLL_INTERVAL = 500;
const CANVA_OAUTH_WINDOW_NAME = 'canva-oauth';
const CANVA_OAUTH_WINDOW_WIDTH = 600;
const CANVA_OAUTH_WINDOW_HEIGHT = 720;

export type CanvaConnectionStatus = 'checking' | 'connecting' | 'disconnected' | 'connected';

export interface ParsedCanvaDesign {
  importId: string;
  designId: string;
  designName: string;
  thumbnailUrl: string | null;
  pageCount: number | null;
  layers: ImportLayerItem[];
}

interface UseImportCanvaParams {
  isOpen: boolean;
}

const flattenSupportedLayers = (
  nodes: ReadonlyArray<CanvaImportLayerTreeNodeDto> | undefined,
): ImportLayerItem[] =>
  (nodes ?? []).flatMap((node) => {
    const children = flattenSupportedLayers(node.children);

    if (!node.supported) {
      return children;
    }

    const targetOptions = getImportLayerTargetOptions(node.allowedElementTypes);

    return [
      {
        id: node.id,
        name: node.name,
        previewUrl: node.previewUrl ?? null,
        targetType: node.defaultElementType ?? targetOptions[0].id,
        targetOptions,
      },
      ...children,
    ];
  });

const buildParsedCanvaDesign = (
  response: UseCanvaDesignResponseDto,
  design: CanvaDesignListItemDto,
): ParsedCanvaDesign => ({
  importId: response.importId,
  designId: response.designId,
  designName: response.designName || design.name,
  thumbnailUrl: response.thumbnailUrl ?? design.thumbnailUrl ?? null,
  pageCount: typeof design.pageCount === 'number' ? design.pageCount : null,
  layers: flattenSupportedLayers(response.layerTree),
});

const getOauthWindowFeatures = () => {
  const left = Math.max(0, window.screenX + (window.outerWidth - CANVA_OAUTH_WINDOW_WIDTH) / 2);
  const top = Math.max(0, window.screenY + (window.outerHeight - CANVA_OAUTH_WINDOW_HEIGHT) / 2);

  return `popup=yes,width=${CANVA_OAUTH_WINDOW_WIDTH},height=${CANVA_OAUTH_WINDOW_HEIGHT},left=${Math.round(left)},top=${Math.round(top)}`;
};

export function useImportCanva({ isOpen }: UseImportCanvaParams) {
  const popupRef = useRef<Window | null>(null);
  const oauthRedirectOriginRef = useRef<string | null>(null);
  const hasAutoStartedOauthRef = useRef(false);
  const useDesignAbortControllerRef = useRef<AbortController | null>(null);
  const importAbortControllerRef = useRef<AbortController | null>(null);
  const isCancelingRequestsRef = useRef(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [preparingDesignId, setPreparingDesignId] = useState<string | null>(null);
  const [parsedDesign, setParsedDesign] = useState<ParsedCanvaDesign | null>(null);
  const debouncedSearchText = useDebouncedValue(searchText.trim(), CANVA_SEARCH_DEBOUNCE_MS);
  const layerSelection = useImportLayerSelection(parsedDesign?.layers ?? null);
  const importJob = useImportJobStatus();
  const resetLayerSelection = layerSelection.reset;

  const handleRequestError = useCallback((error: unknown, variables: unknown) => {
    if (
      isCancelingRequestsRef.current ||
      isAbortLikeError(error) ||
      hasAbortedRequestSignal(variables)
    ) {
      return;
    }

    toast.danger(IMPORT_FAILED_TOAST_TITLE, getRequestErrorMessage(error));
  }, []);

  const connectionQuery = useQuery({
    ...canvaControllerGetConnectionOptions(),
    enabled: isOpen,
    refetchInterval: isPopupOpen ? CANVA_CONNECTION_POLL_INTERVAL : false,
    refetchOnWindowFocus: false,
  });
  const { refetch: refetchConnection } = connectionQuery;
  const isConnected = connectionQuery.data?.data.connected === true;

  const startOauthMutation = useMutation({
    ...canvaControllerStartOauthMutation(),
    mutationKey: ['canva-oauth-start'],
  });

  const closePopup = useCallback(() => {
    if (popupRef.current && !popupRef.current.closed) {
      popupRef.current.close();
    }
    popupRef.current = null;
    setIsPopupOpen(false);
  }, []);

  const startOauth = useCallback(
    async ({ isManual }: { isManual: boolean }) => {
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.focus();
        return;
      }

      const popup = window.open('', CANVA_OAUTH_WINDOW_NAME, getOauthWindowFeatures());

      if (!popup) {
        if (isManual) {
          toast.warn(
            'Popup blocked',
            'Allow popups for this site, then press Connect Canva again.',
          );
        }
        return;
      }

      popupRef.current = popup;
      setIsPopupOpen(true);

      try {
        const redirectOrigin = getCanvaRedirectOrigin();
        oauthRedirectOriginRef.current = redirectOrigin;
        const response = await startOauthMutation.mutateAsync({
          body: { redirectOrigin },
        });
        popup.location.href = response.data.authorizationUrl;
      } catch (error) {
        closePopup();
        toast.danger('Could not connect to Canva', getRequestErrorMessage(error));
      }
    },
    [closePopup, startOauthMutation],
  );

  useEffect(() => {
    if (!isOpen) {
      hasAutoStartedOauthRef.current = false;
      return;
    }

    if (hasAutoStartedOauthRef.current || connectionQuery.data?.data.connected !== false) {
      return;
    }

    hasAutoStartedOauthRef.current = true;
    void startOauth({ isManual: false });
  }, [connectionQuery.data, isOpen, startOauth]);

  useEffect(() => {
    if (!isPopupOpen) {
      return;
    }

    const timer = window.setInterval(() => {
      if (!popupRef.current || popupRef.current.closed) {
        popupRef.current = null;
        setIsPopupOpen(false);
        void refetchConnection();
      }
    }, CANVA_POPUP_POLL_INTERVAL);

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== oauthRedirectOriginRef.current || !isCanvaOauthMessage(event.data)) {
        return;
      }

      if (event.data.status === 'error') {
        closePopup();
        toast.danger('Could not connect to Canva', event.data.message ?? 'Please try again');
        return;
      }

      void refetchConnection();
    };

    window.addEventListener('message', handleMessage);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('message', handleMessage);
    };
  }, [closePopup, isPopupOpen, refetchConnection]);

  useEffect(() => {
    if (isConnected && popupRef.current) {
      closePopup();
    }
  }, [closePopup, isConnected]);

  const designsQuery = useInfiniteQuery({
    queryKey: ['canva-designs', debouncedSearchText],
    queryFn: async ({ pageParam, signal }) => {
      const { data } = await Canva.canvaControllerListDesigns({
        query: {
          search: debouncedSearchText || undefined,
          cursor: pageParam || undefined,
          limit: CANVA_DESIGNS_PAGE_SIZE,
        },
        signal,
        throwOnError: true,
      });

      return data.data;
    },
    enabled: isOpen && isConnected,
    initialPageParam: '',
    getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
  });

  const designs = useMemo(
    () => designsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [designsQuery.data],
  );
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = designsQuery;
  const isDesignListVisible = isOpen && isConnected && !parsedDesign;

  useEffect(() => {
    const sentinel = loadMoreRef.current;

    if (!sentinel || !isDesignListVisible || !hasNextPage) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || isFetchingNextPage) {
          return;
        }

        void fetchNextPage();
      },
      { rootMargin: '0px 0px 240px 0px', threshold: 0.1 },
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isDesignListVisible, isFetchingNextPage]);

  const useDesignMutation = useMutation({
    mutationKey: ['canva-use-design'],
    mutationFn: async ({ path, signal }: { path: { designId: string }; signal: AbortSignal }) => {
      const queued = await Canva.canvaControllerUseDesign({ path, signal, throwOnError: true });
      const { jobId } = queued.data.data;
      return waitForImportPrepareJob(async () => {
        const job = await Canva.canvaControllerGetUseDesignJob({
          path: { jobId },
          signal,
          throwOnError: true,
        });
        return job.data.data;
      }, signal);
    },
    onError: handleRequestError,
  });

  const verifyLayersMutation = useMutation({
    ...canvaControllerVerifySessionLayersMutation(),
    mutationKey: ['canva-verify-layers'],
    onError: handleRequestError,
  });

  const importCanvaMutation = useMutation({
    ...artworkControllerImportCanvaMutation(),
    mutationKey: ['import-canva'],
    onSuccess: (response) => {
      importJob.trackImportJob(response.data.jobId);
    },
    onError: handleRequestError,
  });

  const handleSearchTextChange = useCallback((value: string) => {
    setSearchText(value);
  }, []);

  const handleConnect = useCallback(() => {
    void startOauth({ isManual: true });
  }, [startOauth]);

  const handleSelectDesign = useCallback(
    async (design: CanvaDesignListItemDto) => {
      if (preparingDesignId) {
        return;
      }

      isCancelingRequestsRef.current = false;
      abortRequest(useDesignAbortControllerRef.current);
      const abortController = new AbortController();
      useDesignAbortControllerRef.current = abortController;
      setPreparingDesignId(design.id);

      try {
        const response = await useDesignMutation.mutateAsync({
          path: { designId: design.id },
          signal: abortController.signal,
        });
        setParsedDesign(buildParsedCanvaDesign(response, design));
        resetLayerSelection();
      } catch (error) {
        if (!isAbortLikeError(error)) {
          setParsedDesign(null);
        }
      } finally {
        if (useDesignAbortControllerRef.current === abortController) {
          useDesignAbortControllerRef.current = null;
        }
        setPreparingDesignId((current) => (current === design.id ? null : current));
      }
    },
    [preparingDesignId, resetLayerSelection, useDesignMutation],
  );

  const handleChangeDesign = useCallback(() => {
    abortRequest(useDesignAbortControllerRef.current);
    useDesignAbortControllerRef.current = null;
    setPreparingDesignId(null);
    setParsedDesign(null);
    resetLayerSelection();
  }, [resetLayerSelection]);

  const { selectedLayers, hasUnresolvedTargetType, getLayerTargetType } = layerSelection;

  const handleImportLayers = useCallback(async () => {
    if (!parsedDesign || selectedLayers.length === 0 || hasUnresolvedTargetType) {
      return;
    }

    const body = {
      selectedLayers: selectedLayers.map((layer) => ({
        layerId: layer.id,
        elementType: getLayerTargetType(layer),
      })),
    };

    isCancelingRequestsRef.current = false;
    abortRequest(importAbortControllerRef.current);
    const abortController = new AbortController();
    importAbortControllerRef.current = abortController;

    try {
      const verification = await verifyLayersMutation.mutateAsync({
        path: { importId: parsedDesign.importId },
        body,
        signal: abortController.signal,
      });
      const { valid, errors } = verification.data;
      const blockingError = errors.find((error) => error.blocking);

      if (!valid || blockingError) {
        toast.danger(
          IMPORT_FAILED_TOAST_TITLE,
          blockingError?.message ?? errors[0]?.message ?? 'Selected layers cannot be imported',
        );
        return;
      }

      const warning = errors[0];
      if (warning) {
        toast.warn('Import warning', warning.message);
      }

      await importCanvaMutation.mutateAsync({
        path: { importId: parsedDesign.importId },
        body,
        signal: abortController.signal,
      });
    } catch (error) {
      if (isAbortLikeError(error)) return;
    } finally {
      if (importAbortControllerRef.current === abortController) {
        importAbortControllerRef.current = null;
      }
    }
  }, [
    getLayerTargetType,
    hasUnresolvedTargetType,
    importCanvaMutation,
    parsedDesign,
    selectedLayers,
    verifyLayersMutation,
  ]);

  const { cancelImportJob } = importJob;

  const reset = useCallback(() => {
    isCancelingRequestsRef.current = true;
    abortRequest(useDesignAbortControllerRef.current);
    abortRequest(importAbortControllerRef.current);
    useDesignAbortControllerRef.current = null;
    importAbortControllerRef.current = null;
    hasAutoStartedOauthRef.current = false;
    closePopup();
    cancelImportJob();
    startOauthMutation.reset();
    useDesignMutation.reset();
    verifyLayersMutation.reset();
    importCanvaMutation.reset();
    setSearchText('');
    setPreparingDesignId(null);
    setParsedDesign(null);
    resetLayerSelection();
  }, [
    cancelImportJob,
    closePopup,
    importCanvaMutation,
    resetLayerSelection,
    startOauthMutation,
    useDesignMutation,
    verifyLayersMutation,
  ]);

  const connectionStatus: CanvaConnectionStatus = isConnected
    ? 'connected'
    : isPopupOpen || startOauthMutation.isPending
      ? 'connecting'
      : connectionQuery.isPending && !connectionQuery.isError
        ? 'checking'
        : 'disconnected';

  return {
    connectionStatus,
    designs,
    isLoadingDesigns: isConnected && designsQuery.isPending,
    isDesignsError: isConnected && designsQuery.isError,
    hasNextPage,
    isFetchingNextPage,
    loadMoreRef,
    searchText,
    hasSearchQuery: debouncedSearchText.length > 0,
    preparingDesignId,
    parsedDesign,
    isImporting:
      verifyLayersMutation.isPending ||
      importCanvaMutation.isPending ||
      importJob.isTrackingImportJob,
    layerSearchText: layerSelection.searchText,
    filteredLayers: layerSelection.filteredLayers,
    selectedLayerIds: layerSelection.selectedLayerIds,
    layerTargetTypes: layerSelection.layerTargetTypes,
    selectedLayerCount: layerSelection.selectedLayerCount,
    hasUnresolvedTargetType,
    areAllVisibleLayersSelected: layerSelection.areAllVisibleLayersSelected,
    isSomeVisibleLayerSelected: layerSelection.isSomeVisibleLayerSelected,
    handleSearchTextChange,
    handleConnect,
    handleSelectDesign,
    handleChangeDesign,
    handleLayerSearchTextChange: layerSelection.handleSearchTextChange,
    handleLayerSelectionChange: layerSelection.handleLayerSelectionChange,
    handleSelectAllVisibleLayers: layerSelection.handleSelectAllVisibleLayers,
    handleLayerTargetTypeChange: layerSelection.handleLayerTargetTypeChange,
    handleImportLayers,
    reset,
  };
}
