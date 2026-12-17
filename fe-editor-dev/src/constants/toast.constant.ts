import { BillingMutationKey } from '@/enums/pricing.enum';
import { FioraMutationKey } from '@/enums/fiora.enum';

export const QUERY_MESSAGE = {
  SHOW_MESSAGE_SUCCESS: {} as { [key: string]: boolean },
  NOT_SHOW_MESSAGE_SUCCESS: {} as { [key: string]: boolean },
  NO_SHOW_MESSAGE_ERROR: {
    artworkControllerGetImportPsdStatus: true,
    artworkControllerGetImportStatus: true,
    campaignControllerFindOne: true,
    canvaControllerGetConnection: true,
    libraryControllerSearch: true,
    mockupControllerFindOne: true,
  } as { [key: string]: boolean },
};

export const MUTATION_MESSAGE = {
  NO_SHOW_MESSAGE_SUCCESS: {
    'no-message': true,
    'save-mockup': true,
    'save-artwork': true,
    'delete-mockup': true,
    'use-psd': true,
    'import-psd': true,
    'canva-oauth-start': true,
    'canva-use-design': true,
    'canva-verify-layers': true,
    'import-canva': true,
    'upload-pattern': true,
    'delete-pattern': true,
    'upload-vector': true,
    'delete-vector': true,
    'delete-font': true,
    'photo-effects-preview': true,
    // Subscribe redirects to Shopify immediately on success — a generic
    // "Success" toast would flash mid-redirect. Errors still surface normally.
    // Cancel settles server-side and stays on the page, so it keeps its toast.
    [BillingMutationKey.SUBSCRIBE]: true,
    // Fiora link (spec P05): Disconnect shows its own "Disconnected with Fiora" toast.
    [FioraMutationKey.DISCONNECT]: true,
  } as { [key: string]: boolean },
  NO_SHOW_MESSAGE_ERROR: {
    'no-message': true,
    'save-mockup': true,
    'save-artwork': true,
    'rename-mockup': true,
    'delete-mockup': true,
    'use-psd': true,
    'import-psd': true,
    'canva-oauth-start': true,
    'canva-use-design': true,
    'canva-verify-layers': true,
    'import-canva': true,
    'upload-pattern': true,
    'upload-vector': true,
    'photo-effects-preview': true,
  } as { [key: string]: boolean },
};
