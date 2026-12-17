import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/client.gen', () => ({
  client: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import { client } from '@/lib/api/client.gen';
import {
  disconnectFiora,
  fetchFioraConnection,
  launchFiora,
  startFioraConnect,
} from '@/lib/services/fiora.service';

const mocked = client as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

const envelope = <T>(data: T) => ({ data: { data, message: 'OK', timestamp: '' } });
const apiError = { statusCode: 401, message: 'Unauthorized', errorCode: 'FIORA_REAUTH_REQUIRED' };

beforeEach(() => vi.clearAllMocks());

describe('fetchFioraConnection', () => {
  it('unwraps the connection state', async () => {
    const connection = {
      connected: true,
      fioraEmail: 'owner@example.com',
      connectedAt: '2026-11-26T00:00:00.000Z',
    };
    mocked.get.mockResolvedValue(envelope(connection));

    await expect(fetchFioraConnection()).resolves.toEqual(connection);
    expect(mocked.get).toHaveBeenCalledWith({ url: '/api/fiora/connection' });
  });

  it('throws the API error instead of returning undefined', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(fetchFioraConnection()).rejects.toEqual(apiError);
  });
});

describe('startFioraConnect', () => {
  it('returns the authorize URL', async () => {
    mocked.get.mockResolvedValue(
      envelope({ authorizeUrl: 'https://fiora.test/oauth/authorize?x=1' }),
    );

    await expect(startFioraConnect()).resolves.toBe('https://fiora.test/oauth/authorize?x=1');
    expect(mocked.get).toHaveBeenCalledWith({ url: '/api/fiora/connect' });
  });
});

describe('launchFiora', () => {
  it('posts and returns the launch URL', async () => {
    mocked.post.mockResolvedValue(envelope({ url: 'https://fiora.test/auth/makeit?code=abc' }));

    await expect(launchFiora()).resolves.toBe('https://fiora.test/auth/makeit?code=abc');
    expect(mocked.post).toHaveBeenCalledWith({ url: '/api/fiora/launch' });
  });

  it('keeps the error code so the caller can spot FIORA_REAUTH_REQUIRED', async () => {
    mocked.post.mockResolvedValue({ error: apiError });

    await expect(launchFiora()).rejects.toMatchObject({ errorCode: 'FIORA_REAUTH_REQUIRED' });
  });
});

describe('disconnectFiora', () => {
  it('deletes the connection', async () => {
    mocked.delete.mockResolvedValue(envelope(null));

    await expect(disconnectFiora()).resolves.toBeUndefined();
    expect(mocked.delete).toHaveBeenCalledWith({ url: '/api/fiora/connection' });
  });

  it('throws when the API refuses', async () => {
    mocked.delete.mockResolvedValue({ error: apiError });

    await expect(disconnectFiora()).rejects.toEqual(apiError);
  });
});
