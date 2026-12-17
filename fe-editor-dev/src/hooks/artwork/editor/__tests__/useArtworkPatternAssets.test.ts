import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkPatternAssets } from '../useArtworkPatternAssets';

const mockRouteId = vi.hoisted(() => ({ current: '42' as string | undefined }));
const listArtworkAssets = vi.hoisted(() => vi.fn());
const uploadPattern = vi.hoisted(() => vi.fn());
const deleteAsset = vi.hoisted(() => vi.fn());
const stageFiles = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: mockRouteId.current }),
}));

vi.mock('@/lib/artwork/assets/listArtworkAssets', () => ({ listArtworkAssets }));

vi.mock('@/lib/services/upload.service', () => ({ stageFiles }));

vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  artworkAssetsControllerListQueryKey: (options: object) => [
    { _id: 'artworkAssetsControllerList', ...options },
  ],
  uploadArtworkAssetsMutation: () => ({ mutationFn: uploadPattern }),
  artworkAssetsControllerDeleteMutation: () => ({ mutationFn: deleteAsset }),
}));

const staged = (files: File[]) =>
  files.map((file) => ({ fileName: file.name, key: `media/1/pattern/${file.name}` }));

function asset(id: number, createdAt: string, name = `pattern-${id}.png`) {
  return {
    id,
    name,
    createdAt,
    media: { fileUrl: `https://cdn.test/${id}.png`, fileName: `file-${id}.png` },
  };
}

function renderPatternAssets() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return renderHook(() => useArtworkPatternAssets(), { wrapper });
}

describe('useArtworkPatternAssets', () => {
  beforeEach(() => {
    mockRouteId.current = '42';
    listArtworkAssets.mockReset().mockResolvedValue([]);
    uploadPattern.mockReset();
    stageFiles.mockReset().mockImplementation(async (_kind, files: File[]) => staged(files));
    deleteAsset.mockReset().mockResolvedValue({ data: { id: 1, affectedLayerCount: 0 } });
  });

  it('lists the artwork patterns newest first', async () => {
    listArtworkAssets.mockResolvedValue([
      asset(1, '2026-01-01T00:00:00Z'),
      asset(3, '2026-01-03T00:00:00Z'),
      asset(2, '2026-01-02T00:00:00Z'),
    ]);
    const { result } = renderPatternAssets();

    await waitFor(() => expect(result.current.patterns).toHaveLength(3));

    expect(result.current.isLoaded).toBe(true);
    expect(listArtworkAssets).toHaveBeenCalledWith(42, 'pattern');
    expect(result.current.patterns.map((pattern) => pattern.id)).toEqual([3, 2, 1]);
    expect(result.current.patterns[0]).toEqual({
      id: 3,
      name: 'pattern-3.png',
      url: 'https://cdn.test/3.png',
    });
    expect(result.current.canUpload).toBe(true);
  });

  it('falls back to the media file name when the asset has no name', async () => {
    listArtworkAssets.mockResolvedValue([asset(5, '2026-01-01T00:00:00Z', '')]);
    const { result } = renderPatternAssets();

    await waitFor(() => expect(result.current.patterns).toHaveLength(1));

    expect(result.current.patterns[0].name).toBe('file-5.png');
  });

  it('uploads a file, prepends the result and returns it', async () => {
    listArtworkAssets.mockResolvedValue([asset(1, '2026-01-01T00:00:00Z')]);
    uploadPattern.mockResolvedValue({
      data: [{ asset: asset(9, '2026-02-01T00:00:00Z'), duplicate: false }],
    });
    const { result } = renderPatternAssets();
    await waitFor(() => expect(result.current.patterns).toHaveLength(1));
    const file = new File(['x'], 'new.png', { type: 'image/png' });

    const uploaded = await act(() => result.current.uploadPattern(file));

    expect(stageFiles).toHaveBeenCalledWith('pattern', [file]);
    expect(uploadPattern.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        body: { files: staged([file]) },
        path: { artworkId: 42 },
        query: { type: 'pattern' },
      }),
    );
    expect(uploaded).toEqual({ id: 9, name: 'pattern-9.png', url: 'https://cdn.test/9.png' });
    await waitFor(() =>
      expect(result.current.patterns.map((pattern) => pattern.id)).toEqual([9, 1]),
    );
  });

  it('refetches instead of trusting a partial list when uploading before the list loads', async () => {
    let resolveFirstList: (assets: unknown[]) => void = () => {};
    listArtworkAssets
      .mockImplementationOnce(() => new Promise((resolve) => (resolveFirstList = resolve)))
      .mockResolvedValueOnce([asset(1, '2026-01-01T00:00:00Z'), asset(9, '2026-02-01T00:00:00Z')]);
    uploadPattern.mockResolvedValue({
      data: [{ asset: asset(9, '2026-02-01T00:00:00Z'), duplicate: false }],
    });
    const { result } = renderPatternAssets();
    await waitFor(() => expect(listArtworkAssets).toHaveBeenCalledTimes(1));
    expect(result.current.isLoaded).toBe(false);

    await act(() => result.current.uploadPattern(new File(['x'], 'new.png')));

    await waitFor(() => expect(listArtworkAssets).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.patterns.map((pattern) => pattern.id)).toEqual([9, 1]);
    resolveFirstList([]);
  });

  it('does not duplicate an already listed pattern when the upload is a duplicate', async () => {
    listArtworkAssets.mockResolvedValue([
      asset(1, '2026-01-01T00:00:00Z'),
      asset(2, '2026-01-02T00:00:00Z'),
    ]);
    uploadPattern.mockResolvedValue({
      data: [{ asset: asset(1, '2026-01-01T00:00:00Z'), duplicate: true }],
    });
    const { result } = renderPatternAssets();
    await waitFor(() => expect(result.current.patterns).toHaveLength(2));

    await act(() => result.current.uploadPattern(new File(['x'], 'dup.png')));

    await waitFor(() =>
      expect(result.current.patterns.map((pattern) => pattern.id)).toEqual([1, 2]),
    );
  });

  it('rejects an upload that returns no asset', async () => {
    uploadPattern.mockResolvedValue({ data: [] });
    const { result } = renderPatternAssets();

    await expect(result.current.uploadPattern(new File(['x'], 'a.png'))).rejects.toThrow(
      'Upload returned no asset.',
    );
  });

  it('deletes a pattern and removes it from the list', async () => {
    listArtworkAssets.mockResolvedValue([
      asset(1, '2026-01-01T00:00:00Z'),
      asset(2, '2026-01-02T00:00:00Z'),
    ]);
    const { result } = renderPatternAssets();
    await waitFor(() => expect(result.current.patterns).toHaveLength(2));

    await act(() => result.current.deletePattern(2));

    expect(deleteAsset.mock.calls[0][0]).toEqual(
      expect.objectContaining({ path: { artworkId: 42, id: 2 } }),
    );
    await waitFor(() => expect(result.current.patterns.map((pattern) => pattern.id)).toEqual([1]));
  });

  it('keeps the list when the delete request fails', async () => {
    listArtworkAssets.mockResolvedValue([asset(1, '2026-01-01T00:00:00Z')]);
    deleteAsset.mockRejectedValue(new Error('offline'));
    const { result } = renderPatternAssets();
    await waitFor(() => expect(result.current.patterns).toHaveLength(1));

    await expect(result.current.deletePattern(1)).rejects.toThrow('offline');

    expect(result.current.patterns.map((pattern) => pattern.id)).toEqual([1]);
  });

  it('cannot upload or list without an artwork id', async () => {
    mockRouteId.current = undefined;
    const { result } = renderPatternAssets();

    expect(result.current.canUpload).toBe(false);
    expect(result.current.patterns).toEqual([]);
    await expect(result.current.uploadPattern(new File(['x'], 'a.png'))).rejects.toThrow(
      'Save the artwork before uploading a pattern.',
    );
    expect(listArtworkAssets).not.toHaveBeenCalled();
    expect(stageFiles).not.toHaveBeenCalled();
    expect(uploadPattern).not.toHaveBeenCalled();
  });
});
