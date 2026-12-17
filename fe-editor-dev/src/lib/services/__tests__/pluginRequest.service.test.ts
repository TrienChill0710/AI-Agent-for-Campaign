import { beforeEach, describe, expect, it, vi } from 'vitest';
import { localPluginRequestApi } from '@/lib/services/pluginRequest.service';
import type { CreatePluginRequestBody } from '@/types/plugin-request.types';

const body = (overrides: Partial<CreatePluginRequestBody> = {}): CreatePluginRequestBody => ({
  name: 'Star map',
  description: 'Draws the night sky for a date and place the buyer picks.',
  usedFor: 'buyer_personalization',
  ...overrides,
});

beforeEach(() => {
  window.localStorage.clear();
  vi.useRealTimers();
});

describe('localPluginRequestApi', () => {
  it('creates a submitted request with what was asked for', async () => {
    const api = localPluginRequestApi(window.localStorage, 7);

    const created = await api.create(
      body({
        buyerControls: 'Date and city',
        neededBy: '2027-01-15',
        referenceImages: [new File(['x'], 'sky.png')],
      }),
    );

    expect(created).toMatchObject({
      name: 'Star map',
      description: 'Draws the night sky for a date and place the buyer picks.',
      usedFor: 'buyer_personalization',
      buyerControls: 'Date and city',
      neededBy: '2027-01-15',
      referenceImages: [{ fileName: 'sky.png', url: null }],
      status: 'submitted',
      statusNote: null,
      pluginId: null,
    });
    expect(created.id).toEqual(expect.any(String));
  });

  it('stores empty optional fields as null', async () => {
    const created = await localPluginRequestApi(window.localStorage, 7).create(
      body({ buyerControls: '  ', neededBy: '' }),
    );

    expect(created).toMatchObject({ buyerControls: null, neededBy: null, referenceImages: [] });
  });

  it('lists requests newest first, and they outlive the api instance (a reload)', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T10:00:00Z'));
    await localPluginRequestApi(window.localStorage, 7).create(body({ name: 'First' }));
    vi.setSystemTime(new Date('2026-11-30T11:00:00Z'));
    await localPluginRequestApi(window.localStorage, 7).create(body({ name: 'Second' }));

    const listed = await localPluginRequestApi(window.localStorage, 7).list();

    expect(listed.map((request) => request.name)).toEqual(['Second', 'First']);
  });

  it("keeps each shop's requests apart", async () => {
    await localPluginRequestApi(window.localStorage, 7).create(body());

    await expect(localPluginRequestApi(window.localStorage, 8).list()).resolves.toEqual([]);
  });

  it('lists nothing when what is stored is not a request list', async () => {
    window.localStorage.setItem('makeit.pluginRequests.7', '{ broken');

    await expect(localPluginRequestApi(window.localStorage, 7).list()).resolves.toEqual([]);
  });

  it('lists nothing when storage cannot be read', async () => {
    const storage = {
      getItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;

    await expect(localPluginRequestApi(storage, 7).list()).resolves.toEqual([]);
  });

  it('fails with a readable message when storage cannot be written', async () => {
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    } as unknown as Storage;

    await expect(localPluginRequestApi(storage, 7).create(body())).rejects.toThrow(
      /could not be saved/,
    );
  });

  it('drops a malformed entry but keeps the valid ones, also when creating', async () => {
    const api = localPluginRequestApi(window.localStorage, 7);
    const kept = await api.create(body({ name: 'Kept' }));
    const stored = JSON.parse(window.localStorage.getItem('makeit.pluginRequests.7') ?? '[]');
    window.localStorage.setItem(
      'makeit.pluginRequests.7',
      JSON.stringify([...stored, { id: 'x', createdAt: '2026-01-01T00:00:00.000Z' }]),
    );

    await expect(api.list()).resolves.toEqual([kept]);
    await api.create(body({ name: 'New' }));
    const names = (await api.list()).map((request) => request.name);
    expect(names).toContain('Kept');
    expect(names).toContain('New');
  });
});
