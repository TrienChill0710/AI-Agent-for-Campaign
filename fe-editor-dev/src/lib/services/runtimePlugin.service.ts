/**
 * The shop's runtime plugins, for the Plugins page: listing them and their versions, and
 * uploading a new version. The editor loads plugins through `lib/artwork/runtimePlugins/`;
 * this service only manages them.
 */

import { RuntimePlugins } from '@/lib/api/sdk.gen';
import type {
  RuntimePluginVersionResponseDto,
  RuntimePluginsControllerListVersionsResponse,
} from '@/lib/api/types.gen';
import { runtimePluginApi } from '@/lib/artwork/runtimePlugins/source';
import { StorageUploadError, stageFiles } from '@/lib/services/upload.service';
import { apiErrorMessage, apiErrorStatus } from '@/utils/apiError.util';
import { UploadValidationError } from '@/utils/uploadValidation.util';

export type ShopPluginVersion = RuntimePluginVersionResponseDto;

const VERSIONS_PAGE_SIZE = 100;

/** The shop's plugins, each at its newest version, ordered by plugin id. */
export const fetchShopPlugins = (): Promise<ShopPluginVersion[]> => runtimePluginApi.listPlugins();

/** Every version of one of the shop's plugins, newest first. */
export async function fetchPluginVersions(pluginId: string): Promise<ShopPluginVersion[]> {
  const versions: ShopPluginVersion[] = [];
  let page: number | undefined = 1;
  while (page) {
    const response: { data: RuntimePluginsControllerListVersionsResponse } =
      await RuntimePlugins.runtimePluginsControllerListVersions({
        path: { pluginId },
        query: { page, limit: VERSIONS_PAGE_SIZE },
        throwOnError: true,
      });
    versions.push(...response.data.data.data);
    page = response.data.data.pagination.nextPage;
  }
  return versions;
}

export interface PluginVersionUpload {
  /** The manifest file's text as it was picked (see `checkPluginUpload`). */
  manifestText: string;
  bundle: File;
  icon?: File | null;
}

/** Stages the bundle (and icon), then adds the version. Versions are immutable. */
export async function uploadPluginVersion(
  { manifestText, bundle, icon }: PluginVersionUpload,
  { signal }: { signal?: AbortSignal } = {},
): Promise<ShopPluginVersion> {
  const [bundleRef] = await stageFiles('plugin_bundle', [bundle], { signal });
  const iconRef = icon ? (await stageFiles('plugin_icon', [icon], { signal }))[0] : undefined;
  const { data } = await RuntimePlugins.runtimePluginsControllerUploadVersion({
    body: { manifest: manifestText, bundle: bundleRef, ...(iconRef ? { icon: iconRef } : {}) },
    signal,
    throwOnError: true,
  });
  return data.data;
}

const GENERIC_UPLOAD_ERROR = 'Upload failed. Please try again.';

/** What to tell the dev when an upload fails. */
export function uploadErrorMessage(error: unknown): string {
  if (error instanceof UploadValidationError) return error.message;
  if (error instanceof StorageUploadError) {
    return `${error.fileName} could not be stored. Please try again.`;
  }
  switch (apiErrorStatus(error)) {
    case 409:
      return 'This version already exists, and versions cannot be changed. Raise "version" in the manifest and rebuild.';
    case 403:
      return 'Upload refused: the shop has reached its limit of 200 versions or 200 MB of bundles, or your account may not upload plugins.';
    case 413:
      return 'A file is too large: the bundle must be 5 MB or smaller, the icon 256 KB or smaller.';
    default:
      return apiErrorMessage(error, GENERIC_UPLOAD_ERROR);
  }
}
