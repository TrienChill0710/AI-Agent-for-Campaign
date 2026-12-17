/** A merchant's request for a plugin the team should build (see `pluginRequest.service.ts`). */

export const PLUGIN_REQUEST_USES = ['artwork_element', 'buyer_personalization', 'other'] as const;
export type PluginRequestUse = (typeof PLUGIN_REQUEST_USES)[number];

export const PLUGIN_REQUEST_USE_LABELS: Record<PluginRequestUse, string> = {
  artwork_element: 'Artwork element',
  buyer_personalization: 'Buyer personalization',
  other: 'Other',
};

export const PLUGIN_REQUEST_STATUSES = [
  'submitted',
  'in_review',
  'in_progress',
  'done',
  'rejected',
] as const;
export type PluginRequestStatus = (typeof PLUGIN_REQUEST_STATUSES)[number];

export const PLUGIN_REQUEST_STATUS_LABELS: Record<PluginRequestStatus, string> = {
  submitted: 'Submitted',
  in_review: 'In review',
  in_progress: 'In progress',
  done: 'Done',
  rejected: 'Rejected',
};

export interface PluginRequestImage {
  fileName: string;
  /** Null until requests are stored by the backend: the mock keeps no files. */
  url: string | null;
}

export interface PluginRequest {
  id: string;
  name: string;
  description: string;
  usedFor: PluginRequestUse;
  buyerControls: string | null;
  /** `YYYY-MM-DD`. */
  neededBy: string | null;
  referenceImages: PluginRequestImage[];
  status: PluginRequestStatus;
  /** Why it was rejected, or what the team says about it. */
  statusNote: string | null;
  /** The plugin built for it, once done. */
  pluginId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePluginRequestBody {
  name: string;
  description: string;
  usedFor: PluginRequestUse;
  buyerControls?: string;
  /** `YYYY-MM-DD`; empty for none. */
  neededBy?: string;
  referenceImages?: File[];
}
