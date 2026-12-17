'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import {
  mockupControllerUpdateMutation,
  mockupControllerFindAllQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';

export function useRenameMockup() {
  const queryClient = useQueryClient();

  return useMutation({
    ...mockupControllerUpdateMutation(),
    mutationKey: ['rename-mockup'],
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mockupControllerFindAllQueryKey() });
    },
    onError: () => {
      toast.danger('Rename failed. Please try again.');
    },
  });
}
