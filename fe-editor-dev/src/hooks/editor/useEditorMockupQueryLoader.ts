import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { MockupCategory } from '@/enums/mockup.enum';
import { mockupControllerFindOneOptions } from '@/lib/api/@tanstack/react-query.gen';
import { Mockups } from '@/lib/api/sdk.gen';
import type { MockupResponseDto } from '@/lib/api/types.gen';
import {
  mapBackgroundTransform,
  mapMockupImageTransform,
  mapPrintAreaResponse,
} from '@makeit-pod/core/mockup/serialization/mockupResponseMappers';
import {
  useMockupEditorStore,
  useMockupWorkspaceStore,
  type EditorSnapshot,
} from '@/stores/mockup';
import { routesConstant } from '@/constants/router.constant';
import {
  getDraft,
  clearDraft,
  resolveDraftKey,
  mockupContentKey,
  type MockupDraftRecord,
} from '@/lib/editor/mockupDraftStorage';
import { resetTransformEditingState } from '@/lib/editor/resetTransformEditingState';
import { clearTransformSession } from '@/lib/editor/transformSessionStorage';

const REQUEST_TIMEOUT_MS = 30_000;

const LOAD_FAILURE_MESSAGE = 'Failed to load mockup. Please try again.';

function buildServerSnapshot(mockup: MockupResponseDto): EditorSnapshot {
  const primaryProductImage = mockup.mockupProductImages?.[0];
  return {
    printAreas: (mockup.printAreas ?? []).map(mapPrintAreaResponse),
    mockupImageTransform: mapMockupImageTransform(primaryProductImage),
    backgroundTransform: mapBackgroundTransform(mockup.background),
  };
}

function setWorkspaceMockup(mockup: MockupResponseDto): void {
  const mockupKey = String(mockup.id);
  const primaryProductImage = mockup.mockupProductImages?.[0];
  useMockupWorkspaceStore.setState({
    selectedMockups: [
      {
        id: mockupKey,
        name: mockup.name,
        preview: mockup.thumbnail ?? '',
        category: MockupCategory.YOUR_PRODUCT_PHOTO,
        productImageId: primaryProductImage?.productImageId,
      },
    ],
    activeMockupId: mockupKey,
  });
}

export function useEditorMockupQueryLoader(routeMockupId?: string) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedMockupId = routeMockupId ?? searchParams.get('id') ?? searchParams.get('mockupId');
  const [loadedQueryVersion, setLoadedQueryVersion] = useState<number | null>(null);
  const errorToastKeyRef = useRef<string | null>(null);
  const [pendingDraft, setPendingDraft] = useState<MockupDraftRecord | null>(null);
  const draftCheckedRef = useRef(false);
  const draftCheckPendingRef = useRef(false);

  const mockupId = useMemo(() => {
    if (!requestedMockupId) return null;
    const parsed = Number.parseInt(requestedMockupId, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [requestedMockupId]);

  const { data, error, isLoading, dataUpdatedAt } = useQuery({
    ...mockupControllerFindOneOptions({ path: { id: mockupId ?? 0 } }),
    enabled: mockupId !== null,
    refetchOnMount: 'always',
    queryFn: async ({ signal }) => {
      const { data } = await Mockups.mockupControllerFindOne({
        path: { id: mockupId ?? 0 },
        signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
        throwOnError: true,
      });
      return data;
    },
  });

  const handleLoadFailure = useCallback(() => {
    if (!requestedMockupId || errorToastKeyRef.current === requestedMockupId) return;

    errorToastKeyRef.current = requestedMockupId;
    toast.error(LOAD_FAILURE_MESSAGE);
    router.replace(routesConstant.mockup);
  }, [requestedMockupId, router]);

  useEffect(() => {
    if (!requestedMockupId || mockupId !== null || errorToastKeyRef.current === requestedMockupId)
      return;

    handleLoadFailure();
  }, [mockupId, requestedMockupId, handleLoadFailure]);

  useEffect(() => {
    if (!error || !requestedMockupId || errorToastKeyRef.current === requestedMockupId) return;

    handleLoadFailure();
  }, [error, requestedMockupId, handleLoadFailure]);

  const hydrateFromServer = useCallback(
    (mockup: MockupResponseDto) => {
      const mockupKey = String(mockup.id);
      const preview = mockup.thumbnail ?? '';
      const snapshot = buildServerSnapshot(mockup);

      setWorkspaceMockup(mockup);

      useMockupEditorStore.setState({
        allPrintAreas: { [mockupKey]: snapshot.printAreas },
        allMockupImageTransforms: { [mockupKey]: snapshot.mockupImageTransform },
        allBackgroundTransforms: { [mockupKey]: snapshot.backgroundTransform },
        mockupImageTransform: snapshot.mockupImageTransform,
        backgroundTransform: snapshot.backgroundTransform,
        currentMockupImageUrl: preview,
        replacedMockupImage: preview,
        revealAnimation: { isAnimating: false, previousImageUrl: null, newImageUrl: null },
        selectedNodeId: null,
        selectedPrintAreaId: null,
        selectedPrintAreaIds: [],
        isPrintAreaSelected: false,
        selectedLayerType: null,
      });

      useMockupEditorStore.getState().reset(snapshot);
      setLoadedQueryVersion(dataUpdatedAt);
    },
    [dataUpdatedAt],
  );

  useEffect(() => {
    const mockup = (data as { data?: MockupResponseDto } | undefined)?.data;
    if (!data || !requestedMockupId || loadedQueryVersion === dataUpdatedAt) return;

    if (!mockup) {
      handleLoadFailure();
      return;
    }

    if (!draftCheckedRef.current) {
      draftCheckedRef.current = true;
      draftCheckPendingRef.current = true;
      resetTransformEditingState();
      const key = resolveDraftKey(mockupId);
      const serverSnapshot = buildServerSnapshot(mockup);

      getDraft(key)
        .then((draft) => {
          draftCheckPendingRef.current = false;
          if (!draft || draft.contentKey === mockupContentKey(serverSnapshot)) {
            void clearDraft(key);
            hydrateFromServer(mockup);
            return;
          }

          const serverUpdatedAt = Date.parse(mockup.updatedAt);
          const draftIsNewer = Number.isFinite(serverUpdatedAt) && draft.savedAt > serverUpdatedAt;

          if (draftIsNewer) {
            setWorkspaceMockup(mockup);
            setLoadedQueryVersion(dataUpdatedAt);
            setPendingDraft(draft);
          } else {
            hydrateFromServer(mockup);
            void clearDraft(key);
          }
        })
        .catch(() => {
          draftCheckPendingRef.current = false;
          hydrateFromServer(mockup);
        });
      return;
    }

    if (draftCheckPendingRef.current) return;
    hydrateFromServer(mockup);
  }, [
    data,
    dataUpdatedAt,
    loadedQueryVersion,
    requestedMockupId,
    mockupId,
    handleLoadFailure,
    hydrateFromServer,
  ]);

  const restoreDraft = useCallback(() => {
    if (!pendingDraft || mockupId === null) return;
    const draft = pendingDraft;
    const mockupKey = String(mockupId);
    const mockup = (data as { data?: MockupResponseDto } | undefined)?.data;
    const preview = mockup?.thumbnail ?? '';

    useMockupWorkspaceStore.setState((prev) => ({
      selectedMockups: prev.selectedMockups.map((m) =>
        m.id === mockupKey ? { ...m, name: draft.name } : m,
      ),
    }));

    useMockupEditorStore.setState({
      allPrintAreas: { [mockupKey]: draft.snapshot.printAreas },
      allMockupImageTransforms: { [mockupKey]: draft.snapshot.mockupImageTransform },
      allBackgroundTransforms: { [mockupKey]: draft.snapshot.backgroundTransform },
      mockupImageTransform: draft.snapshot.mockupImageTransform,
      backgroundTransform: draft.snapshot.backgroundTransform,
      currentMockupImageUrl: preview,
      replacedMockupImage: preview,
      revealAnimation: { isAnimating: false, previousImageUrl: null, newImageUrl: null },
    });

    useMockupEditorStore.getState().reset(draft.snapshot);

    setPendingDraft(null);
    setLoadedQueryVersion(dataUpdatedAt);
  }, [pendingDraft, mockupId, data, dataUpdatedAt]);

  const discardDraft = useCallback(() => {
    if (!pendingDraft) return;
    void clearDraft(pendingDraft.id);
    if (mockupId !== null) clearTransformSession(mockupId);
    setPendingDraft(null);
    const mockup = (data as { data?: MockupResponseDto } | undefined)?.data;
    if (mockup) {
      hydrateFromServer(mockup);
    }
  }, [pendingDraft, mockupId, data, hydrateFromServer]);

  return {
    isHydratingFromQuery:
      mockupId !== null && loadedQueryVersion !== dataUpdatedAt && !error && (isLoading || !!data),
    pendingDraft,
    restoreDraft,
    discardDraft,
  };
}
