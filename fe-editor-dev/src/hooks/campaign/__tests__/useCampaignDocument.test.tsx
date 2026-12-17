import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CampaignDetailDto, UpdateCampaignDto } from '@/lib/api/types.gen';
import { isCampaignCancelled, useCampaignDocument } from '../useCampaignDocument';

const mocks = vi.hoisted(() => ({
  createCampaign: vi.fn(),
  updateCampaign: vi.fn(),
  publishCampaign: vi.fn(),
  unpublishCampaign: vi.fn(),
  fetchDetail: vi.fn(),
}));

vi.mock('@/lib/campaign/campaignApi', () => ({
  createCampaign: mocks.createCampaign,
  updateCampaign: mocks.updateCampaign,
  publishCampaign: mocks.publishCampaign,
  unpublishCampaign: mocks.unpublishCampaign,
}));
vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  campaignControllerFindAllQueryKey: () => ['campaigns'],
  campaignControllerFindOneQueryKey: ({ path }: { path: { campaignId: number } }) => [
    'campaign',
    path.campaignId,
  ],
  campaignControllerFindOneOptions: ({ path }: { path: { campaignId: number } }) => ({
    queryKey: ['campaign', path.campaignId],
    queryFn: mocks.fetchDetail,
  }),
}));

const detail = (id: number, overrides: Partial<CampaignDetailDto> = {}) =>
  ({
    id,
    name: 'Campaign',
    status: 'DRAFT',
    completedStep: 1,
    updatedAt: '2026-11-06T00:00:00.000Z',
    mockups: [],
    products: [],
    ...overrides,
  }) as CampaignDetailDto;

/** A promise the test settles by hand. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function setup(initialCampaignId?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useCampaignDocument(initialCampaignId), { wrapper });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.fetchDetail.mockImplementation(async () => ({ data: { ...detail(5), pages: [] } }));
  window.history.replaceState(null, '', '/campaign');
});

describe('useCampaignDocument', () => {
  it('is saving while the request body is still being built', async () => {
    const body = deferred<UpdateCampaignDto>();
    mocks.createCampaign.mockResolvedValue(detail(5));
    const { result } = setup();

    let saving!: Promise<CampaignDetailDto>;
    act(() => {
      saving = result.current.save(() => body.promise);
    });

    expect(result.current.isSaving).toBe(true);
    expect(mocks.createCampaign).not.toHaveBeenCalled();

    await act(async () => {
      body.resolve({ name: 'Campaign' });
      await saving;
    });
    expect(result.current.isSaving).toBe(false);
    expect(mocks.createCampaign).toHaveBeenCalledWith({ name: 'Campaign' });
  });

  it('publishes only after a save whose body is still being built', async () => {
    const body = deferred<UpdateCampaignDto>();
    mocks.updateCampaign.mockResolvedValue(detail(5));
    mocks.publishCampaign.mockResolvedValue(undefined);
    const { result } = setup('5');

    let saving!: Promise<CampaignDetailDto>;
    let publishing!: Promise<void>;
    act(() => {
      saving = result.current.save(() => body.promise);
      publishing = result.current.publish();
    });
    await act(async () => {
      body.resolve({ name: 'Campaign' });
      await Promise.all([saving, publishing]);
    });

    const updateOrder = mocks.updateCampaign.mock.invocationCallOrder[0];
    const publishOrder = mocks.publishCampaign.mock.invocationCallOrder[0];
    expect(updateOrder).toBeLessThan(publishOrder);
  });

  it('creates the campaign once, then updates it', async () => {
    mocks.createCampaign.mockResolvedValue(detail(5));
    mocks.updateCampaign.mockResolvedValue(detail(5));
    const { result } = setup();

    await act(async () => {
      await Promise.all([
        result.current.save(() => ({ name: 'A' })),
        result.current.save(() => ({ name: 'B' })),
      ]);
    });

    expect(mocks.createCampaign).toHaveBeenCalledTimes(1);
    expect(mocks.updateCampaign).toHaveBeenCalledWith(5, { name: 'B' });
    expect(result.current.campaignId).toBe(5);
    expect(window.location.pathname).toBe('/campaign/5');
  });

  it('ignores a create that finishes after reset', async () => {
    const created = deferred<CampaignDetailDto>();
    mocks.createCampaign.mockReturnValue(created.promise);
    const { result } = setup();

    let saving!: Promise<CampaignDetailDto>;
    act(() => {
      saving = result.current.save(() => ({ name: 'A' }));
    });
    await waitFor(() => expect(mocks.createCampaign).toHaveBeenCalled());
    act(() => result.current.reset());

    await act(async () => {
      created.resolve(detail(5));
      await expect(saving).rejects.toSatisfy(isCampaignCancelled);
    });

    expect(result.current.campaignId).toBeNull();
    expect(window.location.pathname).toBe('/campaign');
    expect(result.current.isSaving).toBe(false);
  });

  it('does not send a save that was still queued at reset', async () => {
    const created = deferred<CampaignDetailDto>();
    mocks.createCampaign.mockReturnValueOnce(created.promise);
    const { result } = setup();

    let first!: Promise<CampaignDetailDto>;
    let second!: Promise<CampaignDetailDto>;
    act(() => {
      first = result.current.save(() => ({ name: 'A' }));
      second = result.current.save(() => ({ name: 'B' }));
    });
    await waitFor(() => expect(mocks.createCampaign).toHaveBeenCalledTimes(1));
    act(() => result.current.reset());

    await act(async () => {
      created.resolve(detail(5));
      await expect(first).rejects.toSatisfy(isCampaignCancelled);
      await expect(second).rejects.toSatisfy(isCampaignCancelled);
    });

    expect(mocks.createCampaign).toHaveBeenCalledTimes(1);
    expect(mocks.updateCampaign).not.toHaveBeenCalled();
  });

  it('publishes a campaign created by a save requested just before', async () => {
    mocks.createCampaign.mockResolvedValue(detail(5));
    mocks.publishCampaign.mockResolvedValue(undefined);
    const { result } = setup();

    await act(async () => {
      const saving = result.current.save(() => ({ name: 'A' }));
      const publishing = result.current.publish();
      await Promise.all([saving, publishing]);
    });

    expect(mocks.publishCampaign).toHaveBeenCalledWith(5);
  });

  it('does not publish when the campaign was left while the publish waited', async () => {
    const updated = deferred<CampaignDetailDto>();
    mocks.updateCampaign.mockReturnValue(updated.promise);
    const { result } = setup('5');

    let saving!: Promise<CampaignDetailDto>;
    let publishing!: Promise<void>;
    act(() => {
      saving = result.current.save(() => ({ name: 'A' }));
      publishing = result.current.publish();
    });
    await waitFor(() => expect(mocks.updateCampaign).toHaveBeenCalled());
    act(() => result.current.reset());

    await act(async () => {
      updated.resolve(detail(5));
      await expect(saving).rejects.toSatisfy(isCampaignCancelled);
      await expect(publishing).rejects.toSatisfy(isCampaignCancelled);
    });

    expect(mocks.publishCampaign).not.toHaveBeenCalled();
    expect(result.current.isPublishing).toBe(false);
  });

  it('reports a save that failed after the campaign was left as cancelled', async () => {
    let rejectUpdate!: (error: Error) => void;
    mocks.updateCampaign.mockReturnValue(
      new Promise((_, reject) => {
        rejectUpdate = reject;
      }),
    );
    const { result } = setup('5');

    let saving!: Promise<CampaignDetailDto>;
    act(() => {
      saving = result.current.save(() => ({ name: 'A' }));
    });
    await waitFor(() => expect(mocks.updateCampaign).toHaveBeenCalled());
    act(() => result.current.reset());

    await act(async () => {
      rejectUpdate(new Error('Network error'));
      await expect(saving).rejects.toSatisfy(isCampaignCancelled);
    });
  });

  it('reports a body that failed to build after the campaign was left as cancelled', async () => {
    let rejectBody!: (error: Error) => void;
    const body = new Promise<UpdateCampaignDto>((_, reject) => {
      rejectBody = reject;
    });
    const { result } = setup('5');

    let saving!: Promise<CampaignDetailDto>;
    act(() => {
      saving = result.current.save(() => body);
    });
    act(() => result.current.reset());

    await act(async () => {
      rejectBody(new Error('Campaign artwork is missing'));
      await expect(saving).rejects.toSatisfy(isCampaignCancelled);
    });
    expect(mocks.updateCampaign).not.toHaveBeenCalled();
  });

  it('tells the body builder when the campaign was left', async () => {
    const body = deferred<UpdateCampaignDto>();
    let isCurrent: () => boolean = () => true;
    const { result } = setup('5');

    let saving!: Promise<CampaignDetailDto>;
    act(() => {
      saving = result.current.save((current) => {
        isCurrent = current;
        return body.promise;
      });
    });
    await waitFor(() => expect(isCurrent()).toBe(true));
    act(() => result.current.reset());

    expect(isCurrent()).toBe(false);
    await act(async () => {
      body.resolve({ name: 'A' });
      await expect(saving).rejects.toSatisfy(isCampaignCancelled);
    });
  });

  it('saves again after reset as a new campaign', async () => {
    mocks.createCampaign.mockResolvedValueOnce(detail(5)).mockResolvedValueOnce(detail(6));
    const { result } = setup();

    await act(async () => {
      await result.current.save(() => ({ name: 'A' }));
    });
    act(() => result.current.reset());
    await act(async () => {
      await result.current.save(() => ({ name: 'B' }));
    });

    expect(mocks.createCampaign).toHaveBeenCalledTimes(2);
    expect(result.current.campaignId).toBe(6);
  });
});
