import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchSharedLayerOnboardingSeen,
  markSharedLayerOnboardingSeen,
} from '@/lib/artwork/sharedLayerOnboardingApi';

const api = {
  getOnboarding: vi.fn(),
  markOnboardingSeen: vi.fn(),
};

vi.mock('@/lib/api/sdk.gen', () => ({
  ArtWork: {
    artworkControllerGetOnboarding: (...args: unknown[]) => api.getOnboarding(...args),
    artworkControllerMarkOnboardingSeen: (...args: unknown[]) => api.markOnboardingSeen(...args),
  },
}));

beforeEach(() => {
  api.getOnboarding.mockReset();
  api.markOnboardingSeen.mockReset();
});

describe('fetchSharedLayerOnboardingSeen', () => {
  it('asks the layout onboarding feature and unwraps the seen flag', async () => {
    api.getOnboarding.mockResolvedValue({ data: { data: { seen: true } } });

    await expect(fetchSharedLayerOnboardingSeen()).resolves.toBe(true);
    expect(api.getOnboarding).toHaveBeenCalledWith({
      path: { feature: 'layout' },
      throwOnError: true,
    });
  });

  it('propagates a request failure', async () => {
    api.getOnboarding.mockRejectedValue(new Error('offline'));
    await expect(fetchSharedLayerOnboardingSeen()).rejects.toThrow('offline');
  });
});

describe('markSharedLayerOnboardingSeen', () => {
  it('marks the layout onboarding feature as seen', async () => {
    api.markOnboardingSeen.mockResolvedValue({ data: undefined });

    await expect(markSharedLayerOnboardingSeen()).resolves.toBeUndefined();
    expect(api.markOnboardingSeen).toHaveBeenCalledWith({
      path: { feature: 'layout' },
      throwOnError: true,
    });
  });
});
