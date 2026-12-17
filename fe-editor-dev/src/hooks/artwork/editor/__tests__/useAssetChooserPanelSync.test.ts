import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAssetChooserPanelSync } from '@/hooks/artwork/editor/useAssetChooserPanelSync';
import { useAssetChooserStore } from '@/stores/artwork/assetChooserStore';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const LAYOUT_ID = 'layout-1';

function layout(layers: ArtworkLayoutItem['layers']): ArtworkLayoutItem {
  return {
    id: LAYOUT_ID,
    name: LAYOUT_ID,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers,
  };
}

const image = (id: string, dynamic: boolean) => ({
  ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 1 }),
  id,
  config: dynamic ? { dynamic: true } : {},
});

const vector = (id: string, colorMode: 'single' | 'full') => ({
  ...createDefaultArtworkVectorLayer({ id, x: 0, y: 0, zCoordinate: 1, isMonochrome: true }),
  colorMode,
  config: { dynamic: true },
});

const store = () => useArtworkEditorStore.getState();
const chooser = () => useAssetChooserStore.getState();

describe('useAssetChooserPanelSync', () => {
  beforeEach(() => {
    store().hydrate({
      layoutItems: [
        layout([
          image('img-a', true),
          image('img-b', true),
          image('img-plain', false),
          vector('vec-single', 'single'),
          vector('vec-full', 'full'),
        ]),
      ],
      activeLayoutId: LAYOUT_ID,
      selectedLayoutIds: [LAYOUT_ID],
    });
    chooser().closeChooser();
  });

  it('retargets the chooser when another compatible layer is selected', () => {
    const openPanel = vi.fn();
    renderHook(() => useAssetChooserPanelSync('image', openPanel, vi.fn()));
    act(() => {
      store().selectLayer(LAYOUT_ID, 'img-a', 'image');
      chooser().openChooser({ kind: 'image', layoutId: LAYOUT_ID, layerId: 'img-a' });
    });
    expect(openPanel).toHaveBeenCalledWith('image');

    act(() => store().selectLayer(LAYOUT_ID, 'img-b', 'image'));
    expect(chooser().target).toEqual({ kind: 'image', layoutId: LAYOUT_ID, layerId: 'img-b' });

    act(() => store().selectLayer(LAYOUT_ID, 'img-plain', 'image'));
    expect(chooser().target).toBeNull();
  });

  it('closes the chooser when the selection is cleared', () => {
    renderHook(() => useAssetChooserPanelSync('image', vi.fn(), vi.fn()));
    act(() => {
      store().selectLayer(LAYOUT_ID, 'img-a', 'image');
      chooser().openChooser({ kind: 'image', layoutId: LAYOUT_ID, layerId: 'img-a' });
    });
    act(() => useArtworkEditorStore.setState({ primarySelectedLayerId: null }));
    expect(chooser().target).toBeNull();
  });

  it('keeps the color chooser only for single colour vectors', () => {
    renderHook(() => useAssetChooserPanelSync('color', vi.fn(), vi.fn()));
    act(() => {
      store().selectLayer(LAYOUT_ID, 'vec-single', 'vector');
      chooser().openChooser({ kind: 'color', layoutId: LAYOUT_ID, layerId: 'vec-single' });
    });
    act(() => store().selectLayer(LAYOUT_ID, 'img-a', 'image'));
    expect(chooser().target).toBeNull();

    act(() => {
      store().selectLayer(LAYOUT_ID, 'vec-single', 'vector');
      chooser().openChooser({ kind: 'color', layoutId: LAYOUT_ID, layerId: 'vec-single' });
    });
    act(() => store().selectLayer(LAYOUT_ID, 'vec-full', 'vector'));
    expect(chooser().target).toBeNull();
  });

  it('closes the chooser when the target layer stops qualifying', () => {
    renderHook(() => useAssetChooserPanelSync('color', vi.fn(), vi.fn()));
    act(() => {
      store().selectLayer(LAYOUT_ID, 'vec-single', 'vector');
      chooser().openChooser({ kind: 'color', layoutId: LAYOUT_ID, layerId: 'vec-single' });
    });
    expect(chooser().target).not.toBeNull();

    act(() => store().setVectorColorMode(LAYOUT_ID, 'vec-single', 'full'));
    expect(chooser().target).toBeNull();

    act(() => {
      store().selectLayer(LAYOUT_ID, 'img-a', 'image');
      chooser().openChooser({ kind: 'image', layoutId: LAYOUT_ID, layerId: 'img-a' });
    });
    act(() => store().updateLayerBounds(LAYOUT_ID, 'img-a', { config: {} }));
    expect(chooser().target).toBeNull();
  });

  it('closes the panel when its chooser closes, but not when another panel took over', () => {
    const closePanel = vi.fn();
    const { rerender } = renderHook(
      ({ panel }: { panel: 'image' | 'text' }) =>
        useAssetChooserPanelSync(panel, vi.fn(), closePanel),
      { initialProps: { panel: 'image' as 'image' | 'text' } },
    );
    act(() => {
      store().selectLayer(LAYOUT_ID, 'img-a', 'image');
      chooser().openChooser({ kind: 'image', layoutId: LAYOUT_ID, layerId: 'img-a' });
    });
    act(() => store().selectLayer(LAYOUT_ID, 'img-b', 'image'));
    expect(closePanel).not.toHaveBeenCalled();

    act(() => chooser().closeChooser());
    expect(closePanel).toHaveBeenCalledTimes(1);

    act(() => chooser().openChooser({ kind: 'image', layoutId: LAYOUT_ID, layerId: 'img-b' }));
    rerender({ panel: 'text' });
    expect(chooser().target).toBeNull();
    expect(closePanel).toHaveBeenCalledTimes(1);
  });
});
