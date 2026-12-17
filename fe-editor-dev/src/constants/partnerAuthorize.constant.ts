/** Fiora P05 §3: the permissions the Authorize screen lists for the Fiora app. */
export const FIORA_PERMISSIONS = [
  {
    key: 'sync',
    title: 'Sync creative assets',
    description: 'Send selected cliparts, thumbnails to MakeIt.',
  },
  {
    key: 'flows',
    title: 'Publish and update Flows',
    description: 'Make your Fiora Flows available as effects in the MakeIt Artwork Editor.',
  },
  {
    key: 'storefront',
    title: 'Bring Fiora Flow results to your storefront',
    description:
      'Display AI-generated previews to customers and create final artwork for their orders.',
  },
] as const;

export type FioraPermissionKey = (typeof FIORA_PERMISSIONS)[number]['key'];

export const FIORA_AUTHORIZE_TITLE = 'Authorize “Fiora AI Studio” to access your MakeIt store?';

export const FIORA_AUTHORIZE_INTRO = 'Fiora AI Studio is requesting the following permissions:';

/** Fiora P05 UC02.3: the shop is already linked to another Fiora account. */
export const fioraLinkedElsewhereMessage = (maskedEmail: string | null): string =>
  maskedEmail
    ? `The target account (${maskedEmail}) is already linked to another account. Please disconnect it first before linking.`
    : 'The target account is already linked to another account. Please disconnect it first before linking.';

/**
 * Cancel first tries `window.close()`; a tab the script did not open stays
 * open, so after this delay the request is denied and the partner's
 * `redirect_uri?error=access_denied` takes over.
 */
export const CANCEL_CLOSE_FALLBACK_MS = 300;

/** Generic consent screen (non-Fiora partner apps): a scope in plain words. */
const RESOURCE_WORDS: Record<string, string> = {
  shop: 'your shop details',
  libraries: 'your asset libraries',
};

/**
 * A partner scope (`<resource>:<action>`, `<resource>:*` or `*`, see be-editor
 * `platform-app.constant.ts`) in plain words.
 */
export const describeScope = (scope: string): string => {
  if (scope === '*') return 'Full access to your shop';

  const [resource, action] = scope.split(':');
  const subject = RESOURCE_WORDS[resource] ?? resource;

  if (action === 'read') return `View ${subject}`;
  if (action === 'write') return `Change ${subject}`;
  if (action === '*') return `View and change ${subject}`;
  return scope;
};
