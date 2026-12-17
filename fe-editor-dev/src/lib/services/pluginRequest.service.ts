/**
 * Plugin requests: a merchant asks the team for a plugin the shop does not have.
 *
 * The backend has no endpoint for them yet, so requests are kept in this browser
 * (`localPluginRequestApi`), per shop, and reference images are not uploaded (only their
 * names are kept). When `POST/GET /api/plugin-requests` ship (contract in
 * `tasks/spec-plugins-page.md`), add an API-backed `PluginRequestApi` and return it from
 * `pluginRequestApi`; nothing else changes.
 */

import {
  type CreatePluginRequestBody,
  PLUGIN_REQUEST_STATUSES,
  PLUGIN_REQUEST_USES,
  type PluginRequest,
  type PluginRequestStatus,
} from '@/types/plugin-request.types';
import { UserFacingError } from '@/utils/apiError.util';

export interface PluginRequestApi {
  /** The shop's requests, newest first. */
  list(): Promise<PluginRequest[]>;
  create(body: CreatePluginRequestBody): Promise<PluginRequest>;
}

const storageKey = (shopId: number) => `makeit.pluginRequests.${shopId}`;

const optional = (value: string | undefined) => value?.trim() || null;

const isStringOrNull = (value: unknown) => value === null || typeof value === 'string';

/** A stored entry with every field the page reads (an old or edited one is dropped). */
const isRequest = (value: unknown): value is PluginRequest => {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    ['id', 'name', 'description', 'createdAt', 'updatedAt'].every(
      (key) => typeof entry[key] === 'string',
    ) &&
    (PLUGIN_REQUEST_USES as readonly unknown[]).includes(entry.usedFor) &&
    (PLUGIN_REQUEST_STATUSES as readonly unknown[]).includes(entry.status) &&
    ['buyerControls', 'neededBy', 'statusNote', 'pluginId'].every((key) =>
      isStringOrNull(entry[key]),
    ) &&
    Array.isArray(entry.referenceImages) &&
    entry.referenceImages.every(
      (image) =>
        typeof image === 'object' &&
        image !== null &&
        typeof image.fileName === 'string' &&
        isStringOrNull(image.url),
    )
  );
};

/** Requests kept in `storage` (localStorage) under the shop's key. */
export function localPluginRequestApi(storage: Storage, shopId: number): PluginRequestApi {
  const read = (): PluginRequest[] => {
    try {
      const parsed: unknown = JSON.parse(storage.getItem(storageKey(shopId)) ?? '[]');
      // Entry by entry: one bad entry must not cost the others (create writes the list back).
      return Array.isArray(parsed) ? parsed.filter(isRequest) : [];
    } catch {
      return [];
    }
  };

  return {
    async list() {
      return read().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async create(body) {
      const now = new Date().toISOString();
      const status: PluginRequestStatus = 'submitted';
      const request: PluginRequest = {
        id: crypto.randomUUID(),
        name: body.name.trim(),
        description: body.description.trim(),
        usedFor: body.usedFor,
        buyerControls: optional(body.buyerControls),
        neededBy: optional(body.neededBy),
        referenceImages: (body.referenceImages ?? []).map((file) => ({
          fileName: file.name,
          url: null,
        })),
        status,
        statusNote: null,
        pluginId: null,
        createdAt: now,
        updatedAt: now,
      };
      try {
        storage.setItem(storageKey(shopId), JSON.stringify([...read(), request]));
      } catch {
        throw new UserFacingError(
          'Your request could not be saved in this browser. Check that site storage is allowed and try again.',
        );
      }
      return request;
    },
  };
}

/** Where the shop's requests are kept. */
export const pluginRequestApi = (shopId: number): PluginRequestApi =>
  localPluginRequestApi(window.localStorage, shopId);
