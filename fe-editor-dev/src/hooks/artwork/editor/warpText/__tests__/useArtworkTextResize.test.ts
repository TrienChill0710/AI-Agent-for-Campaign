import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { useArtworkTextResize } from '@/hooks/artwork/editor/warpText/useArtworkTextResize';

vi.mock('@/hooks/artwork/editor/warpText/useMeshResize', () => ({
  useMeshResize: () => ({ snapshotMeshStart: () => {}, resizeMesh: () => false }),
}));

const PAD = 8;
const START_W = 200;
const START_H = 40;

const store = () => useArtworkEditorStore.getState();
const textLayer = () =>
  (store().layoutItems[0].layers ?? [])[0] as ReturnType<typeof createDefaultArtworkTextLayer>;

/** Frame size the selection chrome reports for a given content size. */
const frame = (contentW: number, contentH: number) => [contentW + 2 * PAD, contentH + 2 * PAD];

function seed() {
  const base = createDefaultArtworkTextLayer({ id: 't1', x: 50, y: 60, zCoordinate: 1 });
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
    layers: [
      {
        ...base,
        width: START_W,
        height: START_H,
        layout: { ...base.layout, mode: 'fit-width-box' as const },
      },
    ],
  };
  store().hydrate({ layoutItems: [item], activeLayoutId: 'lay1', selectedLayoutIds: ['lay1'] });
}

function setup() {
  return renderHook(
    ({ layer }: { layer: ReturnType<typeof textLayer> }) =>
      useArtworkTextResize({
        layoutId: 'lay1',
        layer,
        isDistortWarp: false,
        isWaveWarp: false,
        isWrapWarp: false,
        isMeshWarp: false,
        padLeft: PAD,
        padRight: PAD,
        padTop: PAD,
        padBottom: PAD,
        warpBoundsRef: { current: { x: 0, y: 0 } },
        measuredSizeRef: { current: { width: START_W, height: START_H } },
        setWarpBounds: () => {},
        setMeasuredSize: () => {},
        bumpRender: () => {},
        onSelect: () => {},
      }),
    { initialProps: { layer: textLayer() } },
  );
}

beforeEach(seed);

describe('useArtworkTextResize', () => {
  it('commits a width-only resize from the right edge without moving the layer', () => {
    const { result, rerender } = setup();
    const [w, h] = frame(300, START_H);

    act(() => result.current.handleTransformStart());
    act(() => result.current.handleResize(w, h, 0, 0, 'right'));
    act(() => result.current.handleTransformEnd());
    rerender({ layer: textLayer() });

    expect(textLayer().width).toBe(300);
    expect(textLayer().xCoordinate).toBe(50);
  });

  it('commits a width-only resize from the left edge and shifts x by the growth', () => {
    const { result, rerender } = setup();
    const [w, h] = frame(300, START_H);

    act(() => result.current.handleTransformStart());
    act(() => result.current.handleResize(w, h, -100, 0, 'left'));
    act(() => result.current.handleTransformEnd());
    rerender({ layer: textLayer() });

    expect(textLayer().width).toBe(300);
    expect(textLayer().xCoordinate).toBe(-50);
  });

  it('does not lose the resize when the gesture never reports dragend', () => {
    // An edge handle can unmount mid-drag (its visibility depends on a frame side the drag
    // itself changes), and Konva then never fires dragend. The pending edit must survive
    // into the next gesture instead of the size snapping back to its pre-drag value.
    const { result, rerender } = setup();
    const [w, h] = frame(300, START_H);

    act(() => result.current.handleTransformStart());
    act(() => result.current.handleResize(w, h, 0, 0, 'right'));
    rerender({ layer: textLayer() });

    act(() => result.current.handleTransformStart());
    rerender({ layer: textLayer() });

    expect(textLayer().width).toBe(300);
  });
});
