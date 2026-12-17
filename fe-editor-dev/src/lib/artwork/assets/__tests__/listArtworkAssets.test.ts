import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listArtworkAssets } from '../listArtworkAssets';

const listAssets = vi.hoisted(() => vi.fn());

vi.mock('@/lib/api/sdk.gen', () => ({
  ArtworkAssets: { artworkAssetsControllerList: listAssets },
}));

function page(ids: number[], nextPage: number | undefined) {
  return {
    data: {
      data: { data: ids.map((id) => ({ id, type: 'pattern' })), pagination: { nextPage } },
    },
  };
}

describe('listArtworkAssets', () => {
  beforeEach(() => {
    listAssets.mockReset();
  });

  it('walks every page and concatenates the assets in order', async () => {
    listAssets.mockResolvedValueOnce(page([1, 2], 2)).mockResolvedValueOnce(page([3], undefined));

    const assets = await listArtworkAssets(7, 'pattern');

    expect(assets.map((asset) => asset.id)).toEqual([1, 2, 3]);
    expect(listAssets).toHaveBeenCalledTimes(2);
    expect(listAssets).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        path: { artworkId: 7 },
        query: expect.objectContaining({ type: 'pattern', page: 1 }),
      }),
    );
    expect(listAssets).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ query: expect.objectContaining({ page: 2 }) }),
    );
  });

  it('returns an empty list when the first page is empty', async () => {
    listAssets.mockResolvedValueOnce(page([], undefined));

    await expect(listArtworkAssets(7, 'font')).resolves.toEqual([]);
    expect(listAssets).toHaveBeenCalledTimes(1);
  });

  it('propagates request failures', async () => {
    listAssets.mockRejectedValueOnce(new Error('offline'));

    await expect(listArtworkAssets(7, 'pattern')).rejects.toThrow('offline');
  });
});
