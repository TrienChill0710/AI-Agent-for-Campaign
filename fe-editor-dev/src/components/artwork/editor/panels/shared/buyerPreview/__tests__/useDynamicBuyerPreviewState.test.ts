import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useDynamicBuyerPreviewState, useVectorColorPreview } from '../useDynamicBuyerPreviewState';

const mocks = vi.hoisted(() => ({
  usePersonalizeSourceCollections: vi.fn(),
  useCollectionChoiceList: vi.fn(),
  useBuyerPreviewColors: vi.fn(),
}));

vi.mock('@/hooks/artwork/editor/usePersonalizeSourceCollections', () => ({
  usePersonalizeSourceCollections: mocks.usePersonalizeSourceCollections,
}));
vi.mock('@/hooks/artwork/editor/useLibraryAssetItems', () => ({
  useCollectionChoiceList: mocks.useCollectionChoiceList,
}));
vi.mock('../useBuyerPreviewColors', () => ({ useBuyerPreviewColors: mocks.useBuyerPreviewColors }));

const LIBRARY = { id: 4, name: 'Cliparts', collectionId: 11, collection: 'Cat breeds' };
const COLLECTIONS = [
  { id: 11, name: 'Cat breeds', itemsCount: 2 },
  { id: 12, name: 'Dog breeds', itemsCount: 2 },
  { id: 13, name: 'Birds', itemsCount: 2 },
];
const DYNAMIC_ON = {
  dynamic: true,
  allowUpload: true,
  library: LIBRARY,
  selectedCollections: [11, 12],
};

function image(config: Record<string, unknown>): ArtworkImageLayer {
  return { ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 1 }), id: 'img', config };
}

function vector(
  config: Record<string, unknown>,
  colorMode: ArtworkVectorLayer['colorMode'] = 'single',
) {
  return {
    ...createDefaultArtworkVectorLayer({ id: 'vec', x: 0, y: 0, zCoordinate: 1, config }),
    colorMode,
  };
}

function layoutWith(layer: ArtworkImageLayer | ArtworkVectorLayer): ArtworkLayoutItem {
  return {
    id: 'board-1',
    name: 'Board',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers: [layer],
  };
}

beforeEach(() => {
  mocks.usePersonalizeSourceCollections
    .mockReset()
    .mockReturnValue({ collections: COLLECTIONS, isLoading: false });
  mocks.useCollectionChoiceList.mockReset().mockReturnValue({
    items: [],
    isLoading: false,
    hasNextPage: false,
    isFetchingNextPage: false,
    fetchNextPage: vi.fn(),
  });
  mocks.useBuyerPreviewColors.mockReset().mockReturnValue([]);
});

describe('useDynamicBuyerPreviewState — sources follow the Personalize toggle', () => {
  it('lists the selected collections of the configured library while the toggle is on', () => {
    const layer = image(DYNAMIC_ON);
    const { result } = renderHook(() =>
      useDynamicBuyerPreviewState(layoutWith(layer), layer, 'clipart'),
    );

    expect(mocks.usePersonalizeSourceCollections).toHaveBeenLastCalledWith('clipart', 4);
    expect(result.current.sources.map((source) => source.id)).toEqual([11, 12]);
    expect(result.current.activeCollection?.id).toBe(11);
    expect(mocks.useCollectionChoiceList).toHaveBeenLastCalledWith({
      assetType: 'clipart',
      libraryId: 4,
      collectionId: 11,
    });
  });

  it('shows no library and no sources while the toggle is off, keeping the config', () => {
    const layer = image({ ...DYNAMIC_ON, allowUpload: false });
    const { result } = renderHook(() =>
      useDynamicBuyerPreviewState(layoutWith(layer), layer, 'clipart'),
    );

    expect(mocks.usePersonalizeSourceCollections).toHaveBeenLastCalledWith('clipart', null);
    expect(result.current.sources).toEqual([]);
    expect(result.current.activeCollection).toBeNull();
    expect(mocks.useCollectionChoiceList).toHaveBeenLastCalledWith({
      assetType: 'clipart',
      libraryId: null,
      collectionId: null,
    });
    expect(layer.config?.selectedCollections).toEqual([11, 12]);
    expect(result.current.previewLayers[0]).toBe(layer);
  });
});

describe('useVectorColorPreview — colours follow the Personalize toggle', () => {
  const COLOR_ON = {
    placeholder: true,
    allowUpload: true,
    allowAdjustColor: true,
    fillLibrary: { libraryId: 9 },
    colorCollections: [21],
  };

  it('is enabled for a single-colour vector with adjust colour on', () => {
    const { result } = renderHook(() => useVectorColorPreview(vector(COLOR_ON)));

    expect(result.current.enabled).toBe(true);
    expect(mocks.useBuyerPreviewColors).toHaveBeenLastCalledWith(9, [21]);
  });

  it('is disabled while the toggle is off, when adjust colour is off, or for a full-colour vector', () => {
    for (const layer of [
      vector({ ...COLOR_ON, allowUpload: false }),
      vector({ ...COLOR_ON, allowAdjustColor: false }),
      vector(COLOR_ON, 'full'),
      image(COLOR_ON),
    ]) {
      const { result } = renderHook(() => useVectorColorPreview(layer));
      expect(result.current.enabled).toBe(false);
      expect(mocks.useBuyerPreviewColors).toHaveBeenLastCalledWith(null, []);
    }
  });
});
