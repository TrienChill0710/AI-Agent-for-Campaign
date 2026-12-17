'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { useMockupEditorStore, useMockupWorkspaceStore } from '@/stores/mockup';
import { Mockups } from '@/lib/api/sdk.gen';
import { uploadFile } from '@/lib/services/upload.service';
import { toMediaPath } from '@makeit-pod/core/shared/mediaPath';
import type { CreateMockupDto, UpdateMockupDto } from '@/lib/api/types.gen';
import type { SelectedMockup } from '@/interfaces/mockup.interface';
import { routesConstant } from '@/constants/router.constant';
import { clearDraft, resolveDraftKey } from '@/lib/editor/mockupDraftStorage';
import {
  mockupControllerFindAllInfiniteQueryKey,
  mockupControllerFindAllQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';
import {
  mapBackgroundRequest,
  mapPrintAreaRequest,
  mapPrintAreaUpdateRequest,
  mapProductImageRequest,
} from '@makeit-pod/core/mockup/serialization/mockupRequestMappers';

const needsUpload = (url?: string) => !!url && /^(blob:|data:)/.test(url);

/** A single-mockup query (`mockupControllerFindOne`), whatever its id. */
const isMockupDetailQuery = (query: { queryKey: readonly unknown[] }) =>
  (query.queryKey[0] as { _id?: string } | undefined)?._id === 'mockupControllerFindOne';

function getSaveSuccessMessage(mockupCount: number, editingMockupId: number | null): string {
  if (mockupCount > 1) return `Saved ${mockupCount} mockups`;
  return editingMockupId !== null ? 'Mockup updated' : 'Mockup created';
}

const resolvePersistedArtworkUrl = async (url?: string): Promise<string | undefined> => {
  if (!url) return undefined;
  if (!needsUpload(url)) return url;

  const response = await fetch(url);
  const blob = await response.blob();
  const extension = blob.type === 'image/jpeg' ? 'jpg' : 'png';
  const file = new File([blob], `artwork.${extension}`, {
    type: blob.type || `image/${extension}`,
  });

  const { fileUrl } = await uploadFile('image', file, { variant: 'original' });
  if (!fileUrl) throw new Error('Failed to persist artwork image');
  return fileUrl;
};

async function buildMockupPayload(mockup: SelectedMockup, mode: 'create'): Promise<CreateMockupDto>;
async function buildMockupPayload(mockup: SelectedMockup, mode: 'update'): Promise<UpdateMockupDto>;
async function buildMockupPayload(
  mockup: SelectedMockup,
  mode: 'create' | 'update',
): Promise<CreateMockupDto | UpdateMockupDto> {
  const state = useMockupEditorStore.getState();
  const isActiveMockup = useMockupWorkspaceStore.getState().activeMockupId === mockup.id;
  const mockupImageTransform = isActiveMockup
    ? state.mockupImageTransform
    : (state.allMockupImageTransforms[mockup.id] ?? state.mockupImageTransform);
  const backgroundTransform = isActiveMockup
    ? state.backgroundTransform
    : (state.allBackgroundTransforms[mockup.id] ?? state.backgroundTransform);
  const printAreasData = state.allPrintAreas[mockup.id] || [];

  if (!mockupImageTransform) throw new Error('Mockup must have a base image');
  if (!mockup.productImageId) throw new Error('Product image not found. Please re-add the mockup.');

  const productImages = [mapProductImageRequest(mockup.productImageId, mockupImageTransform)];

  const mapPrintArea = mode === 'update' ? mapPrintAreaUpdateRequest : mapPrintAreaRequest;
  const printAreasPayload = await Promise.all(
    printAreasData.map(async (pa) =>
      mapPrintArea(pa, await resolvePersistedArtworkUrl(pa.designImage)),
    ),
  );

  const backgroundPayload = backgroundTransform
    ? mapBackgroundRequest(backgroundTransform)
    : undefined;

  return {
    name: mockup.name,
    productImages,
    printAreas: printAreasPayload,
    background: backgroundPayload,
    thumbnail: toMediaPath(mockup.preview),
  };
}

export function useSaveMockup(onSuccess?: () => void, routeMockupId?: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const selectedMockups = useMockupWorkspaceStore((s) => s.selectedMockups);
  const activeMockupId = useMockupWorkspaceStore((s) => s.activeMockupId);
  const printAreas = useMockupEditorStore((s) => s.allPrintAreas);
  const editingMockupId = useMemo(() => {
    const requestedMockupId =
      routeMockupId ?? searchParams.get('id') ?? searchParams.get('mockupId');
    if (!requestedMockupId) return null;

    const parsed = Number.parseInt(requestedMockupId, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [routeMockupId, searchParams]);

  // US-014 / EDGE-CASES D3:
  // - Single mockup: save enabled when the active mockup has >= 1 print area.
  // - Multi mockup: save enabled when at least one mockup has >= 1 print area.
  // Gate on print-area existence (length), not on artwork (designImage),
  // and scope to the active mockup when there is only one.
  const isSaveDisabled = useMemo(() => {
    if (selectedMockups.length <= 1) {
      const activePAs = activeMockupId ? printAreas[activeMockupId] : undefined;
      return !activePAs || activePAs.length < 1;
    }
    const anyMockupHasPrintArea = selectedMockups.some(
      (m) => printAreas[m.id] && printAreas[m.id].length >= 1,
    );
    return !anyMockupHasPrintArea;
  }, [selectedMockups, printAreas, activeMockupId]);

  const mutation = useMutation({
    mutationKey: ['save-mockup'],
    mutationFn: async () => {
      if (selectedMockups.length === 0) throw new Error('No mockup selected');

      // US-014 EC#3: save all selected mockups at once. The mockup loaded from
      // the route (its id matches editingMockupId) is updated in place; every
      // other selected variant is created.
      return Promise.all(
        selectedMockups.map(async (mockup) => {
          if (editingMockupId !== null && mockup.id === String(editingMockupId)) {
            const { data } = await Mockups.mockupControllerUpdate({
              path: { id: editingMockupId },
              body: await buildMockupPayload(mockup, 'update'),
              throwOnError: true,
            });
            return data;
          }

          const { data } = await Mockups.mockupControllerCreate({
            body: await buildMockupPayload(mockup, 'create'),
            throwOnError: true,
          });
          return data;
        }),
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: mockupControllerFindAllQueryKey() }),
        queryClient.invalidateQueries({ queryKey: mockupControllerFindAllInfiniteQueryKey() }),
        // The campaign steps keep a mockup's print areas for minutes: mark them stale, so
        // the next use fetches them (no refetch here, under the editor that is leaving).
        queryClient.invalidateQueries({ predicate: isMockupDetailQuery, refetchType: 'none' }),
      ]);
      // resolveDraftKey(null) resolves to the in-progress new-mockup draft; clear it
      // whenever a save succeeds (also covers the create flow).
      void clearDraft(resolveDraftKey(editingMockupId));
      onSuccess?.();
      toast.success(getSaveSuccessMessage(selectedMockups.length, editingMockupId));
      router.push(routesConstant.mockup);
    },
    onError: () => {
      toast.error('Save failed. Please try again.');
    },
  });

  const handleSave = () => {
    if (isSaveDisabled || mutation.isPending) return;
    mutation.mutate();
  };

  return {
    ...mutation,
    isSaving: mutation.isPending,
    isSaveDisabled,
    handleSave,
  };
}
