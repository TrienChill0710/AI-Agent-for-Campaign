import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { CollectionRecord } from '@/types/library.types';
import { usePersonalizeSourceCollections } from '../usePersonalizeSourceCollections';

const collections = [
  { id: 1, name: 'Animals', itemsCount: 3 },
  { id: 2, name: 'Empty', itemsCount: 0 },
] as CollectionRecord[];

vi.mock('@/hooks/collection/useCollectionList', () => ({
  useCollectionList: () => ({ collections, isLoading: false }),
}));

vi.mock('@/hooks/artwork/editor/useLibraryAssetItems', () => ({
  useLibraryCollectionItems: () => ({ byCollection: new Map(), isLoading: false }),
}));

describe('usePersonalizeSourceCollections', () => {
  beforeEach(() => {
    useArtworkEditorStore.setState({ isCameraAnimating: false });
  });

  it('lists non-empty collections once the camera is settled', () => {
    const { result } = renderHook(() => usePersonalizeSourceCollections('clipart', 7));
    expect(result.current.collections.map((c) => c.id)).toEqual([1]);
    expect(result.current.isLoading).toBe(false);
  });

  it('shows loading during the camera animation and reveals the list after it', () => {
    act(() => useArtworkEditorStore.getState().setIsCameraAnimating(true));
    const { result } = renderHook(() => usePersonalizeSourceCollections('clipart', 7));
    expect(result.current.collections).toEqual([]);
    expect(result.current.isLoading).toBe(true);

    act(() => useArtworkEditorStore.getState().setIsCameraAnimating(false));
    expect(result.current.collections.map((c) => c.id)).toEqual([1]);
    expect(result.current.isLoading).toBe(false);
  });

  it('never flashes loading when the panel re-renders with the same collections', () => {
    const loadingByRender: boolean[] = [];
    const { rerender } = renderHook(() => {
      const state = usePersonalizeSourceCollections('clipart', 7);
      loadingByRender.push(state.isLoading);
      return state;
    });
    loadingByRender.length = 0;

    rerender();
    rerender();

    expect(loadingByRender.length).toBeGreaterThan(0);
    expect(loadingByRender).not.toContain(true);
  });
});
