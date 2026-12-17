import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkTextResize } from '@/hooks/artwork/editor/warpText/useArtworkTextResize';
import { artworkTextWarps } from '@/lib/artwork/layerSet';
import { getTextDragPreview } from '@/lib/artwork/warpText/textDragPreview';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

vi.mock('@/lib/artwork/layerSet', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsLayerSet')).layerSetModule(),
);

// Resizing a warp plugin's text with the corner handles goes through the warp's own plan:
// the font scales with the box (it was left unchanged when such text fell to the plain path).

const PAD = 8;
const store = () => useArtworkEditorStore.getState();
const textLayer = () => (store().layoutItems[0].layers ?? [])[0] as ArtworkTextLayer;

function seed() {
  const base = createDefaultArtworkTextLayer({
    id: 't1',
    x: 50,
    y: 60,
    zCoordinate: 1,
    warp: { type: 'acme.bulge', payload: { amount: 0.6 } },
    warps: artworkTextWarps,
  });
  const item: ArtworkLayoutItem = {
    id: 'lay1',
    name: 'lay1',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers: [{ ...base, width: 200, height: 80, font: { ...base.font, size: 40 } }],
  };
  store().hydrate({ layoutItems: [item], activeLayoutId: 'lay1', selectedLayoutIds: ['lay1'] });
}

beforeEach(() => vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] }));
afterEach(() => vi.useRealTimers());

describe('useArtworkTextResize — warp plugin', () => {
  it('previews the warp plan while dragging and writes the store once, on release', () => {
    seed();
    const { result } = renderHook(() =>
      useArtworkTextResize({
        layoutId: 'lay1',
        layer: textLayer(),
        isDistortWarp: false,
        isWaveWarp: false,
        isWrapWarp: false,
        isMeshWarp: false,
        padLeft: PAD,
        padRight: PAD,
        padTop: PAD,
        padBottom: PAD,
        warpBoundsRef: { current: { x: 0, y: 0 } },
        // The frame is the measured ink, not the layer box.
        measuredSizeRef: { current: { width: 250, height: 100 } },
        setWarpBounds: () => {},
        setMeasuredSize: () => {},
        bumpRender: () => {},
        onSelect: () => {},
      }),
    );

    act(() => result.current.handleTransformStart());
    act(() => result.current.handleResize(500 + 2 * PAD, 200 + 2 * PAD, 0, 0, 'bottom-right'));
    act(() => vi.advanceTimersToNextFrame());

    // While dragging, only the layer's preview changes: a store write per move re-rendered
    // the whole editor on every move.
    expect(textLayer()).toMatchObject({ width: 200, height: 80, font: { size: 40 } });
    expect(getTextDragPreview('t1')).toMatchObject({
      bounds: { width: 400, height: 160 },
      font: { size: 80 },
    });

    act(() => result.current.handleTransformEnd());

    expect(textLayer()).toMatchObject({ width: 400, height: 160, font: { size: 80 } });
    expect(getTextDragPreview('t1')).toBeNull();
  });
});
