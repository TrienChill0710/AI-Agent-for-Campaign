import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useModalStore } from '@/stores/modalStore';
import { useFontDelete } from '../useFontDelete';

const mockRouteId = vi.hoisted(() => ({ current: '42' as string | undefined }));
const deleteAsset = vi.hoisted(() => vi.fn());
const listUserFontAssetIds = vi.hoisted(() => vi.fn());
const forgetUserFontAssets = vi.hoisted(() => vi.fn());
const resetFontFamily = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: mockRouteId.current }),
}));

vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  artworkAssetsControllerDeleteMutation: () => ({ mutationFn: deleteAsset }),
}));

vi.mock('@/lib/artwork/textEngine/fonts/providers/fontBackend', () => ({
  listUserFontAssetIds,
  forgetUserFontAssets,
}));

vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: { getState: () => ({ resetFontFamily }) },
}));

const deleteModal = () => useModalStore.getState().deleteModal;

function renderFontDelete(onRequest?: () => void) {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return renderHook(() => useFontDelete(onRequest), { wrapper });
}

async function confirmDelete() {
  await act(async () => {
    await deleteModal().handleDelete?.();
  });
}

describe('useFontDelete', () => {
  beforeEach(() => {
    mockRouteId.current = '42';
    deleteAsset.mockReset().mockResolvedValue({ data: {} });
    listUserFontAssetIds.mockReset().mockReturnValue([7, 8]);
    forgetUserFontAssets.mockReset();
    resetFontFamily.mockReset();
    useModalStore.setState((state) => ({
      deleteModal: { ...state.deleteModal, isOpen: false, isLoading: false },
    }));
  });

  it('closes the picker and opens the confirm modal', () => {
    const onRequest = vi.fn();
    const { result } = renderFontDelete(onRequest);

    act(() => result.current.requestDelete('Alpha'));

    expect(onRequest).toHaveBeenCalledTimes(1);
    expect(deleteModal()).toMatchObject({ isOpen: true, title: 'Delete this font?' });
    expect(deleteAsset).not.toHaveBeenCalled();
  });

  it('deletes every face asset, unregisters the family and resets the layers', async () => {
    const { result } = renderFontDelete();
    act(() => result.current.requestDelete('Alpha'));

    await confirmDelete();

    expect(deleteAsset.mock.calls.map(([options]) => options.path)).toEqual([
      { artworkId: 42, id: 7 },
      { artworkId: 42, id: 8 },
    ]);
    expect(forgetUserFontAssets).toHaveBeenCalledWith('Alpha', [7, 8]);
    expect(resetFontFamily).toHaveBeenCalledWith('Alpha');
    expect(deleteModal()).toMatchObject({ isOpen: false, isLoading: false });
  });

  it('keeps the modal open and only forgets the deleted faces when a request fails', async () => {
    deleteAsset.mockResolvedValueOnce({ data: {} }).mockRejectedValueOnce(new Error('boom'));
    const { result } = renderFontDelete();
    act(() => result.current.requestDelete('Alpha'));

    await confirmDelete();

    expect(forgetUserFontAssets).toHaveBeenCalledWith('Alpha', [7]);
    expect(resetFontFamily).not.toHaveBeenCalled();
    expect(deleteModal()).toMatchObject({ isOpen: true, isLoading: false });
  });

  it('does nothing without an artwork id', async () => {
    mockRouteId.current = undefined;
    const { result } = renderFontDelete();
    act(() => result.current.requestDelete('Alpha'));

    await confirmDelete();

    expect(deleteAsset).not.toHaveBeenCalled();
    expect(resetFontFamily).not.toHaveBeenCalled();
  });
});
