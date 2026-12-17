import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkVectorAssets } from '../useArtworkVectorAssets';

const mockRouteId = vi.hoisted(() => ({ current: '42' as string | undefined }));
const uploadVectors = vi.hoisted(() => vi.fn());
const deleteAsset = vi.hoisted(() => vi.fn());
const stageFiles = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: mockRouteId.current }),
}));

vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  uploadArtworkAssetsMutation: () => ({ mutationFn: uploadVectors }),
  artworkAssetsControllerDeleteMutation: () => ({ mutationFn: deleteAsset }),
}));

vi.mock('@/lib/services/upload.service', () => ({ stageFiles }));

const staged = (files: File[]) =>
  files.map((file) => ({ fileName: file.name, key: `media/1/vector/${file.name}` }));

function asset(id: number, name = `vector-${id}.svg`, colorType = 'single_color') {
  return {
    id,
    name,
    colorType,
    media: { fileUrl: `https://cdn.test/${id}.svg`, fileName: `file-${id}.svg` },
  };
}

function renderVectorAssets() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return renderHook(() => useArtworkVectorAssets(), { wrapper });
}

describe('useArtworkVectorAssets', () => {
  beforeEach(() => {
    mockRouteId.current = '42';
    uploadVectors.mockReset();
    stageFiles.mockReset().mockImplementation(async (_kind, files: File[]) => staged(files));
    deleteAsset.mockReset().mockResolvedValue({ data: { id: 1, affectedLayerCount: 0 } });
  });

  it('uploads the file to the artwork vector assets endpoint and maps the asset', async () => {
    uploadVectors.mockResolvedValue({ data: [{ asset: asset(9), duplicate: false }] });
    const { result } = renderVectorAssets();
    const file = new File(['<svg/>'], 'new.svg', { type: 'image/svg+xml' });

    const uploaded = await act(() => result.current.uploadVector(file));

    expect(result.current.canUpload).toBe(true);
    expect(stageFiles).toHaveBeenCalledWith('vector', [file]);
    expect(uploadVectors.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        body: { files: staged([file]) },
        path: { artworkId: 42 },
        query: { type: 'vector' },
      }),
    );
    expect(uploaded).toEqual({
      id: 9,
      name: 'vector-9.svg',
      url: 'https://cdn.test/9.svg',
      isMonochrome: true,
    });
  });

  it('falls back to the media file name when the asset has no name', async () => {
    uploadVectors.mockResolvedValue({
      data: [{ asset: asset(5, '', 'multi_color'), duplicate: true }],
    });
    const { result } = renderVectorAssets();

    const uploaded = await act(() => result.current.uploadVector(new File(['x'], 'dup.svg')));

    expect(uploaded.name).toBe('file-5.svg');
    expect(uploaded.isMonochrome).toBe(false);
  });

  it('rejects an upload that returns no asset', async () => {
    uploadVectors.mockResolvedValue({ data: [] });
    const { result } = renderVectorAssets();

    await expect(result.current.uploadVector(new File(['x'], 'empty.svg'))).rejects.toThrow(
      'Upload returned no asset.',
    );
  });

  it('refuses to upload without an artwork id', async () => {
    mockRouteId.current = undefined;
    const { result } = renderVectorAssets();

    expect(result.current.canUpload).toBe(false);
    await expect(result.current.uploadVector(new File(['x'], 'new.svg'))).rejects.toThrow(
      'Save the artwork before uploading a vector.',
    );
    expect(stageFiles).not.toHaveBeenCalled();
    expect(uploadVectors).not.toHaveBeenCalled();
  });

  it('deletes an asset by id and skips the call without an artwork id', async () => {
    const { result, rerender } = renderVectorAssets();

    await act(() => result.current.deleteVector(7));
    expect(deleteAsset.mock.calls[0][0]).toEqual(
      expect.objectContaining({ path: { artworkId: 42, id: 7 } }),
    );

    mockRouteId.current = undefined;
    rerender();
    await act(() => result.current.deleteVector(8));
    expect(deleteAsset).toHaveBeenCalledTimes(1);
  });
});
