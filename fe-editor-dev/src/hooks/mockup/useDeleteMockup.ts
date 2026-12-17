'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import {
  mockupControllerFindAllQueryKey,
  mockupControllerFindAllInfiniteQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';
import { Mockups } from '@/lib/api/sdk.gen';
import { useModalStore } from '@/stores/modalStore';

export function useDeleteMockup() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationKey: ['delete-mockup'],
    mutationFn: async (id: number) => {
      await Mockups.mockupControllerRemove({ path: { id } });
    },
    onMutate: () => {
      useModalStore.setState((s) => ({
        deleteModal: { ...s.deleteModal, isLoading: true },
      }));
    },
    onSuccess: () => {
      useModalStore.setState((s) => ({
        deleteModal: { ...s.deleteModal, isOpen: false, isLoading: false },
      }));
      // Invalidate both regular and infinite query keys used by MockupView and MockupListView
      queryClient.invalidateQueries({ queryKey: mockupControllerFindAllQueryKey() });
      queryClient.invalidateQueries({ queryKey: mockupControllerFindAllInfiniteQueryKey() });
      toast.success('Mockup deleted');
    },
    onError: () => {
      useModalStore.setState((s) => ({
        deleteModal: { ...s.deleteModal, isLoading: false },
      }));
      toast.danger('Delete failed. Please try again.');
    },
  });

  return mutation;
}
