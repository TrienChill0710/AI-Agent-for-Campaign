import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import { findLayerInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import { useLayerConfigUpdater } from '@/hooks/artwork/editor/useLayerConfigUpdater';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

const store = () => useArtworkEditorStore.getState();

function image(id: string, config?: Record<string, unknown>): ArtworkImageLayer {
  return { ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 1 }), id, config };
}

const liveLayer = () =>
  findLayerInLayout(artworkLayerSet, store().layoutItems, 'board-1', 'img') as ArtworkImageLayer;

beforeEach(() => {
  vi.useFakeTimers();
  store().hydrateDocument({
    pages: [
      {
        id: 1,
        name: 'Page 1',
        sortOrder: 0,
        layoutItems: [
          layout({
            id: 'board-1',
            layers: [image('img', { dynamic: true, allowUpload: true, selectedCollections: [1] })],
          }),
        ],
      },
    ],
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useLayerConfigUpdater', () => {
  it('patches the selected layer config without recording an undo step', () => {
    const { result } = renderHook(() =>
      useLayerConfigUpdater({ selectedLayoutId: 'board-1', selectedLayer: liveLayer() }),
    );

    result.current({ allowUpload: false });
    vi.advanceTimersByTime(500);
    store().commitCanvas();

    expect(liveLayer().config).toEqual({
      dynamic: true,
      allowUpload: false,
      selectedCollections: [1],
    });
    expect(store().canUndo).toBe(false);
    expect(store().dirtyPageIds).toEqual([1]);
  });

  it('keeps the same callback while the selected layer id is unchanged', () => {
    const { result, rerender } = renderHook(
      ({ selectedLayer }) => useLayerConfigUpdater({ selectedLayoutId: 'board-1', selectedLayer }),
      { initialProps: { selectedLayer: liveLayer() } },
    );
    const first = result.current;

    result.current({ allowUpload: false });
    rerender({ selectedLayer: liveLayer() });

    expect(result.current).toBe(first);
    rerender({ selectedLayer: image('other') });
    expect(result.current).not.toBe(first);
  });

  it('does nothing without a layout or a layer', () => {
    const before = store().layoutItems;
    const { result } = renderHook(() =>
      useLayerConfigUpdater({ selectedLayoutId: null, selectedLayer: liveLayer() }),
    );
    result.current({ allowUpload: false });
    const { result: noLayer } = renderHook(() =>
      useLayerConfigUpdater({ selectedLayoutId: 'board-1', selectedLayer: null }),
    );
    noLayer.current({ allowUpload: false });

    expect(store().layoutItems).toBe(before);
    expect(store().dirtyPageIds).toEqual([]);
  });
});
