/**
 * Loads the saved storefront settings for one page and hands them back in the
 * editor's flat shape.
 *
 * The API returns populated defaults when a shop has never saved, so `settings`
 * is only `undefined` while the first request is in flight.
 */

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { apiToStorefrontSettings } from '@/lib/storefront-settings/storefront-settings-mapper.util';
import { fetchStorefrontSettings } from '@/lib/services/storefront-settings.service';
import type { StorefrontSettingsPage } from '@/types/storefront-settings-api.types';
import type { StorefrontSettings } from '@/types/storefront-settings.types';

export const STOREFRONT_SETTINGS_QUERY_KEY = 'storefront-settings';

export const storefrontSettingsQueryKey = (page: StorefrontSettingsPage) => [
  STOREFRONT_SETTINGS_QUERY_KEY,
  page,
];

export interface UseStorefrontSettingsResult {
  /** `undefined` only before the first response lands. */
  settings: StorefrontSettings | undefined;
  /** `true` until the shop saves for the first time. */
  isDefault: boolean;
  /** Bumps on every save; identifies which server revision a draft was seeded from. */
  version: number;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
}

export default function useStorefrontSettings(
  page: StorefrontSettingsPage,
): UseStorefrontSettingsResult {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: storefrontSettingsQueryKey(page),
    queryFn: () => fetchStorefrontSettings(page),
    /* Deliberately no `placeholderData: previous`. Unlike a paginated table,
       holding the previous page's settings on screen would show one storefront
       page's configuration under another page's tab — and it could be saved
       back to the wrong page. Better to show a loading state. */
  });

  /* Memoized on `data`: the draft in the view is seeded from this object, so a
     fresh identity every render would re-seed it and discard unsaved edits. */
  const settings = useMemo(
    () => (data ? apiToStorefrontSettings(data.settings) : undefined),
    [data],
  );

  return {
    settings,
    isDefault: data?.isDefault ?? true,
    version: data?.version ?? 0,
    isLoading,
    isError,
    error,
    refetch,
  };
}
