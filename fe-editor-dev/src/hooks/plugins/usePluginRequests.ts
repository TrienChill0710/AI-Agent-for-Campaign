'use client';

import { useQuery } from '@tanstack/react-query';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { pluginRequestApi } from '@/lib/services/pluginRequest.service';

export const pluginRequestsQueryKey = (shopId: number | undefined) => ['plugin-requests', shopId];

/**
 * The shop's plugin requests, newest first; idle until the shop is known. `isShopUnknown`
 * once the account loaded without a shop: the query would otherwise wait forever.
 */
export function usePluginRequests() {
  const { shopId, isLoading: isUserLoading } = useCurrentUser();
  const query = useQuery({
    queryKey: pluginRequestsQueryKey(shopId),
    queryFn: () => pluginRequestApi(shopId as number).list(),
    enabled: shopId !== undefined,
  });
  return { ...query, isShopUnknown: !isUserLoading && shopId === undefined };
}
