import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useImagePresetPlacement } from '@/hooks/artwork/editor/useImagePresetPlacement';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';

vi.mock('@/lib/artwork/imageSource', () => ({
  inspectImageSource: () => Promise.resolve({ width: 200, height: 200 }),
}));

const store = () => useArtworkEditorStore.getState();
const viewport = { width: 1600, height: 1000 };

const board: ArtworkLayoutItem = {
  id: 'layout-1',
  name: 'layout-1',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 4500,
  height: 5400,
  zCoordinate: 1,
  hidden: false,
  locked: false,
  background: { ...DEFAULT_LAYOUT_BACKGROUND },
  layers: [],
};

const widthOf = (layerId: string) =>
  store()
    .layoutItems.find((item) => item.id === board.id)
    ?.layers?.find(
      (layer): layer is SelectableArtworkLayer => 'id' in layer && layer.id === layerId,
    )?.width;

describe('useImagePresetPlacement', () => {
  beforeEach(() => {
    store().hydrate({
      layoutItems: [board],
      activeLayoutId: board.id,
      selectedLayoutIds: [board.id],
    });
    store().setCamera({ x: 575, y: 230, zoom: 0.1 });
  });

  it('sizes an image placeholder like a dynamic image when zoomed out', async () => {
    const { result } = renderHook(() =>
      useImagePresetPlacement(() => store().layoutItems[0] ?? null, viewport),
    );
    const dynamicId = await result.current.addPresetAtCenter('', 'dynamic-image');
    const placeholderId = await result.current.addPresetAtCenter(
      '/images/image-layer/image-placeholder-canvas.png',
      'placeholder',
    );
    expect(dynamicId).toBeTruthy();
    expect(placeholderId).toBeTruthy();
    expect(widthOf(String(placeholderId))).toBe(widthOf(String(dynamicId)));
    expect(widthOf(String(placeholderId))).toBeGreaterThan(2000);
  });

  it('keeps the raster upscale guard for a plain image', async () => {
    const { result } = renderHook(() =>
      useImagePresetPlacement(() => store().layoutItems[0] ?? null, viewport),
    );
    const imageId = await result.current.addPresetAtCenter('/images/photo.png', 'image');
    expect(widthOf(String(imageId))).toBe(2000);
    expect(
      store().layoutItems[0]?.layers?.find((layer) => (layer as { id: string }).id === imageId),
    ).toMatchObject({ naturalWidth: 200, naturalHeight: 200 });
  });
});
