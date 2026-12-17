import { beforeEach, describe, expect, it, vi } from 'vitest';

const { authorizeControllerAuthorize, authorizeControllerConsent } = vi.hoisted(() => ({
  authorizeControllerAuthorize: vi.fn(),
  authorizeControllerConsent: vi.fn(),
}));

vi.mock('@/lib/api/sdk.gen', () => ({
  PartnerOAuth: { authorizeControllerAuthorize, authorizeControllerConsent },
}));

import {
  fetchAuthorizeInfo,
  isLinkedElsewhereError,
  linkedElsewhereEmailOf,
  submitConsent,
} from '@/lib/services/partnerAuthorize.service';

const request = {
  clientId: 'fiora-client',
  redirectUri: 'https://fiora.test/integrations/makeit/callback',
  state: 'st-1',
};

beforeEach(() => vi.clearAllMocks());

describe('fetchAuthorizeInfo', () => {
  it('sends the snake_case query and reads the snake_case payload', async () => {
    authorizeControllerAuthorize.mockResolvedValue({
      data: {
        app_name: 'Fiora',
        logo_url: null,
        description: null,
        scopes: ['shop:read', 'libraries:read'],
        shop: { id: 4, shop_domain: 'demo.myshopify.com', email: 'owner@demo.test' },
        is_fiora: true,
        linked_elsewhere: { masked_email: 'jo***@x.com' },
        client_id: 'fiora-client',
        redirect_uri: request.redirectUri,
        state: 'st-1',
      },
    });

    await expect(fetchAuthorizeInfo(request)).resolves.toEqual({
      status: 'ready',
      info: {
        appName: 'Fiora',
        logoUrl: null,
        description: null,
        scopes: ['shop:read', 'libraries:read'],
        shop: { id: 4, shopDomain: 'demo.myshopify.com', email: 'owner@demo.test' },
        isFiora: true,
        linkedElsewhere: { maskedEmail: 'jo***@x.com' },
      },
    });
    expect(authorizeControllerAuthorize).toHaveBeenCalledWith({
      query: {
        client_id: 'fiora-client',
        redirect_uri: request.redirectUri,
        state: 'st-1',
      },
    });
  });

  it('defaults the new fields when an older backend leaves them out', async () => {
    authorizeControllerAuthorize.mockResolvedValue({
      data: { appName: 'Acme', scopes: ['*'], shop: { id: 1, shopDomain: 'a.myshopify.com' } },
    });

    const result = await fetchAuthorizeInfo(request);
    expect(result).toMatchObject({
      status: 'ready',
      info: {
        appName: 'Acme',
        isFiora: false,
        linkedElsewhere: null,
        shop: { email: null },
      },
    });
  });

  it('turns the 401 login_required body into a login_required result', async () => {
    authorizeControllerAuthorize.mockResolvedValue({
      error: { error: 'login_required', client_id: 'fiora-client', scopes: [] },
    });

    await expect(fetchAuthorizeInfo(request)).resolves.toEqual({ status: 'login_required' });
  });

  it('throws any other refusal', async () => {
    authorizeControllerAuthorize.mockResolvedValue({
      error: { statusCode: 400, message: 'redirect_uri is not registered' },
    });

    await expect(fetchAuthorizeInfo(request)).rejects.toEqual({
      statusCode: 400,
      message: 'redirect_uri is not registered',
    });
  });
});

describe('submitConsent', () => {
  it('posts the ConsentRequestDto and returns redirect_url', async () => {
    authorizeControllerConsent.mockResolvedValue({
      data: { redirect_url: 'https://fiora.test/cb?code=c1&state=st-1' },
    });

    await expect(submitConsent(request, 'approve')).resolves.toBe(
      'https://fiora.test/cb?code=c1&state=st-1',
    );
    expect(authorizeControllerConsent).toHaveBeenCalledWith({
      body: { ...request, decision: 'approve' },
    });
  });

  it('throws the API error', async () => {
    const error = { statusCode: 409, message: 'FIORA_SHOP_LINKED_ELSEWHERE' };
    authorizeControllerConsent.mockResolvedValue({ error });

    await expect(submitConsent(request, 'approve')).rejects.toEqual(error);
  });

  it('throws when the response has no redirect URL', async () => {
    authorizeControllerConsent.mockResolvedValue({ data: {} });

    await expect(submitConsent(request, 'deny')).rejects.toThrow('no redirect URL');
  });
});

describe('isLinkedElsewhereError', () => {
  it.each([
    [{ statusCode: 409, message: 'Conflict' }],
    [{ statusCode: 400, code: 'FIORA_SHOP_LINKED_ELSEWHERE' }],
    [{ statusCode: 400, errorCode: 'FIORA_SHOP_LINKED_ELSEWHERE' }],
  ])('recognises %o', (error) => {
    expect(isLinkedElsewhereError(error)).toBe(true);
  });

  it('ignores other errors', () => {
    expect(isLinkedElsewhereError({ statusCode: 500, message: 'Down' })).toBe(false);
    expect(isLinkedElsewhereError(null)).toBe(false);
  });

  it('reads a masked email carried on the error', () => {
    expect(linkedElsewhereEmailOf({ statusCode: 409, masked_email: 'a***@b.c' })).toBe('a***@b.c');
    expect(linkedElsewhereEmailOf({ statusCode: 409 })).toBeNull();
  });
});
