import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import {
  findMissingPatternUsages,
  useArtworkPatternAssetSync,
} from '../useArtworkPatternAssetSync';

const mockAssets = vi.hoisted(() => ({
  isLoaded: false,
  patterns: [] as Array<{ id: number; name: string; url: string }>,
}));
const toastWarn = vi.hoisted(() => vi.fn());

vi.mock('@/hooks/artwork/editor/useArtworkPatternAssets', () => ({
  useArtworkPatternAssets: () => mockAssets,
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { warn: toastWarn, danger: vi.fn(), success: vi.fn() },
}));

const REMOTE = 'https://cdn.test/a.png';
const BLOB = 'blob:http://localhost/1234';
const DATA_URL = 'data:image/png;base64,AAAA';

function layout(overrides: Partial<ArtworkLayoutItem> & { id: string }): ArtworkLayoutItem {
  return {
    name: overrides.id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    ...overrides,
  };
}

function textLayer(
  id: string,
  imageSrc: string | null,
  name = 'a.png',
  imageAssetId: number | null = 1,
): ArtworkTextLayer {
  const layer = createDefaultArtworkTextLayer({ x: 10, y: 10, zCoordinate: 1 });
  return {
    ...layer,
    id,
    pattern: {
      ...layer.pattern,
      enabled: true,
      style: imageSrc ? 'custom' : 'dots',
      imageSrc,
      imageName: imageSrc ? name : null,
      imageAssetId: imageSrc ? imageAssetId : null,
    },
  };
}

const store = () => useArtworkEditorStore.getState();

function seed(layers: ArtworkTextLayer[]) {
  store().hydrate({
    layoutItems: [layout({ id: 'layout-1', layers })],
    activeLayoutId: 'layout-1',
    selectedLayoutIds: ['layout-1'],
  });
}

function findText(layerId: string): ArtworkTextLayer {
  const layer = store().layoutItems[0]?.layers?.find((l) => (l as { id?: string }).id === layerId);
  if (!layer || !isArtworkTextLayer(layer as { type?: string })) throw new Error('missing');
  return layer as ArtworkTextLayer;
}

describe('findMissingPatternUsages', () => {
  it('reports remote and blob custom patterns absent from the list, ignoring data URLs', () => {
    const layoutItems = [
      layout({
        id: 'l',
        layers: [
          textLayer('remote', REMOTE),
          textLayer('blob', BLOB, 'old.png'),
          textLayer('local', DATA_URL),
          textLayer('plain', null),
        ],
      }),
    ];

    expect(findMissingPatternUsages(layoutItems, [])).toEqual([
      { url: REMOTE, name: 'a.png' },
      { url: BLOB, name: 'old.png' },
    ]);
    expect(findMissingPatternUsages(layoutItems, [REMOTE])).toEqual([
      { url: BLOB, name: 'old.png' },
    ]);
  });

  it('keeps patterns picked from the Assets libraries, which have no artwork asset id', () => {
    const layoutItems = [
      layout({ id: 'l', layers: [textLayer('library', REMOTE, 'a.png', null)] }),
    ];

    expect(findMissingPatternUsages(layoutItems, [])).toEqual([]);
  });
});

describe('useArtworkPatternAssetSync', () => {
  beforeEach(() => {
    mockAssets.isLoaded = false;
    mockAssets.patterns = [];
    toastWarn.mockReset();
    seed([textLayer('stale', REMOTE, 'previous-artwork.png')]);
  });

  it('waits for the pattern list before touching layers', () => {
    renderHook(() => useArtworkPatternAssetSync());
    act(() => seed([textLayer('text-a', REMOTE)]));

    expect(findText('text-a').pattern.imageSrc).toBe(REMOTE);
    expect(toastWarn).not.toHaveBeenCalled();
  });

  it('ignores layers left over from a previous artwork until the current one hydrates', () => {
    mockAssets.isLoaded = true;
    renderHook(() => useArtworkPatternAssetSync());

    expect(findText('stale').pattern.imageSrc).toBe(REMOTE);
    expect(toastWarn).not.toHaveBeenCalled();

    act(() => seed([textLayer('text-a', REMOTE)]));

    expect(findText('text-a').pattern.imageSrc).toBeNull();
    expect(toastWarn).toHaveBeenCalledTimes(1);
    expect(toastWarn.mock.calls[0][0]).toContain('a.png');
  });

  it('resets layers whose pattern was deleted and warns once', async () => {
    const { rerender } = renderHook(() => useArtworkPatternAssetSync());
    act(() => seed([textLayer('text-a', REMOTE), textLayer('text-local', DATA_URL)]));
    mockAssets.isLoaded = true;
    rerender();

    await waitFor(() => expect(findText('text-a').pattern.imageSrc).toBeNull());
    expect(findText('text-a').pattern.style).toBe('none');
    expect(findText('text-local').pattern.imageSrc).toBe(DATA_URL);
    expect(toastWarn).toHaveBeenCalledTimes(1);
    expect(toastWarn.mock.calls[0][0]).toContain('a.png');

    act(() => seed([textLayer('text-a', REMOTE)]));
    rerender();

    await waitFor(() => expect(findText('text-a').pattern.imageSrc).toBeNull());
    expect(toastWarn).toHaveBeenCalledTimes(1);
  });

  it('keeps layers whose pattern is still listed', () => {
    mockAssets.isLoaded = true;
    mockAssets.patterns = [{ id: 1, name: 'a.png', url: REMOTE }];
    renderHook(() => useArtworkPatternAssetSync());
    act(() => seed([textLayer('text-a', REMOTE)]));

    expect(findText('text-a').pattern.imageSrc).toBe(REMOTE);
    expect(toastWarn).not.toHaveBeenCalled();
  });
});
