/**
 * Save and reset mutations for one storefront settings page.
 *
 * Save publishes straight to the storefront — there is no draft/publish split
 * (spec §6, resolved with the product owner). Both mutations invalidate the
 * page's query so the view re-seeds from the server's authoritative record.
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from '@/components/system/Toast/Toast';
import {
  resetStorefrontSettings,
  updateStorefrontSettings,
} from '@/lib/services/storefront-settings.service';
import { storefrontSettingsToApi } from '@/lib/storefront-settings/storefront-settings-mapper.util';
import { storefrontSettingsQueryKey } from './useStorefrontSettings';
import type { StorefrontSettingsPage } from '@/types/storefront-settings-api.types';
import type { StorefrontSettings } from '@/types/storefront-settings.types';

export interface UseStorefrontSettingsActionsResult {
  save: (settings: StorefrontSettings) => void;
  /**
   * Restore this page to system defaults.
   *
   * Wired but unrendered: the header design carries no Reset control. Kept here
   * so adding the button later is a one-line change.
   */
  reset: () => void;
  isSaving: boolean;
  isResetting: boolean;
}

export default function useStorefrontSettingsActions(
  page: StorefrontSettingsPage,
): UseStorefrontSettingsActionsResult {
  const queryClient = useQueryClient();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: storefrontSettingsQueryKey(page) });

  const saveMutation = useMutation({
    mutationFn: (settings: StorefrontSettings) =>
      updateStorefrontSettings(page, storefrontSettingsToApi(settings)),
    onSuccess: () => {
      invalidate();
      toast.success('Storefront settings saved.');
    },
    /* The raw server error is not shown: it can carry backend detail a merchant
       cannot act on. The failure is still surfaced, just in their terms. */
    onError: () => {
      toast.danger('Could not save your storefront settings. Please try again.');
    },
  });

  const resetMutation = useMutation({
    mutationFn: () => resetStorefrontSettings(page),
    onSuccess: () => {
      invalidate();
      toast.success('Storefront settings reset to defaults.');
    },
    onError: () => {
      toast.danger('Could not reset your storefront settings. Please try again.');
    },
  });

  return {
    save: saveMutation.mutate,
    reset: resetMutation.mutate,
    isSaving: saveMutation.isPending,
    isResetting: resetMutation.isPending,
  };
}
