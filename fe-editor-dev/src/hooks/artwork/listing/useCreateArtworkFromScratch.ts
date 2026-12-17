'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import {
  artworkControllerFindAllInfiniteQueryKey,
  artworkControllerFindAllQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';
import { ArtWork } from '@/lib/api/sdk.gen';
import { snapshotToCreateDto } from '@makeit-pod/core/artwork/serialization/artworkSerialization';
import { buildBlankArtworkSnapshot } from '@makeit-pod/core/artwork/model/blankArtwork';
import { useArtworkSetupForm } from '@/hooks/artwork/editor/useArtworkSetupForm';
import { routesConstant } from '@/constants/router.constant';
import type { SetupOption } from '@/types/artwork.types';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { withArtworkDpi } from '@/lib/artwork/artworkDpi';
import { getDefaultSetupResolution } from '@/lib/artwork/setupArtwork';

interface UseCreateArtworkFromScratchParams {
  setupOptions: SetupOption[];
}

export function useCreateArtworkFromScratch({ setupOptions }: UseCreateArtworkFromScratchParams) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const form = useArtworkSetupForm({
    setupOptions,
    initialOptionId: setupOptions[0]?.id ?? null,
    initialLocked: false,
  });
  const resetForm = form.reset;

  useEffect(() => {
    if (isOpen) {
      resetForm({
        optionId: setupOptions[0]?.id ?? null,
        locked: false,
      });
    }
  }, [isOpen, resetForm, setupOptions]);

  const mutation = useMutation({
    mutationKey: ['artwork', 'create-from-scratch'],
    mutationFn: async () => {
      if (!form.canSubmit || form.widthPx === null || form.heightPx === null) {
        throw new Error('Invalid artwork setup');
      }

      const projectName = 'Untitled Artwork';
      const snapshot = buildBlankArtworkSnapshot(form.widthPx, form.heightPx);

      const { data } = await ArtWork.artworkControllerCreate({
        body: withArtworkDpi(
          snapshotToCreateDto(artworkLayerSet, snapshot, projectName),
          form.resolutionValue === getDefaultSetupResolution()
            ? undefined
            : (form.resolutionValue ?? undefined),
        ),
        throwOnError: true,
      });

      return data;
    },
    onSuccess: async (response) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: artworkControllerFindAllQueryKey() }),
        queryClient.invalidateQueries({ queryKey: artworkControllerFindAllInfiniteQueryKey() }),
      ]);

      const newId = response?.data?.id;
      if (!newId) {
        toast.danger('Failed to create artwork. Please try again.');
        return;
      }

      setIsOpen(false);
      router.push(routesConstant.artworkEditor(newId));
    },
    onError: () => {
      toast.danger('Failed to create artwork. Please try again.');
    },
  });

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!mutation.isPending) setIsOpen(nextOpen);
    },
    [mutation.isPending],
  );

  const handleSubmit = useCallback(() => {
    if (!form.canSubmit || mutation.isPending) return;
    mutation.mutate();
  }, [form.canSubmit, mutation]);

  return {
    isOpen,
    isCreating: mutation.isPending,
    open: () => setIsOpen(true),
    setIsOpen: handleOpenChange,
    handleSubmit,
    ...form,
  };
}
