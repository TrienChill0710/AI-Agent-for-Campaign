'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { pluginRequestApi } from '@/lib/services/pluginRequest.service';
import type { CreatePluginRequestBody } from '@/types/plugin-request.types';
import { UserFacingError } from '@/utils/apiError.util';
import { pluginRequestsQueryKey } from './usePluginRequests';

/** Sends a plugin request; the shop's request list is read again once it is saved. */
export function useCreatePluginRequest() {
  const { shopId } = useCurrentUser();
  const queryClient = useQueryClient();
  return useMutation({
    // The modal shows the outcome itself, so the global mutation toasts stay quiet.
    mutationKey: ['create-plugin-request', 'no-message'],
    mutationFn: (body: CreatePluginRequestBody) => {
      if (shopId === undefined) {
        throw new UserFacingError(
          'We could not tell which shop you are signed in to. Reload the page and try again.',
        );
      }
      return pluginRequestApi(shopId).create(body);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pluginRequestsQueryKey(shopId) }),
  });
}
