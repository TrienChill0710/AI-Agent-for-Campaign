'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import toast from '@/components/system/Toast/Toast';
import { FIORA_CONNECTION_QUERY_KEY } from '@/constants/fiora.constant';
import { FioraMutationKey } from '@/enums/fiora.enum';
import { disconnectFiora } from '@/lib/services/fiora.service';
import { publishFioraLinkChange, subscribeFioraLinkChanges } from '@/utils/fiora-link-channel.util';

const refreshFioraLink = (queryClient: ReturnType<typeof useQueryClient>) =>
  queryClient.invalidateQueries({ queryKey: FIORA_CONNECTION_QUERY_KEY });

/**
 * Mounted once in the app shell: another tab connected or disconnected Fiora → reload the link
 * right away, no page reload (spec P05 IN-04).
 */
export function useFioraLinkSync() {
  const queryClient = useQueryClient();
  useEffect(
    () => subscribeFioraLinkChanges(() => void refreshFioraLink(queryClient)),
    [queryClient],
  );
}

/** Disconnect of Setting → Integration (spec P05 §7): both directions, "Disconnected with Fiora". */
export function useDisconnectFiora() {
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation({
    // Registered in MUTATION_MESSAGE.NO_SHOW_MESSAGE_SUCCESS — the toast below is the success
    // message; errors still go through the global error toast.
    mutationKey: [FioraMutationKey.DISCONNECT],
    mutationFn: disconnectFiora,
    onSuccess: async () => {
      await refreshFioraLink(queryClient);
      void publishFioraLinkChange();
      toast.success('Disconnected with Fiora');
    },
  });
  return { disconnect: mutate, isDisconnecting: isPending };
}
