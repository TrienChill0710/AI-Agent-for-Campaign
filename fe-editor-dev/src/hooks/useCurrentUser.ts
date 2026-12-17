'use client';

import { useQuery } from '@tanstack/react-query';
import { authControllerGetMeOptions } from '@/lib/api/@tanstack/react-query.gen';
import { getShopName, getUserInitials } from '@/utils/user-identity.util';

export interface CurrentUser {
  readonly shopId?: number;
  readonly shopDomain?: string;
  /** Store name without the `.myshopify.com` suffix. */
  readonly shopName: string;
  /** Two-letter initials for the avatar. */
  readonly initials: string;
  readonly isLoading: boolean;
}

/**
 * The signed-in account, read from the same `getMe` query `MainLayout` already
 * issues — React Query dedupes it, so this adds no extra request.
 *
 * The API returns only `shopId` and `shopDomain`, so display values derive from
 * the domain until the backend exposes a personal name.
 */
export function useCurrentUser(): CurrentUser {
  const { data, isLoading } = useQuery({ ...authControllerGetMeOptions() });

  const shopDomain = data?.data?.shopDomain;

  return {
    shopId: data?.data?.shopId,
    shopDomain,
    shopName: getShopName(shopDomain),
    initials: getUserInitials(shopDomain),
    isLoading,
  };
}
