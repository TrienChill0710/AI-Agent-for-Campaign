/**
 * Storefront Settings — admin API.
 *
 * Thin wrappers over the **generated** `StorefrontSettings` SDK class
 * (`pnpm generate-api`), which now covers every admin endpoint. They exist only
 * to unwrap the `{ data, message, timestamp }` envelope and throw on error, so
 * callers work with the settings record directly.
 *
 * Auth (JWT + refresh) is already handled by `client.gen`.
 *
 * The public `GET /api/public/storefront-settings` endpoint is intentionally not
 * wrapped — it is for the theme app extension, not this editor.
 */

import { StorefrontSettings } from '@/lib/api/sdk.gen';
import type {
  StorefrontSettingsPage,
  StorefrontSettingsPageData,
  UpdateStorefrontSettingsBody,
} from '@/types/storefront-settings-api.types';

/**
 * Settings for one storefront page. The API returns populated defaults (with
 * `isDefault: true`) when the shop has never saved, so a 404 is not expected.
 */
export const fetchStorefrontSettings = async (
  page: StorefrontSettingsPage,
): Promise<StorefrontSettingsPageData> => {
  const { data, error } = await StorefrontSettings.storefrontSettingsControllerFindOne({
    path: { page },
  });

  if (error) {
    throw error;
  }

  return data.data;
};

export const updateStorefrontSettings = async (
  page: StorefrontSettingsPage,
  settings: UpdateStorefrontSettingsBody,
): Promise<StorefrontSettingsPageData> => {
  const { data, error } = await StorefrontSettings.storefrontSettingsControllerUpdate({
    path: { page },
    body: settings,
  });

  if (error) {
    throw error;
  }

  return data.data;
};

/** Restore one page to the system defaults. Returns the reset record. */
export const resetStorefrontSettings = async (
  page: StorefrontSettingsPage,
): Promise<StorefrontSettingsPageData> => {
  const { data, error } = await StorefrontSettings.storefrontSettingsControllerReset({
    path: { page },
  });

  if (error) {
    throw error;
  }

  return data.data;
};
